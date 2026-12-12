import { useId } from 'react'

/**
 * Generic picture of what a shop sells, used instead of the shop's real logo (which we can't use).
 * Add a new kind here when a shop sells something else, e.g. coffee or juice.
 */
export type StoreIconKind = 'milk-tea' | 'coffee'

/** Sealed milk tea cup: straw poked through the film top, a milk swirl in the tea, pearls at the bottom. */
export function MilkTea({ size = 34 }: { size?: number }) {
  const clip = useId()
  const body = 'M11 14h26l-3 28.5a3 3 0 0 1-3 2.5H17a3 3 0 0 1-3-2.5z'
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <path d={body} />
        </clipPath>
      </defs>
      <path d={body} fill="#fff" />
      <g clipPath={`url(#${clip})`}>
        <rect x="0" y="19" width="48" height="30" fill="var(--accent)" />
        <path d="M8 24c4-3 8 3 12 0s8-3 12 0 8 3 12 0" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="2.2" strokeLinecap="round" />
        <g fill="var(--ink)">
          <circle cx="19" cy="40" r="2.6" />
          <circle cx="25" cy="41.5" r="2.6" />
          <circle cx="30.5" cy="39.5" r="2.6" />
          <circle cx="22" cy="35.5" r="2.6" />
          <circle cx="28" cy="35" r="2.6" />
        </g>
      </g>
      <path d={body} fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <ellipse cx="24" cy="14" rx="14" ry="3" fill="#fff" stroke="var(--ink)" strokeWidth="2.4" />
      <path d="M30 2.5 25 14" stroke="var(--ink)" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  )
}

/** Plain takeaway coffee cup: lid, sleeve, no logo. */
export function Coffee({ size = 34 }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <path d="M13 15h22l-2.6 27.5a3 3 0 0 1-3 2.5H18.6a3 3 0 0 1-3-2.5z" fill="#fff" stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M14.4 24h19.2l-1.2 12H15.6z" fill="var(--accent)" stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M11 15h26" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M14 15l1.5-5h17l1.5 5" fill="#fff" stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M20 10V7.5h8V10" fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  )
}

export function StoreIcon({ kind, name }: { kind?: StoreIconKind; name: string }) {
  if (kind === 'milk-tea') {
    return (
      <span className="shop-logo pic">
        <MilkTea />
      </span>
    )
  }
  if (kind === 'coffee') {
    return (
      <span className="shop-logo pic">
        <Coffee />
      </span>
    )
  }
  // Unknown kind: fall back to the shop's initials.
  return <span className="shop-logo">{name.replace(/[^A-Za-z0-9 ]/g, '').slice(0, 2)}</span>
}
