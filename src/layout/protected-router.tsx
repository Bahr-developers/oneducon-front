import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import type { RootState } from '@/store'
import { saveLastPath } from '@/lib/auth-session'

interface ProtectedRouteProps {
	children: React.ReactNode
}

export default function ProtectedRoute({
										   children,
									   }: ProtectedRouteProps) {
	const token = useSelector((state: RootState) => state.auth.token)
	const location = useLocation()
	const path = location.pathname + location.search

	useEffect(() => {
		if (token) saveLastPath(path)
	}, [token, path])

	if (!token) {
		return <Navigate to='/' replace state={{ from: path }} />
	}

	return <>{children}</>
}
