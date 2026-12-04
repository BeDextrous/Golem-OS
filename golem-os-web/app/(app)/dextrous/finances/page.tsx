import { getFinances, getFinanceBriefs, getInvoices, getClients, getCreditScores } from '@/lib/queries'
import { FinancesView } from '@/components/views/finances-view'

export default async function DextrousFinancesPage() {
  const [all, briefs, invoices, clients, creditScores] = await Promise.all([
    getFinances(), getFinanceBriefs('dextrous'), getInvoices(), getClients(), getCreditScores('dextrous'),
  ])
  // Show dextrous-pillar finances (business income/expenses)
  const items = all.filter(f => f.pillar === 'dextrous')
  return (
    <FinancesView
      initialItems={items}
      defaultPillar="dextrous"
      briefs={briefs}
      dashboard={{ invoices, clients: clients.map(c => ({ id: c.id, name: c.name })), creditScores }}
    />
  )
}
