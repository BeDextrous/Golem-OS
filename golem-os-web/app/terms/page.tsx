import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Terms of Service | Golem OS',
  description: 'Terms for using Golem OS.',
}

const UPDATED = 'December 2, 2026'

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12 flex flex-col gap-6 text-sm leading-6 text-stone-700 dark:text-stone-300">
      <header>
        <h1 className="text-2xl font-semibold text-stone-900 dark:text-stone-50">Golem OS Terms of Service</h1>
        <p className="mt-1 text-stone-500 dark:text-stone-400">Last updated {UPDATED}</p>
      </header>

      <p>
        Golem OS is a personal productivity app operated by Dextrous for its owner. Access is limited to accounts the owner
        has approved. By using it you agree to these terms.
      </p>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-stone-900 dark:text-stone-50">Use of the app</h2>
        <p>
          Use the app only with accounts and data you are entitled to access. Do not attempt to disrupt the service or access
          anyone else&apos;s data.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-stone-900 dark:text-stone-50">Google accounts</h2>
        <p>
          Connecting a Google account is optional and read-only. How that data is handled is described in the{' '}
          <Link href="/privacy" className="underline">Privacy Policy</Link>. You can disconnect at any time.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-stone-900 dark:text-stone-50">No warranty</h2>
        <p>
          The app is provided as is, without warranties of any kind, and may change or be discontinued at any time. To the
          extent permitted by law, Dextrous is not liable for any loss arising from its use.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-stone-900 dark:text-stone-50">Contact</h2>
        <p>
          Questions: <a className="underline" href="mailto:max@bedextrous.com">max@bedextrous.com</a>.
        </p>
      </section>

      <footer className="border-t border-stone-200 pt-4 dark:border-stone-800">
        <Link href="/privacy" className="underline">Privacy Policy</Link>
        <span className="mx-2 text-stone-400">/</span>
        <Link href="/login" className="underline">Back to sign in</Link>
      </footer>
    </main>
  )
}
