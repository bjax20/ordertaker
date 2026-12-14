import { useState } from 'react'
import { Icon } from '../components/Icon'
import { Turnstile } from '../components/Turnstile'
import {
  cooldownLeft,
  FEEDBACK_KINDS,
  MIN_LENGTH,
  sendFeedback,
  TURNSTILE_SITE_KEY,
  type FeedbackKind,
  type SendError,
} from '../lib/feedback'

const ERRORS: Record<SendError, string> = {
  offline: "you're offline right now. try again when you're back online.",
  'too-many': "that's a lot of messages at once. try again in a few minutes.",
  check: "couldn't check that you're not a bot. try once more?",
  failed: "that didn't go through. try again in a bit?",
}

interface Props {
  onBack: () => void
}

type Status = 'idle' | 'sending' | 'sent' | 'error'

/** Why this exists, and one simple way to say something back. */
export function About({ onBack }: Props) {
  const [kind, setKind] = useState<FeedbackKind>('bug')
  const [message, setMessage] = useState('')
  const [contact, setContact] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  // Hidden from people (see .hp); bots fill it in.
  const [website, setWebsite] = useState('')
  const [token, setToken] = useState('')
  // A Turnstile token works once: a new key remounts it for a fresh one.
  const [check, setCheck] = useState(0)
  const long = message.trim().length >= MIN_LENGTH

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (status === 'sending') return
    if (!long) {
      setError(`a little more, please: at least ${MIN_LENGTH} characters.`)
      setStatus('error')
      return
    }
    const wait = cooldownLeft()
    if (wait > 0) {
      setError(`you just sent one. you can send another in ${Math.ceil(wait / 1000)} seconds.`)
      setStatus('error')
      return
    }
    if (!token) {
      setError(navigator.onLine ? "one sec, still checking you're not a bot. tap send again." : ERRORS.offline)
      setStatus('error')
      return
    }
    setStatus('sending')
    try {
      await sendFeedback({ kind, message: message.trim(), contact: contact.trim(), website, token })
      setStatus('sent')
    } catch (err) {
      const reason = (err as Error).message as SendError
      setError(ERRORS[reason] ?? ERRORS.failed)
      setStatus('error')
    } finally {
      setToken('')
      setCheck((c) => c + 1)
    }
  }

  return (
    <main className="screen about">
      <header className="bar">
        <button className="round" onClick={onBack} aria-label="Back">
          <Icon name="back" size={20} />
        </button>
        <span className="bar-title">feedback</span>
        <span className="round-spacer" />
      </header>

      <section className="card-box about-form" aria-labelledby="h-feedback">
        {status === 'sent' ? (
          <div className="about-sent" role="status">
            <h2 id="h-feedback">thank you.</h2>
            <p>got it. i read every message.</p>
            <button
              className="pill ghost small"
              onClick={() => {
                setMessage('')
                setStatus('idle')
              }}
            >
              send another
            </button>
          </div>
        ) : (
          <form onSubmit={send}>
            <h2 id="h-feedback">tell me what you think.</h2>
            <p className="hint">a bug, a missing drink or shop, a wrong price, or just an idea. i read every message.</p>

            <div className="chips" role="group" aria-label="What is it about?">
              {FEEDBACK_KINDS.map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`chip ${kind === k ? 'on' : ''}`}
                  aria-pressed={kind === k}
                  onClick={() => setKind(k)}
                >
                  {k}
                </button>
              ))}
            </div>

            <label className="sr-only" htmlFor="fb-message">
              Your message
            </label>
            <textarea
              id="fb-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                kind === 'bug' ? 'what happened? what did you tap?' : kind === 'idea' ? 'what would make it better?' : 'anything'
              }
              rows={5}
              maxLength={2000}
            />

            {/* Honeypot: off screen and skipped by keyboards and screen readers; only bots fill it. */}
            <div className="hp" aria-hidden="true">
              <label htmlFor="fb-website">Website</label>
              <input id="fb-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>

            <label className="about-label" htmlFor="fb-contact">
              want a reply? <span className="muted">optional</span>
            </label>
            <input
              id="fb-contact"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="email or @handle"
              autoComplete="off"
              maxLength={120}
            />

            {status === 'error' && (
              <p className="needs" role="alert">
                {error}
              </p>
            )}

            {TURNSTILE_SITE_KEY && <Turnstile key={check} siteKey={TURNSTILE_SITE_KEY} onToken={setToken} />}

            <button className={`pill primary grow about-send ${long ? '' : 'waiting'}`} disabled={status === 'sending'}>
              {status === 'sending' ? 'sending…' : 'send'}
            </button>
          </form>
        )}
      </section>

      {/* The story, folded: the form comes first, this is an optional read. */}
      <details className="card-box tips about-story">
        <summary>
          <span className="tips-text">
            <strong>why i made this</strong>
            <span>a short story · tap to read</span>
          </span>
          <span className="tips-open" aria-hidden="true">
            <Icon name="chevron" size={18} />
          </span>
        </summary>
        <div className="about-note">
          <p>
            my girlfriend, her sister and i went to sm nuvali since it had just opened. after lunch we went looking for
            dessert and found coco. it was only my second time trying it. it's all over tiktok, and we wanted to try more
            flavors and customizations.
          </p>
          <p>
            i was ordering for all of us. the line was long and slow, because people were customizing their drinks right in
            front of the cashier. i stood there for 30 minutes, getting anxious. there was a lot to remember, and saying my
            order out loud felt like giving a presentation.
          </p>
          <p>
            so i asked my girlfriend to send me the tiktok screenshots. i said part of the order, and for the rest i just
            showed the cashier the screenshots so she could type it in.
          </p>
          <p>
            it made me wonder if other customers do this too. what if everyone built their order while waiting in line, then
            just showed it at the counter? maybe the line would move faster too.
          </p>
          <p>
            i don't want to overexplain myself or my order. i just want to show up, show my phone and pay.
          </p>
          <p>
            i'm not affiliated with any of the shops here. i'm just an independent customer who wants ordering to feel a
            little less stressful.
          </p>
          <p className="about-sign">— the person who made this</p>
        </div>
      </details>
    </main>
  )
}
