'use server'
import { revalidatePath } from 'next/cache'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { todayStr } from '@/lib/utils'
import { nextDueAfter, type Recurrence } from '@/lib/people-dates'
import type { ActionResult } from './crud'

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error })

/**
 * Mark a reminder done. One-off reminders are closed (done_at set). Yearly and monthly reminders
 * stay open and roll forward to their next occurrence after today, so a birthday reminder comes
 * back next year without anyone re-creating it.
 */
export async function completeReminder(id: number): Promise<ActionResult<{ id: number; nextDue: string | null }>> {
  if (typeof id !== 'number' || !Number.isInteger(id) || id <= 0) return fail('Invalid id')

  const sb = await createServerSupabaseClient()
  const { data: { user } } = await sb.auth.getUser()
  if (!user) return fail('Not signed in')

  const { data: reminder, error: readError } = await sb
    .from('crm_reminders')
    .select('id, due_date, recurrence')
    .eq('id', id)
    .eq('user_id', user.id)
    .is('done_at', null)
    .maybeSingle()
  if (readError) return fail(readError.message)
  if (!reminder) return fail('Reminder not found or already done')

  const recurrence = reminder.recurrence as Recurrence
  const nextDue = nextDueAfter(reminder.due_date, recurrence, todayStr())
  const patch = nextDue ? { due_date: nextDue } : { done_at: new Date().toISOString() }

  const { error } = await sb
    .from('crm_reminders')
    .update(patch)
    .eq('id', id)
    .eq('user_id', user.id)
    .is('done_at', null)
  if (error) return fail(error.message)

  revalidatePath('/')
  revalidatePath('/people')
  return { ok: true, data: { id, nextDue } }
}
