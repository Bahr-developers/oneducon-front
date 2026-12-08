import type { UserRole } from '@/store/auth-slice'

export const AUTH_STORAGE_KEYS = [
	'accessToken',
	'refreshToken',
	'role',
	'user',
	'store',
	'storeId',
	'usd_rate',
	'created_at',
] as const

const LAST_PATH_KEY = 'lastPath'

/** Removes every auth-related key from localStorage. */
export const clearAuthStorage = () => {
	AUTH_STORAGE_KEYS.forEach(key => localStorage.removeItem(key))
}

/**
 * Reads the `exp` claim of a JWT. Returns true only when the token
 * is a readable JWT whose expiry time has already passed, so a token
 * in another format is never treated as expired here (the server's
 * 406 response still logs the user out in that case).
 */
export const isTokenExpired = (token: string): boolean => {
	try {
		const payload = token.split('.')[1]
		if (!payload) return false
		const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
		const { exp } = JSON.parse(atob(base64)) as { exp?: number }
		return typeof exp === 'number' && exp * 1000 <= Date.now()
	} catch {
		return false
	}
}

const ROLE_HOME: Record<UserRole, string> = {
	STORE: '/dashboard',
	ADMIN: '/users',
}

const ROLE_PATH_PREFIXES: Record<UserRole, string[]> = {
	STORE: ['/dashboard', '/debts-histore'],
	ADMIN: ['/users', '/stores'],
}

const belongsToRole = (path: string, role: UserRole) =>
	ROLE_PATH_PREFIXES[role].some(
		prefix =>
			path === prefix ||
			path.startsWith(`${prefix}/`) ||
			path.startsWith(`${prefix}?`)
	)

export const getRoleHome = (role: UserRole) => ROLE_HOME[role]

/** Remembers the page the user is on, so it can be reopened later. */
export const saveLastPath = (path: string) => {
	localStorage.setItem(LAST_PATH_KEY, path)
}

export const clearLastPath = () => {
	localStorage.removeItem(LAST_PATH_KEY)
}

/**
 * Where to send a signed-in user: the page they asked for, else the
 * last page they had open, else their role's home page. A path that
 * belongs to the other role is ignored.
 */
export const getRedirectPath = (role: UserRole, requested?: string | null) => {
	const candidates = [requested, localStorage.getItem(LAST_PATH_KEY)]
	const match = candidates.find(
		(path): path is string => !!path && belongsToRole(path, role)
	)
	return match ?? getRoleHome(role)
}
