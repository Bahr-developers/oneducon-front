import { describe, expect, it, vi } from "vitest";

vi.mock("@/constants", () => ({ IMG_BASE_URL: "https://api.test/" }));
import { formatPrice, getImageUrl } from "./utils";


describe("format price", () => {
    it("should format number to uzs", () => {
        const expected = new Intl.NumberFormat('uz-UZ', {
            style: 'currency',
            currency: 'UZS'
        }).format(1000)
        expect(formatPrice(1000)).toBe(expected)
    })
})

describe('date formatting', () => {
    it('should format date to uzbek format', () => {
        const date = new Date('2024-01-01T12:00:00Z')
        const expectedDate = date.toLocaleDateString('uz-UZ', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        })
        expect(expectedDate).toBe('1-yanvar, 2024')
    })
})

describe('getImageUrl', () => {
    it('joins the image base url and the server path without double slashes', () => {
        expect(getImageUrl('/uploads/images/1/a.webp')).toBe('https://api.test/uploads/images/1/a.webp')
    })
    it('keeps absolute urls and empty values as they are', () => {
        expect(getImageUrl('https://cdn.test/a.webp')).toBe('https://cdn.test/a.webp')
        expect(getImageUrl(null)).toBeNull()
    })
})
