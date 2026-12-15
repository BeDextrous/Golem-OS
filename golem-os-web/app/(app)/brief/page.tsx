import { getTasks } from '@/lib/queries'
import { MorningBrief } from '@/components/brief/morning-brief'
import { todayStr as getTodayStr } from '@/lib/utils'

export const metadata = { title: 'Morning brief' }

export default async function BriefPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await props.searchParams
  const today = getTodayStr()
  const raw = typeof sp.date === 'string' ? sp.date : ''
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : today
  const openTasks = await getTasks({ openOnly: true })

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <MorningBrief date={date} today={today} openTasks={openTasks} variant="full" />
    </div>
  )
}
