/**
 * Sends the about page's feedback to our own /api/feedback (api/feedback.ts), which checks it and
 * emails it to the owner. No keys or email addresses are in the page.
 *
 * The phone-side checks here are only manners (they stop button-mashing); the server does the real work.
 */
export type FeedbackKind = 'bug' | 'idea' | 'something else'
export const FEEDBACK_KINDS: FeedbackKind[] = ['bug', 'idea', 'something else']
export const MIN_LENGTH = 5
export const COOLDOWN_MS = 60 * 1000

/** Cloudflare Turnstile site key (public). The dev fallback is Cloudflare's always-pass test key. */
export const TURNSTILE_SITE_KEY: string =
  import.meta.env.VITE_TURNSTILE_SITE_KEY ?? (import.meta.env.DEV ? '1x00000000000000000000AA' : '')

export interface Feedback {
  kind: FeedbackKind
  message: string
  /** Optional: how to reply (email, @handle). */
  contact: string
  /** The hidden honeypot field; people leave it empty. */
  website: string
  /** Turnstile's proof that a real browser is sending this. */
  token: string
}

const LAST_KEY = 'ordertaker:feedback-last'

/** Milliseconds until another message can be sent from this phone (0 = now). */
export function cooldownLeft(now = Date.now()): number {
  const last = Number(localStorage.getItem(LAST_KEY) ?? 0)
  return Math.max(0, last + COOLDOWN_MS - now)
}

export type SendError = 'offline' | 'too-many' | 'check' | 'failed'

/** Sends one message. Resolves on success; throws an Error whose message is a SendError. */
export async function sendFeedback(f: Feedback): Promise<void> {
  if (!navigator.onLine) throw new Error('offline')
  let res: Response
  try {
    res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(f),
    })
  } catch {
    throw new Error(navigator.onLine ? 'failed' : 'offline')
  }
  if (res.status === 429) throw new Error('too-many')
  if (res.status === 403) throw new Error('check')
  if (!res.ok) throw new Error('failed')
  localStorage.setItem(LAST_KEY, String(Date.now()))
}
