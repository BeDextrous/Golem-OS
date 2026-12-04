import { describe, expect, it } from 'vitest'
import { captureRequestSchema, describeAction, sanitizeActions, type CaptureTaskRef } from './capture'

const tasks: CaptureTaskRef[] = [
  { id: 7, name: 'Write website copy', status: 'Active', due_date: null, pillar: 'dextrous' },
  { id: 9, name: 'Book dentist', status: 'To Do', due_date: '2026-12-10', pillar: 'life' },
]

describe('sanitizeActions', () => {
  it('keeps a valid create and fills defaults', () => {
    const out = sanitizeActions({ actions: [{ kind: 'create_task', name: ' Send Acme invoice ', due_date: '2026-12-11' }] }, tasks, 'dextrous')
    expect(out).toEqual([{ kind: 'create_task', name: 'Send Acme invoice', pillar: 'dextrous', status: 'To Do', priority: null, due_date: '2026-12-11' }])
  })

  it('maps updates onto known tasks only', () => {
    const out = sanitizeActions({ actions: [
      { kind: 'update_task', task_id: 7, status: 'Done' },
      { kind: 'update_task', task_id: 999, status: 'Done' },
    ] }, tasks, 'life')
    expect(out).toEqual([{ kind: 'update_task', task_id: 7, task_name: 'Write website copy', changes: { status: 'Done' } }])
  })

  it('supports renames and clearing a due date', () => {
    const [a] = sanitizeActions({ actions: [{ kind: 'update_task', task_id: 9, new_name: 'Book dentist cleaning', due_date: null }] }, tasks, 'life')
    expect(a).toEqual({ kind: 'update_task', task_id: 9, task_name: 'Book dentist', changes: { name: 'Book dentist cleaning', due_date: null } })
    expect(describeAction(a)).toBe('"Book dentist": clear due date, rename to "Book dentist cleaning"')
  })

  it('turns progress into a note on the task, using the task pillar', () => {
    const out = sanitizeActions({ actions: [{ kind: 'add_note', task_id: 7, content: 'Hero section drafted' }] }, tasks, 'life')
    expect(out).toEqual([{ kind: 'add_note', task_id: 7, task_name: 'Write website copy', pillar: 'dextrous', content: 'Hero section drafted' }])
  })

  it.each([
    [{ kind: 'create_task', name: '' }],
    [{ kind: 'create_task', name: 'x', status: 'Paused' }],
    [{ kind: 'create_task', name: 'x', due_date: 'Friday' }],
    [{ kind: 'update_task', task_id: 7 }],
    [{ kind: 'add_note', task_id: 7, content: '  ' }],
    [{ kind: 'delete_task', task_id: 7 }],
    ['nonsense'],
  ])('drops invalid action %j', a => {
    expect(sanitizeActions({ actions: [a] }, tasks, 'life')).toEqual([])
  })

  it('falls back to the default pillar when the model gives an unknown one', () => {
    const [a] = sanitizeActions({ actions: [{ kind: 'create_task', name: 'x', pillar: 'work' }] }, tasks, 'palette')
    expect(a).toMatchObject({ pillar: 'palette' })
  })

  it('returns nothing for a malformed payload', () => {
    expect(sanitizeActions(null, tasks, 'life')).toEqual([])
    expect(sanitizeActions({ actions: 'x' }, tasks, 'life')).toEqual([])
  })
})

describe('captureRequestSchema', () => {
  it('requires a transcript and a date', () => {
    expect(captureRequestSchema.safeParse({ transcript: '  ', today: '2026-12-04' }).success).toBe(false)
    expect(captureRequestSchema.safeParse({ transcript: 'hi', today: 'today' }).success).toBe(false)
    expect(captureRequestSchema.safeParse({ transcript: 'hi', today: '2026-12-04', pillar: 'dextrous' }).success).toBe(true)
  })
})
