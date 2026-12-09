import { useState, type CSSProperties } from 'react'
import { playBoba } from '../lib/sound'

const NOTES = ['tap me!', 'slurp.', '50% sugar pls', 'less ice!', 'more pearls', 'ok one more']

/** The home screen's one toy: a cup that squashes and bounces its pearls when tapped. */
export function CupToy() {
  const [taps, setTaps] = useState(0)

  return (
    <div className="toy">
      <button className="cup" aria-label="Shake the cup" onClick={() => {
          playBoba()
          setTaps((t) => t + 1)
        }}>
        {/* Re-keyed on every tap so the squash animation restarts while focus stays on the button. */}
        <span key={taps} className={`cup-body ${taps > 0 ? 'bounce' : ''}`}>
        <svg viewBox="0 0 200 240" width="100%" height="100%" aria-hidden="true">
          <path className="straw" d="M112 40 L134 4" stroke="var(--ink)" strokeWidth="11" strokeLinecap="round" />
          <rect x="34" y="36" width="132" height="24" rx="9" fill="var(--ink)" />
          <path d="M46 60h108l-13 158a16 16 0 0 1-16 14H75a16 16 0 0 1-16-14z" fill="#fff" stroke="var(--ink)" strokeWidth="6" strokeLinejoin="round" />
          <path d="M53 110h94l-9 108a12 12 0 0 1-12 11H74a12 12 0 0 1-12-11z" fill="var(--accent)" />
          <g className="pearls" fill="var(--ink)">
            <circle style={{ '--d': '0ms' } as CSSProperties} cx="82" cy="212" r="9" />
            <circle style={{ '--d': '60ms' } as CSSProperties} cx="104" cy="218" r="9" />
            <circle style={{ '--d': '120ms' } as CSSProperties} cx="124" cy="208" r="9" />
            <circle style={{ '--d': '90ms' } as CSSProperties} cx="94" cy="194" r="9" />
            <circle style={{ '--d': '30ms' } as CSSProperties} cx="116" cy="190" r="9" />
          </g>
          <g fill="var(--ink)">
            <circle cx="84" cy="140" r="5" />
            <circle cx="116" cy="140" r="5" />
          </g>
          <path d="M92 152q8 7 16 0" stroke="var(--ink)" strokeWidth="5" fill="none" strokeLinecap="round" />
        </svg>
        </span>
      </button>
      <span className="note" aria-hidden="true">
        <svg width="34" height="24" viewBox="0 0 34 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 4C22 4 12 8 5 19" />
          <path d="M4 11l1 9 9-2" />
        </svg>
        {NOTES[taps % NOTES.length]}
      </span>
    </div>
  )
}
