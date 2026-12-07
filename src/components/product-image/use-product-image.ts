import { useCallback, useEffect, useRef, useState } from 'react'
import type { AxiosError } from 'axios'
import toast from 'react-hot-toast'
import type { product } from '@/@types'
import { getImageUrl } from '@/lib/utils'
import { uploadUtils } from '@/utils/upload'

export const MAX_IMAGE_SIZE_MB = 5
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export interface ProductImageValue {
	/** image_id sifatida yuboriladigan id (eski mahsulotda bo'lmasligi mumkin) */
	id: string | null
	/** Formada ko'rsatiladigan rasm */
	previewUrl: string
	/** Katta ko'rinish uchun to'liq rasm */
	fullUrl: string
}

function fromProduct(item?: product | null): ProductImageValue | null {
	const full = getImageUrl(item?.image?.url)
	if (!full) return null
	return {
		id: item?.image_id ?? item?.image?.id ?? null,
		previewUrl: getImageUrl(item?.image?.thumbnail_url) ?? full,
		fullUrl: full,
	}
}

/**
 * Mahsulot rasmi holatini boshqaradi: tanlanganda darhol serverga yuklaydi,
 * saqlanmagan (vaqtinchalik) yuklamalarni almashtirish, o'chirish yoki bekor qilishda
 * delete API orqali tozalaydi.
 */
export function useProductImage(initialProduct?: product | null) {
	const [value, setValue] = useState<ProductImageValue | null>(() => fromProduct(initialProduct))
	const [isUploading, setIsUploading] = useState(false)
	const [changed, setChanged] = useState(false)
	// Shu sessiyada yuklangan, lekin mahsulotga hali saqlanmagan rasm id si
	const pendingId = useRef<string | null>(null)
	const objectUrl = useRef<string | null>(null)

	const revokeObjectUrl = () => {
		if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
		objectUrl.current = null
	}

	useEffect(() => revokeObjectUrl, [])

	const deletePending = useCallback(() => {
		const id = pendingId.current
		pendingId.current = null
		if (id) uploadUtils.deleteImage({ id }).catch(() => undefined)
	}, [])

	const upload = useCallback(async (file: File) => {
		if (!ACCEPTED_TYPES.includes(file.type)) {
			toast.error('Faqat JPG, PNG, WEBP yoki GIF rasm yuklash mumkin')
			return
		}
		if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
			toast.error(`Rasm hajmi ${MAX_IMAGE_SIZE_MB} MB dan oshmasligi kerak`)
			return
		}

		setIsUploading(true)
		try {
			const { data } = await uploadUtils.uploadImage({ data: { image: file } })
			const uploaded = data.data
			deletePending()
			revokeObjectUrl()
			const localUrl = URL.createObjectURL(file)
			objectUrl.current = localUrl
			pendingId.current = uploaded.id
			setValue({
				id: uploaded.id,
				previewUrl: localUrl,
				fullUrl: getImageUrl(uploaded.url) ?? localUrl,
			})
			setChanged(true)
		} catch (err) {
			const message = (err as AxiosError<{ message?: string | string[] }>).response?.data?.message
			toast.error((Array.isArray(message) ? message[0] : message) || 'Rasmni yuklab bo‘lmadi')
		} finally {
			setIsUploading(false)
		}
	}, [deletePending])

	const remove = useCallback(() => {
		deletePending()
		revokeObjectUrl()
		setValue(null)
		setChanged(true)
	}, [deletePending])

	/** Forma bekor qilinganda: saqlanmagan yuklamani o'chirib, boshlang'ich holatga qaytaradi */
	const reset = useCallback((item?: product | null) => {
		deletePending()
		revokeObjectUrl()
		setValue(fromProduct(item))
		setChanged(false)
	}, [deletePending])

	/** Mahsulot muvaffaqiyatli saqlangandan keyin: yuklangan rasm endi vaqtinchalik emas */
	const commit = useCallback(() => {
		pendingId.current = null
		setChanged(false)
	}, [])

	return { value, imageId: value?.id ?? null, changed, isUploading, upload, remove, reset, commit }
}

export type ProductImageState = ReturnType<typeof useProductImage>
