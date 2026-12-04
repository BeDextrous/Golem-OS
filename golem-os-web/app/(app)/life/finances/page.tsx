import { getDebts, getLifeFinances } from '@/lib/queries'
import { summarizeDebts } from '@/lib/debt-math'
import { FinancesView } from '@/components/views/finances-view'

export default async function LifeFinancesPage() {
  const [items, debts] = await Promise.all([getLifeFinances(), getDebts()])
  const { total } = summarizeDebts(debts)
  return <FinancesView initialItems={items} defaultPillar="life" totalDebt={total} />
}
