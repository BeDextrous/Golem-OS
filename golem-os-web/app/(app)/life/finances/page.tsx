import { getLifeFinances, getFinanceBriefs, getDebts, getCreditScores } from '@/lib/queries'
import { FinancesView } from '@/components/views/finances-view'

export default async function LifeFinancesPage() {
  const [items, briefs, debts, creditScores] = await Promise.all([
    getLifeFinances(), getFinanceBriefs('life'), getDebts(), getCreditScores('life'),
  ])
  return (
    <FinancesView
      initialItems={items}
      defaultPillar="life"
      briefs={briefs}
      dashboard={{ debts: debts.filter(d => d.pillar === 'life'), creditScores }}
    />
  )
}
