import type { DashboardCurrency, StatisticsResponse } from '@/@types/dash-stats'
import {
	Banknote,
	ClipboardList,
	CreditCard,
	HandCoins,
	Landmark,
	Package,
	PiggyBank,
	ShoppingBag,
	TrendingUp,
	Wallet,
	WalletMinimalIcon,
	type LucideIcon,
} from 'lucide-react'
import { STAT_CARDS_GRID_CLASS } from '../constants/stat-cards'
import { useDashboardCurrency } from '../hooks/use-dashboard-currency'
import { useGeneralStats } from '../hooks/use-general-stats'
import { DashboardError } from './dashboard-states'
import { StatsCardsSkeleton } from './skeletons/dashboard-skeletons'
import { StatCard, type StatIconTone } from './stat-card'

interface StatCardConfig {
	id: string
	title: string
	value: number
	/** `undefined` — valyutasiz son (masalan, buyurtmalar soni) */
	currency?: DashboardCurrency
	icon: LucideIcon
	tone: StatIconTone
}

/**
 * Valyuta qoidasi:
 * - Backend `*Usd` analogini beradigan ko'rsatkichlar (savdo, tannarx,
 *   umumiy summa) tanlangan valyutaga qarab almashadi.
 * - Qolganlari (xarajat, to'lov, qarz, kassa) faqat so'mda keladi, shuning
 *   uchun USD rejimida ham so'mda ko'rsatiladi — kurs bo'yicha taxminiy
 *   konvertatsiya qilinmaydi.
 */
function buildStatCards(
	stats: StatisticsResponse | undefined,
	currency: DashboardCurrency,
): StatCardConfig[] {
	const isUsd = currency === 'USD'
	const pick = (uzs?: number, usd?: number) => (isUsd ? usd : uzs) ?? 0

	const sales = pick(stats?.totalSalePrices, stats?.totalSalePricesUsd)
	const costPrices = pick(stats?.totalCostPrices, stats?.totalCostPricesUsd)
	const grossProfit = sales - costPrices

	const expenses = stats?.totalExpenses ?? 0
	const netProfit =
		(stats?.totalSalePrices ?? 0) - (stats?.totalCostPrices ?? 0) - expenses

	return [
		{
			id: 'sales',
			title: 'Jami savdo',
			value: sales,
			currency,
			icon: ShoppingBag,
			tone: 'purple',
		},
		{
			id: 'cost-prices',
			title: 'Tannarx',
			value: costPrices,
			currency,
			icon: Package,
			tone: 'blue',
		},
		{
			id: 'gross-profit',
			title: 'Yalpi foyda',
			value: grossProfit,
			currency,
			icon: TrendingUp,
			tone: 'green',
		},
		{
			id: 'expenses',
			title: 'Jami xarajatlar',
			value: expenses,
			currency: 'UZS',
			icon: Banknote,
			tone: 'red',
		},
		{
			id: 'net-profit',
			title: 'Sof foyda',
			value: netProfit,
			currency: 'UZS',
			icon: PiggyBank,
			tone: 'green',
		},
		{
			id: 'total-costs',
			title: 'Umumiy summa',
			value: pick(stats?.totalCosts, stats?.totalCostsUsd),
			currency,
			icon: WalletMinimalIcon,
			tone: 'blue',
		},
		{
			id: 'payments',
			title: "Jami to'lovlar",
			value: stats?.totalPayments ?? 0,
			currency: 'UZS',
			icon: CreditCard,
			tone: 'purple',
		},
		{
			id: 'debts',
			title: 'Qarzdorlik',
			value: stats?.totalDebts ?? 0,
			currency: 'UZS',
			icon: HandCoins,
			tone: 'red',
		},
		{
			id: 'orders',
			title: 'Buyurtmalar soni',
			value: stats?.totalOrders ?? 0,
			icon: ClipboardList,
			tone: 'orange',
		},
		{
			id: 'cash-balance',
			title: 'Kassa balansi',
			value: stats?.totalCashBalance ?? 0,
			currency: 'UZS',
			icon: Landmark,
			tone: 'blue',
		},
		{
			id: 'cash-on-hand',
			title: 'Kassadagi pul',
			value: stats?.cashOnHand ?? 0,
			currency: 'UZS',
			icon: Wallet,
			tone: 'orange',
		},
	]
}

export function StatisticsCards() {
	const { currency } = useDashboardCurrency()
	const { data, isLoading, isError } = useGeneralStats()

	if (isLoading) return <StatsCardsSkeleton />
	if (isError) return <DashboardError />

	return (
		<div className={STAT_CARDS_GRID_CLASS}>
			{buildStatCards(data, currency).map(({ id, ...card }) => (
				<StatCard key={id} {...card} />
			))}
		</div>
	)
}

