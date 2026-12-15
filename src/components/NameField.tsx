import type { RefObject } from 'react'
import { ME } from '../lib/order'
import { Icon } from './Icon'

interface Props {
  /** The question, e.g. "Who's it for?" */
  label: string
  value: string
  onChange: (name: string) => void
  /** Names to offer as one-tap buttons: this order's first, then ones used before. */
  names: string[]
  inputRef: RefObject<HTMLInputElement | null>
  /** The line under the field. */
  hint?: string
}

/**
 * Optional name. Left blank, the drink is "Me". Names already used are one-tap buttons, so nobody
 * has to type the same name twice: slow for everyone, and slowest with a screen reader keyboard.
 */
export function NameField({ label, value, onChange, names, inputRef, hint = "Leave it blank if it's for you." }: Props) {
  const typed = value.trim().toLowerCase()
  const offered = names.filter((n) => n !== ME).slice(0, 6)

  return (
    <section className="card-box field">
      <h2 id="h-name">
        <span className="step-dot optional" aria-hidden="true">
          <Icon name="plus" size={14} />
        </span>
        <label htmlFor="person">{label}</label>
        <span className="muted" aria-hidden="true">
          Optional
        </span>
      </h2>
      <input
        ref={inputRef}
        id="person"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Me"
        aria-describedby="person-hint"
        autoComplete="off"
        autoCapitalize="words"
        enterKeyHint="done"
        maxLength={24}
      />
      {offered.length > 0 && (
        <div className="chips" role="group" aria-label="Names used before">
          {offered.map((n) => {
            const on = n.toLowerCase() === typed
            return (
              <button key={n} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => onChange(on ? '' : n)}>
                {on && <Icon name="check" size={16} />}
                {n}
              </button>
            )
          })}
        </div>
      )}
      <p className="hint" id="person-hint">
        {hint}
      </p>
    </section>
  )
}
