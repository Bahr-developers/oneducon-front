import { Input } from '@/components/ui/input'
import { product } from '@/@types'
import { productUtils } from '@/utils/products'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type KeyboardEvent } from 'react'
import toast from 'react-hot-toast'
import { useDebounce } from '@/hooks/useDebounce'
import { ProductThumbnail } from '@/components/product-image/product-thumbnail'
import { useHotkey } from '@tanstack/react-hotkeys'
import { Search } from 'lucide-react'

interface SearchSelectProps {
	onSelect: (product: product) => void
	/** Shtrix-kod skanerlanganda chaqiriladi. Berilmasa `onSelect` ishlatiladi. */
	onBarcodeScan?: (product: product) => void
	selectedProduct?: product | null
	disabledProductIds?: number[]
}

const productSearchKey = (search: string) => ['get_all_products', search] as const

export const findProductByBarcode = (
	products: product[] | undefined,
	code: string,
) => products?.find(p => p.barcode?.trim() === code)

export default function SearchSelect({
	onSelect,
	onBarcodeScan,
	disabledProductIds = [],
}: SearchSelectProps) {
	const queryClient = useQueryClient()
	const inputRef = useRef<HTMLInputElement>(null)
	const isScanningRef = useRef(false)
	const [query, setQuery] = useState('')
	const [isOpen, setIsOpen] = useState(false)
	const debounce = useDebounce(query.trim(), 400)
	const { data: filtered, isLoading } = useQuery({
		queryKey: productSearchKey(debounce),
		queryFn: () => productUtils.getProducts({ search: debounce }),
		enabled: debounce.length > 0,
	})

	// '/' bosilganda qidiruvga fokus. Boshqa inputda yozayotganda ishlamaydi (ignoreInputs).
	useHotkey('/', () => inputRef.current?.focus())

	const resetInput = () => {
		setQuery('')
		setIsOpen(false)
		// Keyingi skan uchun fokus inputda qoladi
		inputRef.current?.focus()
	}

	const handleSelect = (product: product) => {
		onSelect(product)
		resetInput()
	}

	// Skanerlar kodni yozib bo'lgach Enter yuboradi. Enter bosilganda debounce'ni
	// kutmasdan qidiramiz va barcode aniq mos kelsa mahsulotni avtomatik tanlaymiz.
	// Nom bo'yicha qidiruv o'zgarmaydi: aniq barcode mos kelmasa ro'yxat ochiq qoladi.
	const handleKeyDown = async (e: KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Escape') {
			setIsOpen(false)
			return
		}
		if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
		e.preventDefault()

		const code = query.trim()
		if (!code || isScanningRef.current) return

		isScanningRef.current = true
		try {
			const result = await queryClient.fetchQuery({
				queryKey: productSearchKey(code),
				queryFn: () => productUtils.getProducts({ search: code }),
				staleTime: 30_000,
			})
			const products: product[] = result?.data ?? []
			const match = findProductByBarcode(products, code)

			if (match) {
				if (!match.quantity || match.quantity <= 0) {
					toast.error(`"${match.name}" omborda tugagan`)
				} else {
					;(onBarcodeScan ?? onSelect)(match)
				}
				resetInput()
				return
			}

			if (products.length === 0) {
				// Noto'g'ri skan keyingi kod bilan qo'shilib ketmasligi uchun tozalaymiz
				toast.error(`"${code}" bo'yicha mahsulot topilmadi`)
				resetInput()
				return
			}

			setIsOpen(true)
		} catch {
			toast.error('Mahsulotni qidirishda xatolik yuz berdi')
		} finally {
			isScanningRef.current = false
		}
	}

	const highlightText = (text: string, highlight: string) => {
		if (!highlight.trim()) {
			return <mark>{text}</mark>
		}
		const words = highlight
			.trim()
			.split(/\s+/)
			.filter(word => word.length > 0)

		const escapedWords = words.map(word =>
			word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
		)
		const regex = new RegExp(`(${escapedWords.join('|')})`, 'gi')
		const parts = text.split(regex)

		return (
			<span>
				{parts.map((part, index) =>
					words.some(word => word.toLowerCase() === part.toLowerCase()) ? (
						<mark
							key={index}
							className='bg-[#6a80ffad] rounded-sm pl-0.5 text-white font-medium'
						>
							{part}
						</mark>
					) : (
						<span key={index}>{part}</span>
					),
				)}
			</span>
		)
	}

	const isProductDisabled = (product: product) => {
		if (disabledProductIds.includes(Number(product.id))) {
			return true
		}
		if (product.quantity === 0) {
			return true
		}
		return false
	}

	const getDisabledReason = (product: product) => {
		if (disabledProductIds.includes(Number(product.id))) {
			return '(tanlangan)'
		}
		if (product.quantity === 0) {
			return '(mahsulot tugagan)'
		}
		return ''
	}

	return (
		<div className='relative w-full'>
			<Search className='pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground' />
			<Input
				ref={inputRef}
				type='text'
				autoFocus
				autoComplete='off'
				value={query}
				onChange={e => {
					setQuery(e.target.value)
					setIsOpen(true)
				}}
				onKeyDown={handleKeyDown}
				onFocus={() => setIsOpen(true)}
				aria-label='Mahsulot qidirish'
				placeholder='Mahsulot nomi yoki shtrix-kodi...'
				className='w-full border h-12 rounded-lg pl-11 pr-12 text-[15px] font-medium py-2 outline-none focus:ring-2 focus:ring-blue-500'
			/>
			<kbd className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border bg-muted px-1.5 text-xs text-muted-foreground'>
				/
			</kbd>

			{isOpen && query && (
				<ul className='absolute z-[99999] w-full bg-[#f3f3f3] border border-gray-200 dark:bg-background transition-colors rounded-2xl mt-1.5 max-h-[550px] overflow-y-auto shadow-lg p-2 space-y-2'>
					{isLoading ? (
						<li className='px-3 py-3 text-gray-500 text-center rounded-xl shadow-sm'>
							Yuklanmoqda...
						</li>
					) : filtered?.data?.length > 0 ? (
						filtered?.data?.map((product: product) => {
							const disabled = isProductDisabled(product)
							const disabledReason = getDisabledReason(product)

							return (
								<li
									key={product.id}
									onClick={() => !disabled && handleSelect(product)}
									className={`rounded-2xl shadow-sm border border-gray-100 px-4 py-3 transition-all flex justify-between items-center gap-3 ${
										disabled
											? 'opacity-60 cursor-not-allowed'
											: 'cursor-pointer hover:shadow-md'
									}`}
								>
									<ProductThumbnail image={product.image} name={product.name} size='size-12' interactive={false} />
									<div className='flex-1 min-w-0'>
										<span
											className={`block font-semibold text-[18px]  truncate`}
										>
											{highlightText(product.name, query)}
										</span>

										{disabledReason && (
											<span className='text-red-400 text-sm mt-1 inline-block'>
												{disabledReason}
											</span>
										)}
									</div>

									<div className='shrink-0 text-right'>
										<div className='flex flex-col gap-2 text-lg font-bold'>
											<span>
												Narxi: {product.sale_price?.toLocaleString()} so'm
											</span>
											<span>Soni: {product.quantity} ta</span>
										</div>
									</div>
								</li>
							)
						})
					) : (
						<li className='px-3 py-3 text-gray-500 text-center rounded-xl shadow-sm'>
							Hech narsa topilmadi
						</li>
					)}
				</ul>
			)}
		</div>
	)
}
