import { useEffect, useRef, useState } from 'react'
import { playBoba } from '../lib/sound'
import { MilkTea } from './StoreIcon'

/**
 * The dev's personal GCash "Receive money" QR. Kept out of the git repo: it lives in the project's
 * Vercel Blob store (public, read-only URL). The service worker caches it after the first view.
 */
const QR_SRC = 'https://nahyoaeylscemsfm.public.blob.vercel-storage.com/tip/gcash-qr.jpg'
const QR_FILE = 'ordertaker-gcash-qr.jpg'

/**
 * "Buy me a milk tea" button in the footer; opens the GCash QR. A phone can't scan its own screen, so there's also a
 * Save button: people save the image, then pick it from GCash's "Upload QR".
 */
export function TipJar() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        className="tip-link"
        onClick={() => {
          playBoba()
          setOpen(true)
        }}
      >
        <span className="tip-cup">
          <MilkTea size={28} />
        </span>
        Buy me a milk tea
      </button>
      {open && <TipSheet onClose={() => setOpen(false)} />}
    </>
  )
}

function TipSheet({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  // The QR is a tall GCash card, so the sheet shows it small and a tap opens it full screen.
  const [zoomed, setZoomed] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  /** Phones: the share sheet has "Save Image". Elsewhere: a plain download. */
  const save = async () => {
    try {
      const blob = await (await fetch(QR_SRC)).blob()
      const file = new File([blob], QR_FILE, { type: blob.type || 'image/jpeg' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] })
        return
      }
    } catch (e) {
      // The person closed the share sheet: nothing else to do.
      if (e instanceof DOMException && e.name === 'AbortError') return
    }
    // Browsers ignore `download` across sites, so fetch it and save a same-origin copy.
    try {
      const url = URL.createObjectURL(await (await fetch(QR_SRC)).blob())
      const a = document.createElement('a')
      a.href = url
      a.download = QR_FILE
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch {
      window.open(QR_SRC, '_blank', 'noopener')
    }
  }

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="tip-title"
      onCancel={(e) => {
        e.preventDefault()
        // Esc closes the enlarged QR first, then the sheet.
        if (zoomed) setZoomed(false)
        else onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="sheet-card tip-card">
        <h2 id="tip-title" className="sheet-title">
          Buy me a milk tea
        </h2>
        <p className="sheet-message">ordertaker is free. Kung medyo nakatulong yung app baka pwede mo ko bigyan ng pang milk tea ko? pls sige na. generous ka naman eh</p>
        <button className="tip-qr" onClick={() => setZoomed(true)} aria-label="Enlarge the GCash QR code">
          <span className="tip-crop">
            <img src={QR_SRC} alt="GCash QR code for tipping the developer" width="683" height="1280" />
          </span>
          <span className="tip-hint">Tap to enlarge</span>
        </button>
        <p className="tip-how">Scan with GCash or Maya. On this phone? Save it, then use Upload QR in GCash.</p>
        <div className="sheet-actions">
          <button className="pill primary" onClick={save}>
            Save QR
          </button>
          <button className="pill ghost" onClick={onClose} autoFocus>
            Maybe later
          </button>
        </div>
      </div>
      {zoomed && (
        <button className="tip-full" onClick={() => setZoomed(false)} aria-label="Close the enlarged QR code" autoFocus>
          <img src={QR_SRC} alt="GCash QR code for tipping the developer" width="683" height="1280" />
          <span className="tip-zoom">Tap anywhere to close</span>
        </button>
      )}
    </dialog>
  )
}
