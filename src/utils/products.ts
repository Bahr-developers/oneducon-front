import type { InventoryMovementsResponse, ProductDetailsResponse } from '@/@types/products'
import customAxios from "@/services"

interface productData {
    id?: string
    name: string
    quantity: number
    reminder_quantity: number
    usd_rate: number
    cost_price: number
    cost_price_usd: number
    sale_price: number
    sale_price_usd: number
    unit_id: number | null
    category_id: number | null
    store_id?: number
    barcode: string,
    wholesale_price: number| null
    image_id: string | null
}

type ProductPatch = Partial<Omit<productData, 'id' | 'store_id'>> & {
    id: string
    expected_quantity?: number
}

interface getParams {
    limit?: number,
    page?: number,
    search?: string;
    category?: string
}
interface exportFile {
    categoryId?: string | null,
    search?: string
}

interface inventoryMovementParams {
    id: string
    page?: number
    limit?: number
}

export const productUtils = {
    getProducts: async ({ limit, page, search, category }: getParams) => {
        const params = new URLSearchParams();

        if (category) params.append("category_id", String(category));
        if (search) params.append("search", search);
        if (page) params.append("page", page.toString());
        if (limit) params.append("limit", limit.toString());
        const { data } = await customAxios.get(`products?&${params.toString()}`)
        return data
    },
    getProductsAlls: async () => {
        const { data } = await customAxios.get(`products`)
        return data
    },
    getProductExport: async ({ categoryId, search }: exportFile) => {
        const params = new URLSearchParams();

        if (categoryId) params.append("category_id", String(categoryId));
        if (search) params.append("search", search);

        const { data } = await customAxios.get(`products/export?${params.toString()}`, {
            responseType: "blob"
        });
        return data
    },
    getLowProductExport: async (store_id: string) => {
        const { data } = await customAxios.get(`products/low-stock/export?store_id=${store_id}`, {
            responseType: 'blob'
        })
        return data
    },
    getProductsLows: async ({ limit, page }: getParams) => {
        const { data } = await customAxios.get(`products/low-stock?page=${page}&limit=${limit}`)
        return data
    },
    getProductByID: async (id: string) => {
        const { data } = await customAxios.get<ProductDetailsResponse>(`products/${id}`)
        return data
    },
    getInventoryMovements: async ({ id, page, limit }: inventoryMovementParams) => {
        const params = new URLSearchParams()
        if (page) params.set('page', String(page))
        if (limit) params.set('limit', String(limit))

        const { data } = await customAxios.get<InventoryMovementsResponse>(
            `products/${id}/inventory-movements?${params.toString()}`,
        )
        return data
    },
    postProduct: async (product: productData) => {
        const { data } = await customAxios.post('products', product)
        return data
    },
    postProductImport: async (file: FormData) => {
        const { data } = await customAxios.post(`products/import`, file)
        return data
    },
    patchProduct: async (product: ProductPatch) => {
        const { id, ...rest } = product
        const { data } = await customAxios.patch(`products/${id}`, rest)
        return data
    },
    deleteProduct: async (id: string) => {
        const { data } = await customAxios.delete(`products/${id}`)
        return data
    },
    deleteBulk: async (ids:string[]) => {
        const {data} = await customAxios.delete('products/bulk', {
            data: {ids}
        })
        return data
    }
}
