import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { configureStore } from '@reduxjs/toolkit'
import type { product } from '@/@types'
import { productUtils } from '@/utils/products'
import orderReducer, { addProductToOrder, incrementProductCount } from '@/store/order-slice'
import toast from 'react-hot-toast'
import SearchSelect from './search-select'

vi.mock('@/utils/products', () => ({ productUtils: { getProducts: vi.fn() } }))
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }))

const makeProduct = (overrides: Partial<product> = {}): product => ({
	id: '1',
	name: 'Olma sharbati',
	category: { id: '1', name: 'Ichimlik', store_id: '1' },
	unit: { id: '1', name: 'Dona', store_id: '1' },
	store_id: '1',
	quantity: 10,
	reminder_quantity: 1,
	cost_price: 5000,
	cost_price_usd: 0,
	sale_price: 8000,
	sale_price_usd: 0,
	usd_rate: 12500,
	count: 1,
	created_at: '',
	barcode: '4780001234567',
	wholesale_price: null,
	...overrides,
})

function renderSearch() {
	const onSelect = vi.fn()
	const onBarcodeScan = vi.fn()
	const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
	render(
		<QueryClientProvider client={queryClient}>
			<SearchSelect onSelect={onSelect} onBarcodeScan={onBarcodeScan} />
		</QueryClientProvider>,
	)
	return { onSelect, onBarcodeScan, input: screen.getByLabelText('Mahsulot qidirish') }
}

beforeEach(() => vi.clearAllMocks())
afterEach(cleanup)

describe('SearchSelect barcode scan', () => {
	it('selects product automatically when barcode matches exactly', async () => {
		const item = makeProduct()
		vi.mocked(productUtils.getProducts).mockResolvedValue({ data: [item] })
		const { input, onBarcodeScan, onSelect } = renderSearch()

		await userEvent.type(input, '4780001234567{Enter}')

		await waitFor(() => expect(onBarcodeScan).toHaveBeenCalledWith(item))
		expect(onSelect).not.toHaveBeenCalled()
		expect(input).toHaveValue('')
		expect(input).toHaveFocus()
	})

	it('keeps dropdown open for name search on Enter', async () => {
		vi.mocked(productUtils.getProducts).mockResolvedValue({ data: [makeProduct()] })
		const { input, onBarcodeScan } = renderSearch()

		await userEvent.type(input, 'olma{Enter}')

		expect(await screen.findByText('Narxi: 8,000 so\'m', { exact: false })).toBeInTheDocument()
		expect(onBarcodeScan).not.toHaveBeenCalled()
		expect(input).toHaveValue('olma')
	})

	it('shows error and clears input when barcode is not found', async () => {
		vi.mocked(productUtils.getProducts).mockResolvedValue({ data: [] })
		const { input, onBarcodeScan } = renderSearch()

		await userEvent.type(input, '0000{Enter}')

		await waitFor(() => expect(toast.error).toHaveBeenCalled())
		expect(onBarcodeScan).not.toHaveBeenCalled()
		expect(input).toHaveValue('')
	})

	it('does not add out-of-stock product', async () => {
		vi.mocked(productUtils.getProducts).mockResolvedValue({
			data: [makeProduct({ quantity: 0 })],
		})
		const { input, onBarcodeScan } = renderSearch()

		await userEvent.type(input, '4780001234567{Enter}')

		await waitFor(() => expect(toast.error).toHaveBeenCalled())
		expect(onBarcodeScan).not.toHaveBeenCalled()
	})
})

describe('incrementProductCount', () => {
	it('increments count up to stock quantity', () => {
		const store = configureStore({ reducer: { order: orderReducer } })
		store.dispatch(addProductToOrder(makeProduct({ quantity: 2 })))

		store.dispatch(incrementProductCount(1))
		store.dispatch(incrementProductCount(1))

		expect(store.getState().order.items[0].count).toBe(2)
		expect(store.getState().order.totalItemsAmount).toBe(16000)
	})
})

describe('SearchSelect "/" hotkey', () => {
	it('focuses the search input when "/" is pressed outside inputs', async () => {
		const { input } = renderSearch()
		input.blur()

		await userEvent.keyboard('/')

		expect(input).toHaveFocus()
		expect(input).toHaveValue('')
	})

	it('does not steal focus while typing in another input', async () => {
		const { input } = renderSearch()
		const other = document.createElement('input')
		document.body.appendChild(other)
		other.focus()

		await userEvent.keyboard('/')

		expect(input).not.toHaveFocus()
		expect(other).toHaveValue('/')
		other.remove()
	})
})
