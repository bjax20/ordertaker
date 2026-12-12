import { useEffect, useLayoutEffect, useRef } from 'react'

/**
 * Cloudflare Turnstile, the free bot check. Usually invisible: it only shows a box when it's unsure.
 * The script loads only when this mounts (the about page's form), never on the rest of the app.
 * A token works once: remount (change the key) after each send.
 */
interface TurnstileApi {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string
  remove: (id: string) => void
}
declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

let loading: Promise<TurnstileApi> | null = null
function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    s.async = true
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('no turnstile')))
    s.onerror = () => {
      loading = null
      reject(new Error('turnstile failed to load'))
    }
    document.head.appendChild(s)
  })
  return loading
}

interface Props {
  siteKey: string
  onToken: (token: string) => void
}

export function Turnstile({ siteKey, onToken }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const cb = useRef(onToken)
  useLayoutEffect(() => {
    cb.current = onToken
  })

  useEffect(() => {
    let id: string | null = null
    let gone = false
    loadTurnstile()
      .then((t) => {
        if (gone || !box.current) return
        id = t.render(box.current, {
          sitekey: siteKey,
          appearance: 'interaction-only',
          callback: (token: string) => cb.current(token),
          'expired-callback': () => cb.current(''),
          'error-callback': () => cb.current(''),
        })
      })
      .catch(() => cb.current(''))
    return () => {
      gone = true
      if (id && window.turnstile) window.turnstile.remove(id)
    }
  }, [siteKey])

  return <div ref={box} className="turnstile" />
}
