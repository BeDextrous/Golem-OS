'use client'
import { useTransition } from 'react'
import { Check } from 'lucide-react'
import toast from 'react-hot-toast'
import { completeReminder } from '@/app/actions/people'
import { cn } from '@/lib/utils'

function shortDate(ymd: string): string {
  return new Date(`${ymd}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

/** Marks a reminder done. Recurring reminders roll to their next date; the page refreshes via revalidation. */
export function ReminderDoneButton({ id, title }: { id: number; title: string }) {
  const [pending, startTransition] = useTransition()

  const onClick = () => {
    startTransition(async () => {
      const result = await completeReminder(id)
      if (!result.ok) { toast.error(`Could not complete reminder: ${result.error}`); return }
      toast.success(result.data.nextDue ? `Done. Next: ${shortDate(result.data.nextDue)}` : 'Done')
    })
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-label={`Mark "${title}" done`}
      title="Mark done"
      className={cn(
        'shrink-0 w-7 h-7 pointer-coarse:w-11 pointer-coarse:h-11 flex items-center justify-center rounded-md',
        'text-muted hover:text-emerald-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors',
        'disabled:opacity-40 disabled:pointer-events-none'
      )}
    >
      <Check size={15} aria-hidden="true" />
    </button>
  )
}
