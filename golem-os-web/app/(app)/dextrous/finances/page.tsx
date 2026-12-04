import { getFinances, getFinanceBriefs } from '@/lib/queries'
import { FinancesView } from '@/components/views/finances-view'

export default async function DextrousFinancesPage() {
  const [all, briefs] = await Promise.all([getFinances(), getFinanceBriefs('dextrous')])
  // Show dextrous-pillar finances (business income/expenses)
  const items = all.filter(f => f.pillar === 'dextrous')
  return <FinancesView initialItems={items} defaultPillar="dextrous" briefs={briefs} />
}
