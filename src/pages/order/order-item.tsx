import { useState, useEffect, useMemo } from 'react'
import { Input } from '@/components/ui/input'
import { Minus, Plus, X } from 'lucide-react'
import NumberInput from '@/components/_components/number-input'
import { useAppDispatch } from '@/store/hooks'
import { updateOrderItem, removeOrderItem } from '@/store/order-slice'
import type { OrderItem as OrderItemData } from '@/store/order-slice'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'

interface OrderItemProps {
	item: OrderItemData
	constPrice: boolean
}

const OrderItem = ({ item, constPrice }: OrderItemProps) => {
	const dispatch = useAppDispatch()
	const [localCount, setLocalCount] = useState(item.count.toString())

	// Har bir item uchun alohida switch holati
	const [useAltPrice, setUseAltPrice] = useState(false)

	// Switch yoqilganda qaysi narx ishlatiladi
	const selectedPrice = useMemo(() => {
		if (useAltPrice) {
			return (
				item.product?.wholesale_price ?? item.product?.cost_price ?? item.price
			)
		}
		return item.product?.sale_price ?? item.price
	}, [
		useAltPrice,
		item.product?.wholesale_price,
		item.product?.cost_price,
		item.product?.sale_price,
		item.price,
	])

	useEffect(() => {
		if (Number(localCount) !== item.count) {
			setLocalCount(item.count === 0 ? '' : item.count.toString())
		}
	}, [item.count, localCount])

	useEffect(() => {
		if (item.price !== selectedPrice) {
			dispatch(
				updateOrderItem({
					id: item.id,
					updates: {
						price: selectedPrice,
						discount: Math.min(item.discount, selectedPrice),
					},
				}),
			)
		}
	}, [dispatch, item.id, item.price, item.discount, selectedPrice])

	const formatSum = (value: number) =>
		value.toLocaleString(undefined, { maximumFractionDigits: 2 })

	const maxCount = item.product?.quantity

	const handleStep = (step: number) => {
		let num = Math.max(1, item.count + step)
		if (maxCount) num = Math.min(num, maxCount)
		dispatch(updateOrderItem({ id: item.id, updates: { count: num } }))
	}

	const handleCountChange = (value: string) => {
		const normalizedValue = value.replace(',', '.')

		setLocalCount(normalizedValue)

		if (normalizedValue === '') {
			dispatch(updateOrderItem({ id: item.id, updates: { count: 0 } }))
			return
		}

		let num = Number(normalizedValue)

		if (isNaN(num)) return

		if (item.product?.quantity && num > item.product.quantity) {
			num = item.product.quantity
			setLocalCount(num.toString())
		}

		dispatch(
			updateOrderItem({
				id: item.id,
				updates: { count: num },
			}),
		)
	}

	const handleBlur = () => {
		const currentVal = Number(localCount.replace(',', '.'))

		if (!currentVal || currentVal <= 0) {
			setLocalCount('1')
			dispatch(
				updateOrderItem({
					id: item.id,
					updates: { count: 1 },
				}),
			)
		} else {
			setLocalCount(currentVal.toString())
		}
	}

	const subtotal = item.price * item.count
	const totalPrice = (item.price - item.discount) * item.count

	const handleTotalPriceChange = ({ raw: enteredTotal }: { raw: number }) => {
		if (!Number.isFinite(enteredTotal) || item.count <= 0) return

		const finalTotal = Math.min(subtotal, Math.max(0, enteredTotal))
		const discountPerItem = (subtotal - finalTotal) / item.count

		dispatch(
			updateOrderItem({
				id: item.id,
				updates: { discount: discountPerItem },
			}),
		)
	}

	const handleRemove = () => {
		dispatch(removeOrderItem(item.id))
	}

	const costTotal = (item.product.cost_price ?? 0) * item.count
	const profit = totalPrice - costTotal
	const leftInStock = Math.max(0, (maxCount ?? 0) - item.count)

	return (
		<div className='w-full flex items-start gap-4 py-4'>
			<div className='flex-1 min-w-0 flex flex-col gap-2'>
				<div>
					<h3 className='font-semibold text-base leading-tight line-clamp-1'>
						{item.product.name}
					</h3>
					<p className='text-[13px] text-muted-foreground'>
						Narx: {formatSum(item.price)} so&apos;m · omborda yana {leftInStock} ta
					</p>
				</div>

				<div className='flex flex-wrap items-center gap-3'>
					<div className='flex items-center gap-2'>
						<Checkbox
							id={`price-switch-${item.id}`}
							checked={useAltPrice}
							onCheckedChange={checked => setUseAltPrice(!!checked)}
							className='data-[state=checked]:bg-[#6A81FF] data-[state=checked]:border-[#6A81FF]'
						/>
						<Label
							htmlFor={`price-switch-${item.id}`}
							className='text-[13px] font-normal'
						>
							Ulgurji narx
						</Label>
					</div>

					{constPrice && (
						<span className='rounded-md bg-[#6A81FF]/10 px-2 py-0.5 text-[12px] font-medium text-[#6A81FF]'>
							Tannarx {item.product.cost_price?.toLocaleString()} so&apos;m (≈ $
							{item.product.cost_price_usd?.toLocaleString()}) · foyda{' '}
							{formatSum(profit)} so&apos;m
						</span>
					)}

					{item.discount > 0 && (
						<span className='text-[12px] font-medium text-green-600'>
							-{formatSum(item.discount * item.count)} chegirma
						</span>
					)}
				</div>
			</div>

			<div className='flex items-center gap-3 shrink-0'>
				<div className='flex items-center rounded-lg bg-muted'>
					<button
						type='button'
						onClick={() => handleStep(-1)}
						disabled={item.count <= 1}
						aria-label='Kamaytirish'
						className='p-2 text-muted-foreground hover:text-foreground disabled:opacity-40'
					>
						<Minus className='size-4' />
					</button>
					<Input
						className='w-12 h-9 border-0 bg-transparent shadow-none text-center font-medium px-1'
						type='text'
						inputMode='decimal'
						aria-label='Miqdor'
						value={localCount}
						onFocus={e => e.target.select()}
						onChange={e => handleCountChange(e.target.value)}
						onBlur={handleBlur}
					/>
					<button
						type='button'
						onClick={() => handleStep(1)}
						disabled={!!maxCount && item.count >= maxCount}
						aria-label="Ko'paytirish"
						className='p-2 text-muted-foreground hover:text-foreground disabled:opacity-40'
					>
						<Plus className='size-4' />
					</button>
				</div>

				<div className='flex items-center gap-2'>
					<label htmlFor={`final-total-${item.id}`} className='sr-only'>
						Chegirmadan keyingi summa
					</label>
					<NumberInput
						id={`final-total-${item.id}`}
						value={Number(totalPrice.toFixed(2))}
						onChange={handleTotalPriceChange}
						onFocus={event => event.target.select()}
						max={subtotal}
						disabled={item.count <= 0}
						placeholder='0'
						className={`w-32 h-10 text-right pr-3 font-semibold ${useAltPrice ? 'text-[#6A81FF]' : ''}`}
					/>
					<span className='text-sm text-muted-foreground'>so&apos;m</span>
				</div>

				<button
					type='button'
					onClick={handleRemove}
					className='p-2 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors'
					aria-label="O'chirish"
					title="O'chirish"
				>
					<X className='size-4' />
				</button>
			</div>
		</div>
	)
}

export default OrderItem
