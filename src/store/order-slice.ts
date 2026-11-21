import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { RootState } from "./index";
import { product } from "@/@types";

export interface OrderItem {
    id: string;
    product: product; 
    product_id: number;
    count: number;
    discount: number;
    price: number;
}

export interface Payment {
    payment_type_id: string;
    price: number;
    isNew?: boolean;
    userModified?: boolean;
}

export interface Debt {
    price: number;
    return_time?: string;
    reminder: string;
    client_id: number;
}

interface OrderState {
    items: OrderItem[];
    payments: Payment[];
    debt: Debt | null;
    totalItemsAmount: number;
    totalPaidAmount: number;
    remainingDebt: number;
    hasDebt: boolean;
}

const initialState: OrderState = {
    items: [],
    payments: [],
    debt: null,
    totalItemsAmount: 0,
    totalPaidAmount: 0,
    remainingDebt: 0,
    hasDebt: false,
};

const orderSlice = createSlice({
    name: "order",
    initialState,
    reducers: {
        addProductToOrder: (state, action: PayloadAction<product>) => {
            const newProduct = action.payload;            
            state.items.push({
                id: crypto.randomUUID(),
                product: newProduct,
                product_id: Number(newProduct.id),
                count: 1,
                discount: 0,
                price: newProduct.sale_price,
            });

            recalculateTotals(state);

            if (state.items.length === 1 && state.payments.length === 0) {
                 state.payments.push({
                    payment_type_id: "1",
                    price: state.totalItemsAmount,
                    isNew: true,
                });
                recalculateTotals(state);
            }
        },

        // Skaner bir xil mahsulotni qayta o'qisa yangi qator emas, miqdor oshadi (stokdan oshmaydi)
        incrementProductCount: (state, action: PayloadAction<number>) => {
            const item = state.items.find((i) => i.product_id === action.payload);
            if (!item) return;

            const stock = item.product?.quantity;
            if (stock && item.count >= stock) return;

            item.count += 1;
            recalculateTotals(state);
        },

        removeOrderItem: (state, action: PayloadAction<string>) => {
            state.items = state.items.filter((item) => item.id !== action.payload);
            recalculateTotals(state);
        },

        updateOrderItem: (
            state,
            action: PayloadAction<{ id: string; updates: Partial<OrderItem> }>
        ) => {
            const item = state.items.find((i) => i.id === action.payload.id);
            if (item) {
                Object.assign(item, action.payload.updates);
                recalculateTotals(state);
            }
        },

        // ======== PAYMENTS (O'zgarmadi) ========
        addPayment: (state) => {
            state.payments.push({
                payment_type_id: "",
                price: 0,
                isNew: true,
            });
        },

        updatePayment: (
            state,
            action: PayloadAction<{ index: number; payment: Payment }>
        ) => {
            state.payments[action.payload.index] = action.payload.payment;
            recalculateTotals(state);
        },

        removePayment: (state, action: PayloadAction<number>) => {
            state.payments = state.payments.filter((_, i) => i !== action.payload);
            recalculateTotals(state);
        },

        setDebt: (state, action: PayloadAction<Debt>) => {
            state.debt = action.payload;
        },

        clearDebt: (state) => {
            state.debt = null;
            state.hasDebt = false;
        },

        // ======== RESET ========
        resetOrder: () => {
            return initialState;
        },
    },
});

function recalculateTotals(state: OrderState) {
    state.totalItemsAmount = state.items.reduce((sum, item) => {
        if (item.product && item.product_id) {
            return sum + (item.price - item.discount) * item.count;
        }
        return sum;
    }, 0);

    state.totalPaidAmount = state.payments.reduce((sum, payment) => {
        return sum + Number(payment.price || 0);
    }, 0);

    state.remainingDebt = Math.max(0, state.totalItemsAmount - state.totalPaidAmount);
    state.hasDebt = state.remainingDebt > 0 && state.totalItemsAmount > 0;

    if (!state.hasDebt || state.remainingDebt === 0) {
        state.debt = null;
    } else if (state.debt) {
        state.debt.price = state.remainingDebt;
    }
}

export const {
    addProductToOrder,
    incrementProductCount,
    removeOrderItem,
    updateOrderItem,
    addPayment,
    updatePayment,
    removePayment,
    setDebt,
    clearDebt,
    resetOrder,
} = orderSlice.actions;

// Selectors
export const selectOrder = (state: RootState) => state.order;
export const selectOrderItems = (state: RootState) => state.order.items;
export const selectPayments = (state: RootState) => state.order.payments;
export const selectDebt = (state: RootState) => state.order.debt;
export const selectTotals = (state: RootState) => ({
    totalItemsAmount: state.order.totalItemsAmount,
    totalPaidAmount: state.order.totalPaidAmount,
    remainingDebt: state.order.remainingDebt,
    hasDebt: state.order.hasDebt,
});

export default orderSlice.reducer;
