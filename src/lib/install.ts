// "Add to home screen": the site already keeps itself for offline use after the first visit, but
// an icon is what people tap at the counter with no signal (and on iPhone, home-screen apps keep
// their data; Safari can clear a plain site's after about a week unused).
//
// Chrome/Edge/Samsung fire `beforeinstallprompt`: keep it and open the real install dialog from our
// footer link. iPhone/iPad never prompt: show "Share → Add to Home Screen". Optional on purpose:
// only the quiet footer link, no cards or nagging.
import { useSyncExternalStore } from 'react'

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: InstallPromptEvent | null = null
let installedNow = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // we show our own button at a better moment
    deferred = e as InstallPromptEvent
    emit()
  })
  window.addEventListener('appinstalled', () => {
    installedNow = true
    deferred = null
    emit()
  })
}

export type Platform = 'prompt' | 'ios' | 'other'

export function isInstalled(): boolean {
  return (
    installedNow ||
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isIOS(): boolean {
  const ua = navigator.userAgent
  // iPadOS reports itself as a Mac; the touch screen gives it away.
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
}

/** How this browser installs: our button opens the real dialog, iPhone steps, or the browser's own menu. */
export function platform(): Platform {
  if (deferred) return 'prompt'
  return isIOS() ? 'ios' : 'other'
}

/** Open the browser's install dialog. Returns false if this browser has none to open. */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false
  const e = deferred
  deferred = null
  await e.prompt()
  const { outcome } = await e.userChoice
  if (outcome === 'accepted') installedNow = true
  emit()
  return true
}

let version = 0
listeners.add(() => version++)
/** Re-renders when the install state changes (prompt became available, installed). */
export function useInstallState(): number {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => version,
  )
}
