import customAxios from "@/services";

interface imageDelete {
    id: string
}

export interface ImageResponse {
    success: boolean
    data: ImageResponseData
}

export interface ImageResponseData {
    id: string
    url: string
    thumbnail_url: string
    expires_at: string
}

interface imageUpload {
    data: {
        image: File
    }
}

export const uploadUtils = {
    uploadImage: ({ data }: imageUpload) => {
        const formData = new FormData()
        formData.append('image', data.image)
        return customAxios.post<ImageResponse>('/uploads/images', formData, {
            // Rasm yuklash oddiy so'rovlardan uzoqroq davom etishi mumkin
            timeout: 60000,
        })
    },
    deleteImage: ({ id }: imageDelete) => customAxios.delete(`/uploads/images/${id}`),
}
