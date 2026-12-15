/** Shared by validation and the People UI so the lists cannot drift apart. */
export const CONTACT_TYPES = ['lead', 'client', 'colleague', 'friend', 'family', 'other'] as const

export const INTERACTION_KINDS = ['call', 'email', 'meeting', 'message', 'note', 'gift', 'life_event'] as const

export const INTERACTION_LABELS: Record<(typeof INTERACTION_KINDS)[number], string> = {
  call: 'Call',
  email: 'Email',
  meeting: 'Meeting',
  message: 'Message',
  note: 'Note',
  gift: 'Gift',
  life_event: 'Life event',
}

export const RECURRENCES = ['once', 'yearly', 'monthly'] as const

export const RECURRENCE_LABELS: Record<(typeof RECURRENCES)[number], string> = {
  once: 'Once',
  yearly: 'Every year',
  monthly: 'Every month',
}

/** "Stay in touch" presets, in days. */
export const CADENCE_PRESETS: { value: number; label: string }[] = [
  { value: 7, label: 'Weekly' },
  { value: 14, label: 'Every 2 weeks' },
  { value: 30, label: 'Monthly' },
  { value: 90, label: 'Quarterly' },
  { value: 180, label: 'Twice a year' },
  { value: 365, label: 'Yearly' },
]
