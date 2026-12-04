'use client'
import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Mic, Square, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button, Modal, Textarea } from '@/components/ui'
import { createRow, updateRow } from '@/app/actions/crud'
import { CAPTURE_PILLARS, describeAction, type CaptureAction, type CapturePillar } from '@/lib/capture'

// Minimal Web Speech API typings (not in lib.dom for every TS version)
type SpeechResultList = ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>
interface SpeechRecognitionLike {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((e: { resultIndex: number; results: SpeechResultList }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onstart: (() => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}
type SpeechCtor = new () => SpeechRecognitionLike

function getSpeechCtor(): SpeechCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

const localToday = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function pillarFromPath(path: string): CapturePillar | null {
  const seg = path.split('/')[1]
  return (CAPTURE_PILLARS as readonly string[]).includes(seg) ? (seg as CapturePillar) : null
}

async function applyAction(a: CaptureAction) {
  if (a.kind === 'create_task') {
    return createRow('tasks', { name: a.name, pillar: a.pillar, status: a.status, priority: a.priority, due_date: a.due_date })
  }
  if (a.kind === 'update_task') return updateRow('tasks', a.task_id, a.changes)
  return createRow('notes', { title: `Update: ${a.task_name}`.slice(0, 500), content: a.content, pillar: a.pillar, parent_task_id: a.task_id })
}

/** Mounted only while open, so every open starts fresh. */
export function VoiceCapture({ open, onClose }: { open: boolean; onClose: () => void }) {
  return open ? <CapturePanel onClose={onClose} /> : null
}

function CapturePanel({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const pathname = usePathname()
  const [supported] = useState(() => getSpeechCtor() !== null)
  const [listening, setListening] = useState(false)
  const [text, setText] = useState('')
  const [interim, setInterim] = useState('')
  const [busy, setBusy] = useState<'interpret' | 'save' | null>(null)
  const [actions, setActions] = useState<CaptureAction[] | null>(null)
  const [checked, setChecked] = useState<boolean[]>([])
  const recRef = useRef<SpeechRecognitionLike | null>(null)

  const stop = () => recRef.current?.stop()

  const start = () => {
    const Ctor = getSpeechCtor()
    if (!Ctor) return
    const rec = new Ctor()
    rec.continuous = true
    rec.interimResults = true
    rec.lang = navigator.language || 'en-US'
    rec.onresult = e => {
      let finalChunk = ''
      let pending = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]
        if (r.isFinal) finalChunk += r[0].transcript
        else pending += r[0].transcript
      }
      if (finalChunk) setText(t => (t ? `${t.trimEnd()} ${finalChunk.trim()}` : finalChunk.trim()))
      setInterim(pending)
    }
    rec.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast.error('Microphone access was blocked')
      else if (e.error !== 'no-speech' && e.error !== 'aborted') toast.error(`Voice error: ${e.error}`)
    }
    rec.onstart = () => setListening(true)
    rec.onend = () => { setListening(false); setInterim(''); recRef.current = null }
    recRef.current = rec
    rec.start()
  }

  // Start listening as soon as the panel opens, and stop on close
  useEffect(() => {
    if (supported) start()
    return () => recRef.current?.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const interpret = async () => {
    stop()
    const transcript = `${text} ${interim}`.trim()
    if (!transcript) return
    setBusy('interpret')
    try {
      const res = await fetch('/api/capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript, pillar: pillarFromPath(pathname), today: localToday() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Could not interpret that')
      setActions(data.actions)
      setChecked(data.actions.map(() => true))
      if (data.actions.length === 0) toast('Nothing to add from that note')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not interpret that')
    } finally {
      setBusy(null)
    }
  }

  const save = async () => {
    if (!actions) return
    const chosen = actions.filter((_, i) => checked[i])
    if (chosen.length === 0) return
    setBusy('save')
    const results = await Promise.all(chosen.map(a => applyAction(a).catch(e => ({ ok: false as const, error: String(e) }))))
    setBusy(null)
    const failed = results.filter(r => !r.ok)
    const saved = results.length - failed.length
    if (saved) toast.success(`Saved ${saved} ${saved === 1 ? 'change' : 'changes'}`)
    if (failed.length) {
      toast.error(`${failed.length} couldn't be saved: ${(failed[0] as { error: string }).error}`)
      return
    }
    router.refresh()
    onClose()
  }

  return (
    <Modal open onClose={onClose} title="Voice capture" size="md">
      <div className="space-y-3">
        {!supported && (
          <p className="text-xs text-muted">
            Voice input isn&apos;t available in this browser (try Chrome or Safari). You can still type below.
          </p>
        )}

        <div className="relative">
          <Textarea
            value={listening && interim ? `${text}${text ? ' ' : ''}${interim}` : text}
            onChange={e => { if (!listening) { setText(e.target.value); setActions(null) } }}
            readOnly={listening}
            rows={5}
            placeholder={'e.g. "Add a task to send the Acme invoice by Friday, and mark the website copy task done"'}
            aria-label="What you said"
          />
          {listening && (
            <span className="absolute top-2 right-2 flex items-center gap-1.5 text-xs text-red-500">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" /> Listening
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {supported && (
            listening ? (
              <Button variant="secondary" onClick={stop}><Square size={14} /> Stop</Button>
            ) : (
              <Button variant="secondary" onClick={() => { setActions(null); start() }} disabled={busy !== null}><Mic size={14} /> {text ? 'Keep talking' : 'Talk'}</Button>
            )
          )}
          <Button onClick={interpret} loading={busy === 'interpret'} disabled={!`${text}${interim}`.trim() || busy === 'save'}>
            <Sparkles size={14} /> Interpret
          </Button>
        </div>

        {actions && actions.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-stone-800">
            <p className="text-xs text-muted">Check what to save:</p>
            <ul className="space-y-1.5">
              {actions.map((a, i) => (
                <li key={i}>
                  <label className="flex items-start gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={checked[i] ?? false}
                      onChange={e => setChecked(c => c.map((v, j) => (j === i ? e.target.checked : v)))}
                    />
                    <span>{describeAction(a)}</span>
                  </label>
                </li>
              ))}
            </ul>
            <div className="flex justify-end">
              <Button onClick={save} loading={busy === 'save'} disabled={!checked.some(Boolean)}>
                Save {checked.filter(Boolean).length}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
