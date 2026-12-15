'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import { Sun, Moon, Search, Mic } from 'lucide-react'
import { PILLARS } from '@/types/pillar'
import { createClient } from '@/lib/supabase/client'
import { useMounted } from '@/lib/use-mounted'
import { GlobalSearch } from './global-search'
import { VoiceCapture } from './voice-capture'
import { AccountMenu } from './account-menu'
import { MobileNav } from './mobile-nav'

export function GlobalNav({ email = null }: { email?: string | null }) {
  const pathname = usePathname()
  const router   = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()
  const [searchOpen, setSearchOpen] = useState(false)
  const [captureOpen, setCaptureOpen] = useState(false)

  // `mounted` avoids a hydration mismatch on the theme toggle
  // ⌘K / Ctrl+K shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(s => !s)
      }
      // ⌘⇧V / Ctrl+Shift+V opens voice capture
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'v') {
        e.preventDefault()
        setCaptureOpen(true)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    // Drop anything the service worker cached for this session
    try {
      if ('caches' in window) await Promise.all((await caches.keys()).map(k => caches.delete(k)))
      sessionStorage.clear()
    } catch { /* non-critical */ }
    router.push('/login')
  }

  return (
    <>
      <header className="sticky top-0 z-40 bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800">
        <div className="max-w-7xl mx-auto px-4 h-12 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="text-sm font-semibold text-stone-900 dark:text-stone-50 shrink-0"
            >
              Golem OS
            </Link>
            <nav aria-label="Primary" className="hidden sm:flex items-center gap-1">
              {Object.values(PILLARS).map((pillar) => {
                const isActive = pathname.startsWith(pillar.routes.root)
                return (
                  <Link
                    key={pillar.id}
                    href={pillar.routes.root}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                      isActive
                        ? pillar.activePill
                        : `text-stone-600 dark:text-stone-400 ${pillar.hoverPill}`
                    }`}
                  >
                    {pillar.label}
                  </Link>
                )
              })}
              <Link
                href="/focus"
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  pathname.startsWith('/focus')
                    ? 'bg-stone-800 text-white dark:bg-stone-100 dark:text-stone-900'
                    : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Focus
              </Link>
              <Link
                href="/people"
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  pathname.startsWith('/people')
                    ? 'bg-stone-800 text-white dark:bg-stone-100 dark:text-stone-900'
                    : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                People
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Search button */}
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden sm:flex items-center gap-2 px-3 h-8 text-sm text-muted border border-stone-200 dark:border-stone-700 rounded-lg hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
            >
              <Search size={13} />
              <span>Search</span>
              <kbd className="text-xs bg-stone-100 dark:bg-stone-800 px-1.5 py-0.5 rounded font-mono">⌘K</kbd>
            </button>

            {/* Mobile search icon */}
            <button
              onClick={() => setSearchOpen(true)}
              className="sm:hidden w-10 h-10 flex items-center justify-center rounded-lg text-muted hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              aria-label="Search"
            >
              <Search size={16} />
            </button>

            {/* Voice capture */}
            <button
              onClick={() => setCaptureOpen(true)}
              className="w-10 h-10 sm:w-8 sm:h-8 pointer-coarse:w-11 pointer-coarse:h-11 flex items-center justify-center rounded-lg text-muted hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              aria-label="Add tasks or updates by voice"
              title="Add tasks or updates by voice (⌘⇧V)"
            >
              <Mic size={15} />
            </button>

            {/* Dark mode toggle */}
            {mounted && (
              <button
                onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                className="w-8 h-8 pointer-coarse:w-11 pointer-coarse:h-11 flex items-center justify-center rounded-lg text-muted hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                aria-label="Toggle theme"
              >
                {resolvedTheme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              </button>
            )}

            <AccountMenu email={email} onSignOut={handleSignOut} />
          </div>
        </div>
      </header>

      <MobileNav />
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
      <VoiceCapture open={captureOpen} onClose={() => setCaptureOpen(false)} />
    </>
  )
}
