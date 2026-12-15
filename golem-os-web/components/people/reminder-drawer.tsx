'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { createRow } from '@/app/actions/crud'
import { unwrap } from '@/lib/action-result'
import { RECURRENCES, RECURRENCE_LABELS } from '@/lib/people-constants'
import { Input, Select } from '@/components/ui'
import { ItemDrawer } from '@/components/data/item-drawer'
import type { CRMRow } from '@/types/entities'

/** Add a one-off or recurring reminder for a person. Mount with a fresh `key` per open. */
export function ReminderDrawer({ open, onClose, person, today }: {
  open: boolean
  onClose: () => void
  person: CRMRow | null
  today: string
}) {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [due, setDue] = useState(today)
  const [recurrence, setRecurrence] = useState<string>('once')

  const handleSave = async () => {
    if (!person) return
    if (!title.trim()) { toast.error('Title is required'); return }
    if (!due) { toast.error('Pick a due date'); return }
    unwrap(await createRow('crm_reminders', { person_id: person.id, title, due_date: due, recurrence }))
    toast.success('Reminder added')
    onClose()
    router.refresh()
  }

  return (
    <ItemDrawer open={open} onClose={onClose} title={person ? `Remind me: ${person.name}` : 'Add reminder'} onSave={handleSave}>
      <Input label="Reminder" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Send the intro deck" />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Due" type="date" value={due} min={today} onChange={e => setDue(e.target.value)} />
        <Select label="Repeat" value={recurrence} onChange={e => setRecurrence(e.target.value)}
          options={RECURRENCES.map(r => ({ value: r, label: RECURRENCE_LABELS[r] }))} />
      </div>
    </ItemDrawer>
  )
}
