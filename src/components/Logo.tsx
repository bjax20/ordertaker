/**
 * In-app mark: the cup on its own, in ink. The tea is the one accent color in the whole UI.
 * (The home-screen app icon in public/icon.svg keeps a black tile, since phones need a solid icon.)
 */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size * 0.84} height={size} viewBox="0 0 168 200" aria-hidden="true">
      <path d="M100 30 L124 2" stroke="var(--ink)" strokeWidth="12" strokeLinecap="round" />
      <rect x="10" y="26" width="148" height="26" rx="10" fill="var(--ink)" />
      <path
        d="M24 52h120l-14 132a16 16 0 0 1-16 14H54a16 16 0 0 1-16-14z"
        fill="#fff"
        stroke="var(--ink)"
        strokeWidth="9"
        strokeLinejoin="round"
      />
      <path d="M32 104h104l-10 80a10 10 0 0 1-10 9H52a10 10 0 0 1-10-9z" fill="var(--accent)" />
      <g fill="var(--ink)">
        <circle cx="64" cy="176" r="10" />
        <circle cx="86" cy="182" r="10" />
        <circle cx="106" cy="172" r="10" />
      </g>
    </svg>
  )
}

export function Wordmark() {
  return (
    <span className="wordmark">
      <LogoMark />
      ordertaker
    </span>
  )
}
