import { getLifeFinances, getFinanceBriefs } from '@/lib/queries'
import { FinancesView } from '@/components/views/finances-view'

export default async function LifeFinancesPage() {
  const [items, briefs] = await Promise.all([getLifeFinances(), getFinanceBriefs('life')])
  return <FinancesView initialItems={items} defaultPillar="life" briefs={briefs} />
}
