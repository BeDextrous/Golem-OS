import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  user: { id: 'user-1' } as { id: string } | null,
  reminder: { id: 5, due_date: '2026-05-05', recurrence: 'once' } as
    { id: number; due_date: string; recurrence: string } | null,
  readError: null as { message: string } | null,
  writeError: null as { message: string } | null,
  updates: [] as { payload: unknown; filters: [string, unknown][] }[],
  reads: [] as [string, unknown][],
}))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/lib/utils', () => ({ todayStr: () => '2026-12-15' }))
vi.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: async () => ({
    auth: { getUser: async () => ({ data: { user: state.user } }) },
    from: () => {
      const write = { payload: undefined as unknown, filters: [] as [string, unknown][] }
      let isUpdate = false
      const chain: Record<string, unknown> = {
        select: () => chain,
        update: (p: unknown) => { isUpdate = true; write.payload = p; state.updates.push(write); return chain },
        eq: (k: string, v: unknown) => { (isUpdate ? write.filters : state.reads).push([k, v]); return chain },
        is: (k: string, v: unknown) => { (isUpdate ? write.filters : state.reads).push([k, v]); return chain },
        maybeSingle: async () => ({ data: state.reminder, error: state.readError }),
        then: (res: (v: unknown) => void) => res({ error: state.writeError }),
      }
      return chain
    },
  }),
}))

import { completeReminder } from './people'

beforeEach(() => {
  state.user = { id: 'user-1' }
  state.reminder = { id: 5, due_date: '2026-05-05', recurrence: 'once' }
  state.readError = null
  state.writeError = null
  state.updates = []
  state.reads = []
})

describe('completeReminder', () => {
  it('rejects bad ids and a signed-out user without touching the database', async () => {
    expect(await completeReminder(0)).toEqual({ ok: false, error: 'Invalid id' })
    expect(await completeReminder(1.5)).toEqual({ ok: false, error: 'Invalid id' })
    state.user = null
    expect(await completeReminder(5)).toEqual({ ok: false, error: 'Not signed in' })
    expect(state.updates).toHaveLength(0)
  })

  it('closes a one-off reminder by setting done_at', async () => {
    const r = await completeReminder(5)
    expect(r).toEqual({ ok: true, data: { id: 5, nextDue: null } })
    expect(state.updates[0].payload).toHaveProperty('done_at')
    expect(state.updates[0].payload).not.toHaveProperty('due_date')
  })

  it('rolls a yearly reminder forward instead of closing it', async () => {
    state.reminder = { id: 5, due_date: '2026-05-05', recurrence: 'yearly' }
    const r = await completeReminder(5)
    expect(r).toEqual({ ok: true, data: { id: 5, nextDue: '2027-05-05' } })
    expect(state.updates[0].payload).toEqual({ due_date: '2027-05-05' })
  })

  it('rolls a monthly reminder to the next month after today', async () => {
    state.reminder = { id: 5, due_date: '2026-12-10', recurrence: 'monthly' }
    const r = await completeReminder(5)
    expect(r).toEqual({ ok: true, data: { id: 5, nextDue: '2027-01-10' } })
  })

  it('scopes both the read and the write to the signed-in user and open reminders', async () => {
    await completeReminder(5)
    expect(state.reads).toEqual([['id', 5], ['user_id', 'user-1'], ['done_at', null]])
    expect(state.updates[0].filters).toEqual([['id', 5], ['user_id', 'user-1'], ['done_at', null]])
  })

  it('reports a missing or already-done reminder', async () => {
    state.reminder = null
    expect(await completeReminder(5)).toEqual({ ok: false, error: 'Reminder not found or already done' })
    expect(state.updates).toHaveLength(0)
  })

  it('surfaces database errors as results', async () => {
    state.writeError = { message: 'boom' }
    expect(await completeReminder(5)).toEqual({ ok: false, error: 'boom' })
    state.writeError = null
    state.readError = { message: 'read boom' }
    expect(await completeReminder(5)).toEqual({ ok: false, error: 'read boom' })
  })
})
