'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { createRow } from '@/app/actions/crud'
import { unwrap } from '@/lib/action-result'
import { INTERACTION_KINDS, INTERACTION_LABELS } from '@/lib/people-constants'
import { Input, Select, Textarea } from '@/components/ui'
import { ItemDrawer } from '@/components/data/item-drawer'
import type { CRMRow } from '@/types/entities'

/**
 * Log a call, email, meeting, message, note, gift or life event for a person. Calls, emails, meetings and
 * messages update last-contact and next-touch through the database trigger. Mount with a fresh `key` per open.
 */
export function LogContactDrawer({ open, onClose, person, today }: {
  open: boolean
  onClose: () => void
  person: CRMRow | null
  today: string
}) {
  const router = useRouter()
  const [kind, setKind] = useState<string>('message')
  const [date, setDate] = useState(today)
  const [summary, setSummary] = useState('')
  const [details, setDetails] = useState('')

  const handleSave = async () => {
    if (!person) return
    if (!summary.trim()) { toast.error('Add a short summary'); return }
    unwrap(await createRow('crm_interactions', {
      person_id: person.id, kind, occurred_on: date, summary, details,
    }))
    toast.success('Logged')
    onClose()
    router.refresh()
  }

  return (
    <ItemDrawer open={open} onClose={onClose} title={person ? `Log contact: ${person.name}` : 'Log contact'} onSave={handleSave}>
      <div className="grid grid-cols-2 gap-3">
        <Select label="Type" value={kind} onChange={e => setKind(e.target.value)}
          options={INTERACTION_KINDS.map(k => ({ value: k, label: INTERACTION_LABELS[k] }))} />
        <Input label="Date" type="date" value={date} max={today} onChange={e => setDate(e.target.value)} />
      </div>
      <Input label="Summary" value={summary} onChange={e => setSummary(e.target.value)} placeholder="What happened" />
      <Textarea label="Details" rows={5} value={details} onChange={e => setDetails(e.target.value)} placeholder="Optional" />
    </ItemDrawer>
  )
}
