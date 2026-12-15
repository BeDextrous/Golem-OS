import { nextTouchDate } from '@/lib/people-dates'

export type PersonForm = {
  name: string; company: string; role: string; email: string; phone: string
  pillar: string; contact_type: string; birthday: string; cadence: string
  how_met: string; introduced_by: string; tags: string; comments: string
}

type ExistingPerson = {
  cadence_days: number | null
  last_contact_date: string | null
} | null

/**
 * Build the crm write payload from the drawer form. next_touch_date is only recomputed when the cadence
 * actually changed; otherwise it is left to the database trigger, which keeps it in step with logged contact.
 */
export function buildPersonPayload(form: PersonForm, existing: ExistingPerson, today: string): Record<string, unknown> {
  const cadence = form.cadence ? Number(form.cadence) : null
  const payload: Record<string, unknown> = {
    name: form.name, company: form.company, role: form.role, email: form.email, phone: form.phone,
    pillar: form.pillar, contact_type: form.contact_type, birthday: form.birthday,
    how_met: form.how_met, tags: form.tags, comments: form.comments,
    introduced_by: form.introduced_by ? Number(form.introduced_by) : null,
    cadence_days: cadence,
  }
  if (cadence !== (existing?.cadence_days ?? null)) {
    payload.next_touch_date = nextTouchDate(existing?.last_contact_date ?? null, cadence, today)
  }
  return payload
}
