import { useId, type CSSProperties, type ReactNode } from 'react'

/** Cup body for the ice pictures. Interior runs from y=10 (rim) to y=50 (bottom). */
const CUP = 'M7 10h26l-3.2 37.5a3 3 0 0 1-3 2.5H13.2a3 3 0 0 1-3-2.5z'
const BOTTOM = 50

function Cup({ children, fillTop }: { children?: ReactNode; fillTop?: number }) {
  const clip = useId()
  return (
    <svg className="cup-icon" viewBox="0 -8 40 60" aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <path d={CUP} />
        </clipPath>
      </defs>
      {fillTop !== undefined && (
        <rect
          className="cup-fill"
          clipPath={`url(#${clip})`}
          x="0"
          y={fillTop}
          width="40"
          height={BOTTOM - fillTop}
          fill="var(--accent)"
        />
      )}
      {children}
      <path d={CUP} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M5 10h30" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

const CUBES = [
  { x: 11, y: 22 },
  { x: 21, y: 20 },
  { x: 15, y: 31 },
  { x: 23, y: 31 },
]
const CUBE_COUNT: Record<string, number> = { 'More Ice': 4, Normal: 3, 'Less Ice': 2, 'No Ice': 0 }
const STEAM = ['M14 4c-3-3 3-5 0-9', 'M20 4c-3-3 3-5 0-9', 'M26 4c-3-3 3-5 0-9']

/**
 * Ice: fewer cubes as it gets less icy; Warm and Hot show steam instead.
 * steamLines (1–3) overrides the steam, for shops with more than two heat levels.
 */
export function IceCup({ level, steamLines }: { level: string; steamLines?: number }) {
  const cubes = CUBE_COUNT[level] ?? 0
  const steam =
    steamLines === 1 ? [STEAM[1]]
    : steamLines === 2 ? [STEAM[0], STEAM[2]]
    : steamLines === 3 ? STEAM
    : level === 'Hot' ? STEAM
    : level === 'Warm' ? [STEAM[1]]
    : []
  return (
    <Cup fillTop={18}>
      {CUBES.slice(0, cubes).map((c, i) => (
        <rect
          key={i}
          className="cube"
          x={c.x}
          y={c.y}
          width="7.5"
          height="7.5"
          rx="1.8"
          style={{ '--i': i } as CSSProperties}
          fill="#fff"
          stroke="var(--ink)"
          strokeWidth="1.4"
        />
      ))}
      {steam.map((d, i) => (
        <path key={d} className="steam" style={{ '--i': i } as CSSProperties} d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      ))}
    </Cup>
  )
}
