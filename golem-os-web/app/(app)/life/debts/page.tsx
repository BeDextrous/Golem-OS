import { getDebts } from '@/lib/queries'
import { DebtsView } from '@/components/views/debts-view'

export default async function LifeDebtsPage() {
  const items = await getDebts()
  return <DebtsView initialItems={items} defaultPillar="life" />
}
