import { createServerSupabaseClient } from '@/lib/supabase/server'
import { thisMonthStr, todayStr } from '@/lib/utils'
import type {
  TaskRow, GoalRow, ObjectiveRow,
  ReadingRow, FinanceRow, FinanceBriefRow, CreditScoreRow, DebtRow, CRMRow, CRMReminderRow, MorningBriefRow,
  JobAppRow, TargetCoRow,
  NoteRow, LinkRow,
  ProjectRow, ClientRow, KnowledgeRow,
  HealthRow, InvoiceRow, LeadRow,
  DeadlineRow,
} from '@/types/entities'

export type DeadlineWithClient = DeadlineRow & { client_name: string | null }

export type KnowledgeMemoryItem = {
  id: number
  content: string
  client_id: number | null
  legal_document_id: number | null
  created_at: string
  client_name: string | null
  document_title: string | null
}

export async function getTasks(opts: { pillar?: string; openOnly?: boolean; dueBy?: string } = {}): Promise<TaskRow[]> {
  const sb = await createServerSupabaseClient()
  let query = sb.from('tasks').select('*').is('archived_at', null)
  if (opts.pillar) query = query.eq('pillar', opts.pillar)
  // Not Done, but keep rows with no status (matches the old client-side `status !== 'Done'`)
  if (opts.openOnly || opts.dueBy) query = query.or('status.is.null,status.neq.Done')
  if (opts.dueBy) query = query.lte('due_date', opts.dueBy).order('due_date', { ascending: true })
  const { data, error } = await query.order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getGoals(opts: { pillar?: string } = {}): Promise<GoalRow[]> {
  const sb = await createServerSupabaseClient()
  let query = sb.from('goals').select('*').is('archived_at', null)
  if (opts.pillar) query = query.eq('pillar', opts.pillar)
  const { data, error } = await query.order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getObjectives(opts: { pillar?: string } = {}): Promise<ObjectiveRow[]> {
  const sb = await createServerSupabaseClient()
  let query = sb.from('objectives').select('*').is('archived_at', null)
  if (opts.pillar) query = query.eq('pillar', opts.pillar)
  const { data, error } = await query.order('id', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function getReading(opts: { status?: string } = {}): Promise<ReadingRow[]> {
  const sb = await createServerSupabaseClient()
  let query = sb.from('reading').select('*')
  if (opts.status) query = query.eq('status', opts.status)
  const { data, error } = await query.order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

/** First day of the month after `ym` ('YYYY-MM'), for half-open month ranges that work in every month. */
function nextMonthStart(ym: string): string {
  const [y, m] = ym.split('-').map(Number)
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
}

export async function getFinances(opts: { month?: string } = {}): Promise<FinanceRow[]> {
  const sb = await createServerSupabaseClient()
  let query = sb.from('finances').select('*').is('archived_at', null)
  if (opts.month) query = query.gte('entry_date', `${opts.month}-01`).lt('entry_date', nextMonthStart(opts.month))
  const { data, error } = await query.order('entry_date', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getCRM(): Promise<CRMRow[]> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('crm').select('*').is('archived_at', null).order('name', { ascending: true })
  if (error) throw error
  return data ?? []
}

/** Add `days` to a 'YYYY-MM-DD' date string (UTC math, so no DST drift). */
function addDays(ymd: string, days: number): string {
  const d = new Date(`${ymd}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** People whose next touch is due: cadence set, last contact + cadence has passed. Most overdue first. */
export async function getStaleContacts(limit = 5): Promise<CRMRow[]> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb
    .from('crm')
    .select('*')
    .is('archived_at', null)
    .not('next_touch_date', 'is', null)
    .lte('next_touch_date', todayStr())
    .order('next_touch_date', { ascending: true })
    .limit(limit)
  if (error) throw error
  return data ?? []
}

export type UpcomingPersonItem = {
  key: string
  kind: 'reminder' | 'birthday'
  personId: number
  personName: string
  /** Set for kind 'reminder' so the UI can complete it. */
  reminderId?: number
  title: string
  /** 'YYYY-MM-DD' of the next occurrence (can be before today for overdue reminders). */
  date: string
}

/**
 * Open reminders due within `days` (overdue included) plus birthdays in the same window,
 * soonest first. Birthdays recur yearly, so only month and day of crm.birthday matter.
 */
export async function getUpcomingPeopleItems(days = 14): Promise<UpcomingPersonItem[]> {
  const sb = await createServerSupabaseClient()
  const today = todayStr()
  const until = addDays(today, days)

  const [remindersRes, birthdaysRes] = await Promise.all([
    sb.from('crm_reminders')
      .select('*, crm!inner(id, name, archived_at)')
      .is('done_at', null)
      .is('crm.archived_at', null)
      .lte('due_date', until)
      .order('due_date', { ascending: true }),
    sb.from('crm')
      .select('id, name, birthday')
      .is('archived_at', null)
      .not('birthday', 'is', null),
  ])
  if (remindersRes.error) throw remindersRes.error
  if (birthdaysRes.error) throw birthdaysRes.error

  const items: UpcomingPersonItem[] = []

  for (const r of (remindersRes.data ?? []) as (CRMReminderRow & { crm: { id: number; name: string } })[]) {
    items.push({
      key: `r${r.id}`, kind: 'reminder', personId: r.crm.id, personName: r.crm.name,
      reminderId: r.id, title: r.title, date: r.due_date,
    })
  }

  const year = Number(today.slice(0, 4))
  for (const p of birthdaysRes.data ?? []) {
    if (!p.birthday) continue
    const md = p.birthday.slice(5) // MM-DD
    // Feb 29 birthdays fall back to Feb 28 in non-leap years
    const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
    const dateIn = (y: number) => (md === '02-29' && !isLeap(y) ? `${y}-02-28` : `${y}-${md}`)
    const next = [dateIn(year), dateIn(year + 1)].find(d => d >= today)
    if (next && next <= until) {
      items.push({
        key: `b${p.id}`, kind: 'birthday', personId: p.id, personName: p.name,
        title: 'Birthday', date: next,
      })
    }
  }

  return items.sort((a, b) => a.date.localeCompare(b.date))
}

export async function getJobApps(): Promise<JobAppRow[]> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('job_applications').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getTargetCompanies(): Promise<TargetCoRow[]> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('target_companies').select('*').order('priority', { ascending: true })
  if (error) throw error
  return data ?? []
}

/** Most recent notes plus the total count, without loading every note. */
export async function getRecentNotes(limit: number): Promise<{ notes: NoteRow[]; total: number }> {
  const sb = await createServerSupabaseClient()
  const { data, error, count } = await sb
    .from('notes')
    .select('*', { count: 'exact' })
    .order('updated_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return { notes: data ?? [], total: count ?? 0 }
}

export async function getNotes(): Promise<NoteRow[]> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('notes').select('*').order('updated_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getLinks(): Promise<LinkRow[]> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('links').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getProjects(opts: { pillar?: string } = {}): Promise<ProjectRow[]> {
  const sb = await createServerSupabaseClient()
  let query = sb.from('projects').select('*')
  if (opts.pillar) query = query.eq('pillar', opts.pillar)
  const { data, error } = await query.order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getClients(opts: { status?: string } = {}): Promise<ClientRow[]> {
  const sb = await createServerSupabaseClient()
  let query = sb.from('clients').select('*').is('archived_at', null)
  if (opts.status) query = query.eq('status', opts.status)
  const { data, error } = await query.order('name', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function getKnowledge(): Promise<KnowledgeRow[]> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('knowledge_items').select('*').order('updated_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

// The Pagemaster worker (worker/extraction.py) writes extracted per-document
// knowledge into knowledge_memory, not knowledge_items (that table is the
// separate, manually-maintained Dextrous notes tab). This is the query that
// actually surfaces what the worker extracts.
export async function getKnowledgeMemory(): Promise<KnowledgeMemoryItem[]> {
  const sb = await createServerSupabaseClient()
  const [{ data: items, error: e1 }, { data: clients, error: e2 }, { data: docs, error: e3 }] = await Promise.all([
    sb
      .from('knowledge_memory')
      .select('id, content, client_id, legal_document_id, created_at')
      .is('archived_at', null)
      .order('created_at', { ascending: false }),
    sb.from('clients').select('id, name'),
    sb.from('legal_documents').select('id, title'),
  ])
  if (e1 || e2 || e3) throw (e1 ?? e2 ?? e3)
  const clientNameById = new Map((clients ?? []).map(c => [c.id, c.name]))
  const titleById = new Map((docs ?? []).map(d => [d.id, d.title]))

  return (items ?? []).map(item => ({
    ...item,
    client_name: item.client_id != null ? clientNameById.get(item.client_id) ?? null : null,
    document_title: item.legal_document_id != null ? titleById.get(item.legal_document_id) ?? null : null,
  }))
}

export async function getLifeFinances(): Promise<FinanceRow[]> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('finances').select('*').is('archived_at', null)
    .or('pillar.eq.life,pillar.is.null')
    .order('entry_date', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getDebts(): Promise<DebtRow[]> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('debts').select('*').is('archived_at', null)
    .order('balance', { ascending: false })
  if (error) throw error
  return data ?? []
}

// Notes published by the Finance Minister Claude project (via the Supabase
// connector). Never let a missing table or a bad row break the finances page.
export async function getFinanceBriefs(pillar: string, limit = 5): Promise<FinanceBriefRow[]> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('finance_briefs').select('*')
    .is('archived_at', null)
    .eq('pillar', pillar)
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) {
    console.error('getFinanceBriefs failed', error.message)
    return []
  }
  return data ?? []
}

// Credit score readings, oldest first for the trend line. Entered by hand: there is no
// bureau feed. Fails soft so the dashboard still renders before the migration is applied.
export async function getCreditScores(pillar: string): Promise<{ rows: CreditScoreRow[]; available: boolean }> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('credit_scores').select('*')
    .is('archived_at', null)
    .eq('pillar', pillar)
    .order('as_of', { ascending: true })
    .limit(200)
  if (error) {
    console.error('getCreditScores failed', error.message)
    return { rows: [], available: false }
  }
  return { rows: data ?? [], available: true }
}

export async function getNoteById(id: number): Promise<NoteRow | null> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('notes').select('*').eq('id', id).single()
  if (error && error.code !== 'PGRST116') throw error
  return data ?? null
}

export async function getHealthEntries(): Promise<HealthRow[]> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('health_entries').select('*').order('entry_date', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getInvoices(): Promise<InvoiceRow[]> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('invoices').select('*').is('archived_at', null).order('issued_date', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getLeads(): Promise<LeadRow[]> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('dextrous_leads').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getClientById(id: number): Promise<ClientRow | null> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('clients').select('*').eq('id', id).single()
  if (error && error.code !== 'PGRST116') throw error
  return data ?? null
}

export async function getProjectsByClient(clientId: number): Promise<ProjectRow[]> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('projects').select('*').eq('client_id', clientId).order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getTasksByProjectIds(projectIds: number[]): Promise<TaskRow[]> {
  if (projectIds.length === 0) return []
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('tasks').select('*').is('archived_at', null).in('project_id', projectIds)
  if (error) throw error
  return data ?? []
}

export async function getInvoicesByClient(clientId: number): Promise<InvoiceRow[]> {
  const sb = await createServerSupabaseClient()
  const { data, error } = await sb.from('invoices').select('*').is('archived_at', null).eq('client_id', clientId).order('due_date', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function getDeadlines(): Promise<DeadlineWithClient[]> {
  const sb = await createServerSupabaseClient()
  const [{ data, error: e1 }, { data: clients, error: e2 }] = await Promise.all([
    sb.from('deadlines').select('*').order('due_date', { ascending: true }),
    sb.from('clients').select('id, name'),
  ])
  if (e1 || e2) throw (e1 ?? e2)
  const clientNameById = new Map((clients ?? []).map(c => [c.id, c.name]))
  return (data ?? []).map(d => ({
    ...d,
    client_name: d.client_id != null ? clientNameById.get(d.client_id) ?? null : null,
  }))
}

export async function getClientsWithBilling(): Promise<
  { client: ClientRow; currentInvoice: InvoiceRow | null }[]
> {
  const sb = await createServerSupabaseClient()
  const { data: clients, error: clientsError } = await sb
    .from('clients')
    .select('*')
    .is('archived_at', null)
    .neq('billing_type', 'none')
    .order('name', { ascending: true })
  if (clientsError) throw clientsError
  const clientList = clients ?? []
  if (clientList.length === 0) return []

  const period = thisMonthStr() // 'YYYY-MM'
  const clientIds = clientList.map(c => c.id)
  const { data: invoices, error: invoicesError } = await sb
    .from('invoices')
    .select('*')
    .is('archived_at', null)
    .eq('billing_period', period)
    .in('client_id', clientIds)
  if (invoicesError) throw invoicesError
  const invoiceByClientId = new Map((invoices ?? []).map(i => [i.client_id, i]))

  return clientList.map(client => ({
    client,
    currentInvoice: invoiceByClientId.get(client.id) ?? null,
  }))
}

/**
 * The morning brief for `date` (YYYY-MM-DD), or the most recent one before it when that
 * day's run hasn't landed yet. Also returns the neighbouring brief dates for prev/next nav.
 */
export async function getMorningBrief(date: string): Promise<{
  row: MorningBriefRow | null
  prevDate: string | null
  nextDate: string | null
}> {
  const sb = await createServerSupabaseClient()
  const { data: row, error } = await sb.from('morning_briefs').select('*')
    .is('archived_at', null)
    .lte('brief_date', date)
    .order('brief_date', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  if (!row) return { row: null, prevDate: null, nextDate: null }

  const [prev, next] = await Promise.all([
    sb.from('morning_briefs').select('brief_date').is('archived_at', null)
      .lt('brief_date', row.brief_date).order('brief_date', { ascending: false }).limit(1).maybeSingle(),
    sb.from('morning_briefs').select('brief_date').is('archived_at', null)
      .gt('brief_date', row.brief_date).order('brief_date', { ascending: true }).limit(1).maybeSingle(),
  ])
  return { row, prevDate: prev.data?.brief_date ?? null, nextDate: next.data?.brief_date ?? null }
}
