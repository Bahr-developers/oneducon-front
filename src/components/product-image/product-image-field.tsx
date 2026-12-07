import { useRef, useState } from 'react'
import { ImagePlus, Loader2, RefreshCw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ImagePreviewDialog } from './product-thumbnail'
import { MAX_IMAGE_SIZE_MB, type ProductImageState } from './use-product-image'

interface ProductImageFieldProps {
	image: ProductImageState
	name?: string
	className?: string
}

export function ProductImageField({ image, name, className }: ProductImageFieldProps) {
	const inputRef = useRef<HTMLInputElement>(null)
	const [isDragging, setIsDragging] = useState(false)
	const [previewOpen, setPreviewOpen] = useState(false)
	const { value, isUploading } = image

	const pickFile = () => {
		if (!isUploading) inputRef.current?.click()
	}

	const handleFiles = (files: FileList | null) => {
		const file = files?.[0]
		if (file) image.upload(file)
		if (inputRef.current) inputRef.current.value = ''
	}

	return (
		<div className={cn('flex flex-col space-y-2', className)}>
			<span className='text-sm font-medium'>Mahsulot rasmi</span>
			<input
				ref={inputRef}
				type='file'
				accept='image/png,image/jpeg,image/webp,image/gif'
				className='sr-only'
				aria-label='Mahsulot rasmini tanlash'
				onChange={e => handleFiles(e.target.files)}
			/>

			<div
				onDragOver={e => {
					e.preventDefault()
					if (!isUploading) setIsDragging(true)
				}}
				onDragLeave={() => setIsDragging(false)}
				onDrop={e => {
					e.preventDefault()
					setIsDragging(false)
					if (!isUploading) handleFiles(e.dataTransfer.files)
				}}
				className={cn(
					'flex items-center gap-4 rounded-xl border border-dashed p-3 transition-colors',
					isDragging
						? 'border-[#6A81FF] bg-[#EEF1FF] dark:bg-[#6A81FF]/15'
						: 'border-input bg-muted/20',
				)}
			>
				<button
					type='button'
					onClick={value && !isUploading ? () => setPreviewOpen(true) : pickFile}
					disabled={isUploading}
					aria-label={value ? 'Rasmni kattalashtirib ko‘rish' : 'Rasm yuklash'}
					className='group relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-background text-muted-foreground transition-colors hover:border-[#6A81FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6A81FF] disabled:cursor-wait'
				>
					{value ? (
						<img
							src={value.previewUrl}
							alt={name || 'Mahsulot rasmi'}
							className='size-full object-cover transition-transform duration-200 group-hover:scale-105'
						/>
					) : (
						<ImagePlus className='size-7 text-[#6A81FF]' />
					)}
					{isUploading && (
						<span className='absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-[1px]'>
							<Loader2 className='size-6 animate-spin text-[#536BE8]' />
						</span>
					)}
				</button>

				<div className='min-w-0 flex-1 space-y-2'>
					<div>
						<p className='text-sm font-medium'>
							{isUploading
								? 'Rasm yuklanmoqda...'
								: value
									? 'Rasm yuklandi'
									: 'Rasm yuklang yoki shu yerga tashlang'}
						</p>
						<p className='text-xs text-muted-foreground'>
							JPG, PNG, WEBP · {MAX_IMAGE_SIZE_MB} MB gacha
						</p>
					</div>
					<div className='flex flex-wrap gap-2'>
						<Button type='button' variant='outline' size='sm' onClick={pickFile} disabled={isUploading}>
							{value ? <RefreshCw /> : <ImagePlus />}
							{value ? 'Almashtirish' : 'Rasm tanlash'}
						</Button>
						{value && (
							<Button
								type='button'
								variant='ghost'
								size='sm'
								onClick={image.remove}
								disabled={isUploading}
								className='text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30'
							>
								<Trash2 /> Rasmni olib tashlash
							</Button>
						)}
					</div>
				</div>
			</div>

			{value && (
				<ImagePreviewDialog
					open={previewOpen}
					onOpenChange={setPreviewOpen}
					src={value.fullUrl}
					fallbackSrc={value.previewUrl}
					name={name}
				/>
			)}
		</div>
	)
}
