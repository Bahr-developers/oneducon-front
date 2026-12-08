import { beforeEach, describe, expect, it } from 'vitest'
import { getRedirectPath, isTokenExpired, saveLastPath } from './auth-session'

const jwt = (exp: number) =>
	`h.${btoa(JSON.stringify({ exp })).replace(/=+$/, '')}.s`

describe('auth-session', () => {
	beforeEach(() => localStorage.clear())

	it('detects expired JWTs and ignores non-JWT tokens', () => {
		const now = Math.floor(Date.now() / 1000)
		expect(isTokenExpired(jwt(now - 60))).toBe(true)
		expect(isTokenExpired(jwt(now + 3600))).toBe(false)
		expect(isTokenExpired('not-a-jwt')).toBe(false)
	})

	it('reopens the last page that belongs to the role', () => {
		expect(getRedirectPath('STORE')).toBe('/dashboard')
		saveLastPath('/dashboard/products?page=2')
		expect(getRedirectPath('STORE')).toBe('/dashboard/products?page=2')
		expect(getRedirectPath('ADMIN')).toBe('/users')
		expect(getRedirectPath('STORE', '/dashboard/debts')).toBe('/dashboard/debts')
		expect(getRedirectPath('STORE', '/stores')).toBe('/dashboard/products?page=2')
	})
})
