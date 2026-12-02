import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Privacy Policy | Golem OS',
  description: 'How Golem OS handles Google account data.',
}

const UPDATED = 'December 2, 2026'

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12 flex flex-col gap-6 text-sm leading-6 text-stone-700 dark:text-stone-300">
      <header>
        <h1 className="text-2xl font-semibold text-stone-900 dark:text-stone-50">Golem OS Privacy Policy</h1>
        <p className="mt-1 text-stone-500 dark:text-stone-400">Last updated {UPDATED}</p>
      </header>

      <p>
        Golem OS is a personal productivity app operated by Dextrous (Brooklyn, New York) for its owner, Max Goodman.
        It is not a public service. This policy explains what Google account data the app accesses and how it is handled.
      </p>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-stone-900 dark:text-stone-50">What the app accesses</h2>
        <p>If you sign in and connect a Google account, Golem OS requests read-only access to:</p>
        <ul className="list-disc pl-5">
          <li>Your email address and basic profile, to show which account is connected.</li>
          <li>Google Calendar events, to show your upcoming schedule.</li>
          <li>Gmail messages, to show recent and unread mail in a widget.</li>
          <li>Google Drive files, to list and open your documents from a widget.</li>
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-stone-900 dark:text-stone-50">How the data is used and stored</h2>
        <p>
          Calendar, Gmail and Drive content is fetched on demand and shown to you in the app. It is not copied into the
          app&apos;s database, used for advertising, or used to train any AI model.
        </p>
        <p>
          To keep the connection alive without asking you to sign in repeatedly, the app stores a Google refresh token.
          It is encrypted (AES-256-GCM) before it is saved, kept in a database table that only your own signed-in session
          can read, and used only on the server to obtain short-lived access tokens.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-stone-900 dark:text-stone-50">Sharing</h2>
        <p>
          Your Google data is not sold, rented or shared with third parties. It is processed only by the infrastructure
          that runs the app (Vercel for hosting, Supabase for the database).
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-stone-900 dark:text-stone-50">Google API Services User Data Policy</h2>
        <p>
          Golem OS&apos;s use and transfer of information received from Google APIs adheres to the{' '}
          <a
            className="underline"
            href="https://developers.google.com/terms/api-services-user-data-policy#limited-use"
            target="_blank"
            rel="noopener noreferrer"
          >
            Google API Services User Data Policy
          </a>
          , including the Limited Use requirements.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-stone-900 dark:text-stone-50">Retention and deletion</h2>
        <p>
          You can disconnect a Google account from the app at any time. Doing so revokes the token with Google and deletes
          the stored refresh token. You can also revoke access from your{' '}
          <a
            className="underline"
            href="https://myaccount.google.com/permissions"
            target="_blank"
            rel="noopener noreferrer"
          >
            Google Account permissions
          </a>{' '}
          page. To have the rest of your data deleted, contact us at the address below.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-stone-900 dark:text-stone-50">Contact</h2>
        <p>
          Questions about this policy: <a className="underline" href="mailto:max@bedextrous.com">max@bedextrous.com</a>.
        </p>
      </section>

      <footer className="border-t border-stone-200 pt-4 dark:border-stone-800">
        <Link href="/terms" className="underline">Terms of Service</Link>
        <span className="mx-2 text-stone-400">/</span>
        <Link href="/login" className="underline">Back to sign in</Link>
      </footer>
    </main>
  )
}
