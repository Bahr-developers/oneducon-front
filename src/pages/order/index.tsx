import { Button } from '@/components/ui/button'
import OrderItem from './order-item'
import PaymentItem from './payment-item'
import DebtsItem from './debts-item'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
	addPayment,
	selectOrderItems,
	selectPayments,
	selectTotals,
	selectDebt,
	resetOrder,
	addProductToOrder,
	incrementProductCount,
} from '@/store/order-slice'
import emptyImage from '@/assets/images/empty-box.png'
import { useMutation, useQuery } from '@tanstack/react-query'
import { paymentUtils } from '@/utils/payment-type'
import { orderUtils } from '@/utils/orders'
import toast from 'react-hot-toast'
import { AxiosError } from 'axios'
import { useMemo, useState } from 'react'
import type { client, paymentType, product } from '@/@types'
import UniversalSearchSelect from '@/components/_components/search-select'
import CreateCustomer from '../customers/create-cus'
import { customerUtils } from '@/utils/customer'
import { storeUtils } from '@/utils/store'
import SearchSelect from './search-select'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import ReceiptPreviewModal, { type ReceiptItem, type ReceiptOrder } from './check-dialog'
import { Checkbox } from '@/components/ui/checkbox'

export default function OrderProducts() {
	const dispatch = useAppDispatch()
	const items = useAppSelector(selectOrderItems)
	const payments = useAppSelector(selectPayments)
	const { hasDebt, remainingDebt } = useAppSelector(selectTotals)
	const debt = useAppSelector(selectDebt)

	const [returnTime, setReturnTime] = useState<Date | undefined>()
	const [selectedUser, setSelectedUser] = useState<client | null>(null)
	const [reminder, setReminder] = useState('')
	const [isActive, setIsActive] = useState<boolean>(false)

	const [openCheck, setOpenCheck] = useState(false)
	const [showReceiptAfterSave, setShowReceiptAfterSave] = useState(true)
	const [receiptData, setReceiptData] = useState<{
		order: ReceiptOrder
		client: client | null
		storeId: string | null
	} | null>(null)

	const activeStoreId = localStorage.getItem('storeId')
	const storeId = Number(activeStoreId || 1)
	const receiptStoreId = (openCheck ? receiptData?.storeId : null) ?? activeStoreId
	const { data: receiptStore, isLoading: receiptStoreLoading } = useQuery<{
		data: { name: string | null } | null
	}>({
		queryKey: ['store', receiptStoreId],
		queryFn: () => storeUtils.getStoreByID(receiptStoreId!),
		enabled: !!receiptStoreId && (showReceiptAfterSave || openCheck),
	})

	const { data: paymentTypes } = useQuery<{ data: paymentType[] }>({
		queryKey: ['get_payment'],
		queryFn: paymentUtils.getPayments,
	})

	const { data: customers } = useQuery({
		queryKey: ['customers'],
		queryFn: customerUtils.getCustomerAll,
	})

	const handleToggle = (checked: boolean) => {
		setIsActive(checked)
	}

	const disabledProductIds = items.map(i => i.product_id)

	const handleAddPayment = () => {
		dispatch(addPayment())
	}

	const newPayments = useMemo(() => {
		return payments.map(el => ({
			payment_type_id: el.payment_type_id,
			price: el.price,
		}))
	}, [payments])

	const orderData = useMemo(() => {
		return {
			store_id: storeId,
			client_id: debt?.client_id || Number(selectedUser?.id) || null,
			items: items
				.filter(item => item.product !== null)
				.map(item => ({
					product_id: item.product_id,
					count: item.count,
					discount: Number(item.discount),
					price: item.price,
				})),
			payments: newPayments
				.filter(p => p?.payment_type_id && p?.price > 0)
				.map(p => ({
					payment_type_id: Number(p?.payment_type_id),
					price: p.price,
				})),
			debts: debt && debt?.price > 0 && remainingDebt > 0 ? [debt] : [],
		}
	}, [storeId, debt, selectedUser?.id, items, newPayments, remainingDebt])

	const createOrder = useMutation({
		mutationFn: ({
			payload,
		}: {
			payload: typeof orderData
			receiptItems: ReceiptItem[]
			receiptClient: client | null
		}) => orderUtils.postOrder(payload),

		onSuccess: ({ data: savedOrder }, { payload, receiptItems, receiptClient }) => {
			toast.success('Sotuv amalga oshirildi')

			if (showReceiptAfterSave) {
				setReceiptData({
					storeId: savedOrder?.store_id ?? activeStoreId,
					client: receiptClient,
					order: {
						id: savedOrder?.id,
						order_number: savedOrder?.order_number,
						created_at: savedOrder?.created_at ?? new Date().toISOString(),
						client_id: payload.client_id,
						items: savedOrder?.items ?? receiptItems,
						payments: payload.payments.map(payment => ({
							...payment,
							name: paymentTypes?.data.find(type => Number(type.id) === payment.payment_type_id)?.name,
						})),
						debts: payload.debts,
					},
				})
				setOpenCheck(true)
			}

			dispatch(resetOrder())
			setSelectedUser(null)
			setReturnTime(undefined)
			setReminder('')
		},

		onError: err => {
			const error = err as AxiosError<{ message: string }>
			toast(error?.response?.data?.message || 'Something went wrong')
			console.log(err)
		},
	})

	const handleReset = () => {
		dispatch(resetOrder())
		setSelectedUser(null)
		setReturnTime(undefined)
		setReminder('')
	}

	const handleAddProduct = (product: product) => {
		dispatch(addProductToOrder(product))
	}

	// Skaner: mahsulot savatda bo'lsa miqdorini oshiramiz, bo'lmasa qo'shamiz
	const handleBarcodeScan = (product: product) => {
		const existing = items.find(i => i.product_id === Number(product.id))
		if (!existing) {
			dispatch(addProductToOrder(product))
			return
		}
		if (product.quantity && existing.count >= product.quantity) {
			toast.error(`"${product.name}" dan omborda faqat ${product.quantity} ta bor`)
			return
		}
		dispatch(incrementProductCount(existing.product_id))
	}

	// const allPaymentsValid =
	// 	payments.length > 0 && payments.every(p => p.payment_type_id)

	const handleSaveOrder = () => {
		const finalOrderData = {
			...orderData,
			debts:
				debt && debt?.price > 0 && remainingDebt > 0
					? [
							{
								...debt,
								reminder,
								client_id: debt?.client_id || Number(selectedUser?.id),
							},
						]
					: [],
		}

		const productNames = new Map(items.map(item => [item.product_id, item.product?.name]))
		createOrder.mutate({
			payload: finalOrderData,
			receiptItems: finalOrderData.items.map(item => ({
				...item,
				name: productNames.get(item.product_id),
			})),
			receiptClient: selectedUser,
		})
	}

	return (
		<div>
			<div className='w-full flex items-start gap-4'>
				<div className='order-products w-[65%]'>
					<div className='w-full flex flex-col items-start mb-4'>
						<SearchSelect
							onSelect={handleAddProduct}
							onBarcodeScan={handleBarcodeScan}
							disabledProductIds={disabledProductIds}
						/>
					</div>

					<div className='w-full px-5 rounded-lg border p-3 h-[80vh] overflow-y-auto'>
						<div className='w-full'>
							<div className='flex justify-between items-center mb-5'>
								<h3 className='text-xl'>Mahsulotlar</h3>
								<Button
									className='w-[20%]'
									variant='outline'
									onClick={handleReset}
								>
									Tozalash
								</Button>
							</div>

							{items?.length === 0 ? (
								''
							) : (
								<div className='flex items-center justify-end space-x-2 my-2'>
									<Switch
										id='airplane-mode'
										checked={isActive}
										onCheckedChange={handleToggle}
									/>
									<Label htmlFor='airplane-mode'>Tan narxi</Label>
								</div>
							)}

							<div className='flex flex-col justify-center items-center space-y-3'>
								{items?.length === 0 ? (
									<p className='text-center text-gray-500 py-4'>
										<img
											className='mx-auto'
											width={300}
											height={300}
											src={emptyImage}
											alt='emty messages'
										/>
										Mahsulot qo&apos;shilmagan. Yuqoridagi qidiruv orqali
										qo&apos;shing.
									</p>
								) : (
									items.map(item => (
										<OrderItem
											key={item.id}
											item={item}
											constPrice={isActive}
										/>
									))
								)}
							</div>
						</div>
					</div>
				</div>

				<div className='flex-1 flex flex-col gap-5 w-[25%] h-[85vh] overflow-y-auto'>
					<div className='p-2 border rounded-lg mb-1'>
						{!hasDebt && (
							<div className='flex text-[14px] flex-col space-y-1 items-start mt-2 w-full'>
								<h3 className='text-[17px] font-semibold'>Mijoz</h3>
								<div className='flex justify-between items-center gap-x-3 w-full'>
									<UniversalSearchSelect
										data={customers?.data}
										searchKey={['name', 'phone']}
										displayKey='name'
										secondaryKey='phone'
										value={selectedUser}
										onSelect={setSelectedUser}
										placeholder='Mijozning ismi yoki raqami...'
										className='w-[80%]'
									/>
									<CreateCustomer />
								</div>
							</div>
						)}

						<DebtsItem
							open={hasDebt}
							returnTime={returnTime}
							setReturnTime={setReturnTime}
							selectedUser={selectedUser}
							setSelectedUser={setSelectedUser}
							reminder={reminder}
							setReminder={setReminder}
						/>

						{hasDebt && (
							<div className='mt-4 p-3 bg-yellow-50 dark:bg-yellow-950/20 rounded-lg'>
								<p className='text-sm text-yellow-800 dark:text-yellow-200'>
									⚠️ Diqqat: {remainingDebt?.toLocaleString()} UZS qarz
									qolmoqda.
								</p>
							</div>
						)}
					</div>

					<div className='flex flex-col gap-4 p-2 border rounded-lg mb-2'>
						<h3 className='text-[17px] font-semibold px-2'>To&apos;lovlar</h3>

						{payments?.length === 0 ? (
							<p className='text-center text-gray-500 py-2'>
								To&apos;lov qo&apos;shilmagan
							</p>
						) : (
							payments.map((payment, index) => (
								<PaymentItem
									key={index}
									index={index}
									payment={payment}
									paymentTypes={paymentTypes?.data}
								/>
							))
						)}

						<Button
							variant='secondary'
							onClick={handleAddPayment}
							className='mx-auto border w-[200px] my-3'
						>
							+ To&apos;lov qo&apos;shish
						</Button>
					</div>

					<div className='border rounded-lg p-3 space-y-3'>
						<div className='flex items-center space-x-2'>
							<Checkbox
								id='show-receipt-after-save'
								checked={showReceiptAfterSave}
								onCheckedChange={checked => setShowReceiptAfterSave(!!checked)}
								className='border-gray-400 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600'
							/>
							<Label htmlFor='show-receipt-after-save'>
								Chek chiqarish
							</Label>
						</div>

						<Button
							onClick={handleSaveOrder}
							className='w-full h-10 mx-auto block bg-[#6A81FF] text-white hover:bg-[#5b6fdc] cursor-pointer'
							disabled={
								items?.length === 0 ||
								items.every(i => !i.product) ||
								(hasDebt && !selectedUser) ||
								createOrder.isPending
							}
						>
							{createOrder.isPending ? (
								<span className='flex items-center justify-center gap-2'>
									<span className='animate-spin'>⏳</span>
									Saqlanmoqda...
								</span>
							) : (
								'Buyurtmani saqlash'
							)}
						</Button>
					</div>
				</div>
			</div>
			{receiptData && (
				<ReceiptPreviewModal
					order={receiptData.order}
					client={receiptData.client}
					storeName={receiptStore?.data?.name}
					storeLoading={receiptStoreLoading}
					onOpenChange={setOpenCheck}
					open={openCheck}
				/>
			)}
		</div>
	)
}
