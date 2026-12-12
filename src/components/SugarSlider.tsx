import { useRef, type CSSProperties } from 'react'

interface Level {
  name: string
  percent: number
  /** Big text on the stop; defaults to the percent. */
  label?: string
}

interface Props {
  /** Levels from least to most sweet. */
  levels: Level[]
  value: number | null
  onChange: (percent: number) => void
  labelledBy: string
}

/**
 * Sugar as a slider with fixed stops. It starts with no handle at all, so a level is never chosen
 * by accident: tap a stop (or its label) or drag along the track. The labels are real buttons,
 * so it also works by keyboard and screen reader.
 */
export function SugarSlider({ levels, value, onChange, labelledBy }: Props) {
  const track = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const n = levels.length
  const index = levels.findIndex((l) => l.percent === value)
  const at = (i: number) => `${((i + 0.5) / n) * 100}%`

  const pickAt = (clientX: number) => {
    const rect = track.current!.getBoundingClientRect()
    const i = Math.min(n - 1, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * n)))
    if (levels[i].percent !== value) onChange(levels[i].percent)
  }

  return (
    <div className={`slider ${index < 0 ? 'unset' : ''}`} style={{ '--n': n } as CSSProperties}>
      <div
        ref={track}
        className="slider-track"
        aria-hidden="true"
        onPointerDown={(e) => {
          dragging.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          pickAt(e.clientX)
        }}
        onPointerMove={(e) => dragging.current && pickAt(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <span className="slider-rail" style={{ left: at(0), right: at(0) }} />
        {levels.map((l, i) => (
          <span key={l.percent} className={`slider-stop ${i <= index ? 'on' : ''}`} style={{ left: at(i) }} />
        ))}
        {index >= 0 && (
          <>
            <span className="slider-fill" style={{ left: at(0), width: `${(index / n) * 100}%` }} />
            <span className="slider-thumb" style={{ left: at(index) }} />
          </>
        )}
      </div>
      <div className="slider-labels" role="radiogroup" aria-labelledby={labelledBy}>
        {levels.map((l) => (
          <button
            key={l.percent}
            role="radio"
            aria-checked={l.percent === value}
            className={l.percent === value ? 'on' : ''}
            onClick={() => onChange(l.percent)}
          >
            <span>{l.label ?? `${l.percent}%`}</span>
            <small>{l.name}</small>
          </button>
        ))}
      </div>
    </div>
  )
}
