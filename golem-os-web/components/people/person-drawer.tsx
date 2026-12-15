'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { createRow, updateRow } from '@/app/actions/crud'
import { unwrap } from '@/lib/action-result'
import { CADENCE_PRESETS, CONTACT_TYPES } from '@/lib/people-constants'
import { buildPersonPayload, type PersonForm } from '@/lib/people-form'
import { Button, Input, Select } from '@/components/ui'
import { ItemDrawer } from '@/components/data/item-drawer'
import type { CRMRow } from '@/types/entities'

const PILLAR_OPTIONS = [
  { value: 'life', label: 'Life' },
  { value: 'dextrous', label: 'Dextrous' },
  { value: 'palette', label: 'Palette' },
]

type Form = PersonForm

const toForm = (p: CRMRow | null): Form => ({
  name: p?.name ?? '', company: p?.company ?? '', role: p?.role ?? '', email: p?.email ?? '',
  phone: p?.phone ?? '', pillar: p?.pillar === 'work' ? '' : (p?.pillar ?? ''),
  contact_type: p?.contact_type ?? '', birthday: p?.birthday ?? '',
  cadence: p?.cadence_days != null ? String(p.cadence_days) : '',
  how_met: p?.how_met ?? '', introduced_by: p?.introduced_by != null ? String(p.introduced_by) : '',
  tags: p?.tags ?? '', comments: p?.comments ?? '',
})

/**
 * Add or edit a person. Mount with a fresh `key` per open so the form state resets.
 * Changing the cadence recomputes next_touch_date; the database trigger keeps it current after that.
 */
export function PersonDrawer({ open, onClose, person, people, today }: {
  open: boolean
  onClose: () => void
  person: CRMRow | null
  people: CRMRow[]
  today: string
}) {
  const router = useRouter()
  const [form, setForm] = useState<Form>(() => toForm(person))
  const [confirmArchive, setConfirmArchive] = useState(false)
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(f => ({ ...f, [k]: v }))

  const cadenceOptions = [...CADENCE_PRESETS]
  const current = person?.cadence_days
  if (current != null && !cadenceOptions.some(c => c.value === current)) {
    cadenceOptions.push({ value: current, label: `Every ${current} days` })
  }

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Name is required'); return }

    const payload = buildPersonPayload(form, person, today)

    if (person) {
      unwrap(await updateRow('crm', person.id, payload))
      toast.success('Updated')
    } else {
      unwrap(await createRow('crm', payload))
      toast.success('Person added')
    }
    onClose()
    router.refresh()
  }

  const handleArchive = async () => {
    if (!person) return
    unwrap(await updateRow('crm', person.id, { archived_at: new Date().toISOString() }))
    toast.success('Archived')
    onClose()
    router.refresh()
  }

  const others = people.filter(p => p.id !== person?.id)

  return (
    <ItemDrawer
      open={open} onClose={onClose} title={person ? 'Edit person' : 'Add person'} onSave={handleSave}
      comments={form.comments} onCommentsChange={v => set('comments', v)}
    >
      <Input label="Name" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Full name" />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Company" value={form.company} onChange={e => set('company', e.target.value)} />
        <Input label="Role" value={form.role} onChange={e => set('role', e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Email" type="email" value={form.email} onChange={e => set('email', e.target.value)} />
        <Input label="Phone" type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Select label="Pillar" value={form.pillar} onChange={e => set('pillar', e.target.value)}
          placeholder="— None —" options={PILLAR_OPTIONS} />
        <Select label="Type" value={form.contact_type} onChange={e => set('contact_type', e.target.value)}
          placeholder="— None —" options={CONTACT_TYPES.map(t => ({ value: t, label: t[0].toUpperCase() + t.slice(1) }))} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Birthday" type="date" value={form.birthday} onChange={e => set('birthday', e.target.value)} />
        <Select label="Stay in touch" value={form.cadence} onChange={e => set('cadence', e.target.value)}
          placeholder="— No cadence —"
          options={cadenceOptions.map(c => ({ value: String(c.value), label: c.label }))} />
      </div>
      <Input label="How we met" value={form.how_met} onChange={e => set('how_met', e.target.value)} />
      <Select label="Introduced by" value={form.introduced_by} onChange={e => set('introduced_by', e.target.value)}
        placeholder="— Nobody —" options={others.map(p => ({ value: String(p.id), label: p.name }))} />
      <Input label="Tags" value={form.tags} onChange={e => set('tags', e.target.value)} placeholder="comma, separated" />

      {person && (
        <div className="pt-2 border-t border-stone-100 dark:border-stone-800">
          {confirmArchive ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-red-500">Archive {person.name}? Hidden, not deleted.</span>
              <Button variant="danger" size="sm" onClick={async () => {
                try { await handleArchive() } catch (e) { toast.error(e instanceof Error ? e.message : 'Archive failed') }
              }}>Archive</Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmArchive(false)}>Cancel</Button>
            </div>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setConfirmArchive(true)}>Archive person</Button>
          )}
        </div>
      )}
    </ItemDrawer>
  )
}
