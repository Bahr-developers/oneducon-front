import { useState } from 'react'
import { ExternalLink, ImageOff, Package } from 'lucide-react'
import type { productImage } from '@/@types'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { cn, getImageUrl } from '@/lib/utils'

interface ImagePreviewDialogProps {
	open: boolean
	onOpenChange: (open: boolean) => void
	src: string
	fallbackSrc?: string | null
	name?: string
}

/** Rasmni katta ko'rinishda ochadigan lightbox */
export function ImagePreviewDialog({ open, onOpenChange, src, fallbackSrc, name }: ImagePreviewDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				w='sm:max-w-3xl'
				className='gap-0 overflow-hidden p-0'
				onClick={e => e.stopPropagation()}
			>
				<DialogDescription className='sr-only'>Mahsulot rasmi katta ko‘rinishda</DialogDescription>
				{/* Har ochilganda qayta mount bo'ladi, shuning uchun holat yangidan boshlanadi */}
				<PreviewBody src={src} fallbackSrc={fallbackSrc} name={name} />
			</DialogContent>
		</Dialog>
	)
}

function PreviewBody({ src, fallbackSrc, name }: Omit<ImagePreviewDialogProps, 'open' | 'onOpenChange'>) {
	const [current, setCurrent] = useState(src)
	const [failed, setFailed] = useState(false)

	return (
		<>
			<div className='flex min-h-[260px] items-center justify-center bg-neutral-100 dark:bg-neutral-900'>
				{failed ? (
					<div className='flex flex-col items-center gap-2 p-10 text-muted-foreground'>
						<ImageOff className='size-8' />
						<span className='text-sm'>Rasmni yuklab bo‘lmadi</span>
					</div>
				) : (
					<img
						src={current}
						alt={name || 'Mahsulot rasmi'}
						className='max-h-[75vh] w-full object-contain'
						onError={() => {
							if (fallbackSrc && current !== fallbackSrc) setCurrent(fallbackSrc)
							else setFailed(true)
						}}
					/>
				)}
			</div>
			<div className='flex items-center justify-between gap-3 border-t px-5 py-3'>
				<DialogTitle className='truncate text-base font-medium'>{name || 'Mahsulot rasmi'}</DialogTitle>
				{!failed && (
					<a
						href={current}
						target='_blank'
						rel='noreferrer'
						className='mr-6 inline-flex shrink-0 items-center gap-1.5 text-sm text-[#536BE8] hover:underline'
					>
						<ExternalLink className='size-4' /> Asl hajmda
					</a>
				)}
			</div>
		</>
	)
}

interface ProductThumbnailProps {
	image?: productImage | null
	name?: string
	/** Tailwind o'lcham klassi, masalan `size-10` */
	size?: string
	className?: string
	/** false bo'lsa, bosganda lightbox ochilmaydi (masalan qidiruv natijalarida) */
	interactive?: boolean
}

/** Listlar uchun kichik rasm. Bosilganda katta ko'rinishda ochiladi. */
export function ProductThumbnail({ image, name, size = 'size-10', className, interactive = true }: ProductThumbnailProps) {
	const [open, setOpen] = useState(false)
	const [broken, setBroken] = useState(false)
	const full = getImageUrl(image?.url)
	const thumb = getImageUrl(image?.thumbnail_url) ?? full

	const frame = cn(
		'relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40 text-muted-foreground',
		size,
		className,
	)

	if (!full || !thumb || broken) {
		return (
			<span className={frame} aria-hidden='true'>
				<Package className='size-1/2 opacity-60' />
			</span>
		)
	}

	const img = (
		<img
			src={thumb}
			alt={name || 'Mahsulot rasmi'}
			loading='lazy'
			onError={() => setBroken(true)}
			className='size-full object-cover transition-transform duration-200 group-hover:scale-110'
		/>
	)

	if (!interactive) return <span className={frame}>{img}</span>

	return (
		<>
			<button
				type='button'
				onClick={e => {
					e.stopPropagation()
					setOpen(true)
				}}
				aria-label={`${name || 'Mahsulot'} rasmini kattalashtirish`}
				className={cn(frame, 'group cursor-zoom-in transition-shadow hover:ring-2 hover:ring-[#6A81FF]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6A81FF]')}
			>
				{img}
			</button>
			<ImagePreviewDialog open={open} onOpenChange={setOpen} src={full} fallbackSrc={thumb} name={name} />
		</>
	)
}
