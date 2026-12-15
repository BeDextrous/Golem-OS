import { getCRM, getStaleContacts, getUpcomingPeopleItems } from '@/lib/queries'
import { PeopleView } from '@/components/views/people-view'
import { todayStr } from '@/lib/utils'

export const metadata = { title: 'People · Golem OS' }

export default async function PeoplePage() {
  const [people, stale, upcoming] = await Promise.all([
    getCRM(),
    getStaleContacts(50),
    getUpcomingPeopleItems(60),
  ])
  return <PeopleView people={people} stale={stale} upcoming={upcoming} today={todayStr()} />
}
