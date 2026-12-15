import { ConfirmButton } from '../components/ConfirmButton'
import { Icon } from '../components/Icon'
import { isCoffeeMenu, linePrice, lineSummary, peso, splitBill, whose } from '../lib/order'
import type { Dining, OrderLine, StoreMenu } from '../lib/types'

interface Props {
  menu: StoreMenu
  lines: OrderLine[]
  createdAt: number
  /** The lines just added or edited: they "print" onto the receipt. */
  printedIds: string[]
  /** Called once the print animation has played, so it never replays on return. */
  onPrinted: () => void
  onAdd: () => void
  onEdit: (line: OrderLine) => void
  onDelete: (id: string) => void
  onLock: () => void
  onCancel: () => void
  onHome: () => void
  /** For here or to go; only coffee shops ask. */
  dining?: Dining
  onDining: (d: Dining) => void
}

/** A little empty-ish cup with a "+" badge; its tea fills up while the button is pressed. */
function AddCup() {
  return (
    <span className="r-add-cup" aria-hidden="true">
      <svg viewBox="0 0 32 40" width="30" height="37">
        <defs>
          <clipPath id="r-add-clip">
            <path d="M6 12h20l-2.4 22.6a2.5 2.5 0 0 1-2.5 2.4h-10.2a2.5 2.5 0 0 1-2.5-2.4z" />
          </clipPath>
        </defs>
        <g clipPath="url(#r-add-clip)">
          <rect className="r-add-tea" x="0" y="0" width="32" height="40" fill="var(--accent)" />
          <circle cx="12.5" cy="33" r="1.8" fill="var(--ink)" />
          <circle cx="17" cy="34" r="1.8" fill="var(--ink)" />
          <circle cx="20.5" cy="32.2" r="1.8" fill="var(--ink)" />
        </g>
        <path d="M18 12l3.5-9.5h3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path
          d="M6 12h20l-2.4 22.6a2.5 2.5 0 0 1-2.5 2.4h-10.2a2.5 2.5 0 0 1-2.5-2.4z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M4 12h24" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <span className="r-add-badge">
        <svg viewBox="0 0 12 12" width="9" height="9">
          <path d="M6 2v8M2 6h8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </span>
    </span>
  )
}

/** Blank ruled lines on an empty receipt, so it reads as "nothing ordered yet". */
const BLANK_LINES = 3

const stamp = new Intl.DateTimeFormat('en-PH', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

export function OrderList(props: Props) {
  const { menu, lines, createdAt, printedIds, onPrinted, onAdd, onEdit, onDelete, onLock, onCancel, onHome, dining, onDining } = props
  const coffee = isCoffeeMenu(menu)
  const bills = splitBill(menu, lines)
  const total = bills.reduce((s, b) => s + b.total, 0)
  const empty = lines.length === 0

  return (
    <main className="screen list">
      <header className="bar">
        <button className="round" onClick={onHome} aria-label="Back to shops">
          <Icon name="back" size={20} />
        </button>
        <span className="bar-title">{menu.name}</span>
        <ConfirmButton
          className="pill ghost small"
          title="Discard this order?"
          message={`All ${lines.length} drink${lines.length === 1 ? '' : 's'} on this receipt will be cleared. You can't undo this.`}
          confirmText="Discard order"
          ask={!empty}
          onConfirm={onCancel}
        >
          discard
        </ConfirmButton>
      </header>

      <div className="receipt-wrap">
        <article className="receipt" aria-label={`${menu.name} order`}>
          <header className="receipt-head">
            <h1>{menu.name}</h1>
            <p className="mono">ORDER · {stamp.format(createdAt).toUpperCase()}</p>
          </header>

          <hr className="perf" />

          {bills.map((b) => (
            <section key={b.person} className="r-person" aria-label={b.person}>
              <h2 className="r-person-head">
                <span>{b.person}</span>
                <span className="mono">{peso(b.total)}</span>
              </h2>
              {b.lines.map((l) => {
                const { title, details } = lineSummary(menu, l)
                return (
                <div
                  key={l.id}
                  className={`r-line-wrap ${printedIds.includes(l.id) ? 'printed' : ''}`}
                  onAnimationEnd={(e) => e.animationName === 'ink' && onPrinted()}
                >
                  <div className="r-line">
                    {/* Named by what it shows (so voice control can say it), with "Edit" for screen readers. */}
                    <button className="r-line-body" onClick={() => onEdit(l)} data-line-id={l.id}>
                      <span className="sr-only">Edit {whose(l.person)} drink: </span>
                      <strong>{title}</strong>
                      <span>{details || (coffee ? 'As it comes' : '')}</span>
                    </button>
                    <span className="r-price mono">{peso(linePrice(menu, l))}</span>
                    <button className="r-remove" aria-label={`Remove ${whose(l.person)} ${l.drink}`} onClick={() => onDelete(l.id)}>
                      <Icon name="trash" size={17} />
                    </button>
                  </div>
                </div>
                )
              })}
            </section>
          ))}

          {/* The next empty line on the receipt is the button. */}
          <button className={`r-add ${empty ? 'pulse' : ''}`} onClick={onAdd}>
            <AddCup />
            add a drink
          </button>
          {empty &&
            Array.from({ length: BLANK_LINES }, (_, i) => <div key={i} className="r-blank" aria-hidden="true" />)}

          <hr className="perf" />

          <div className="r-total">
            <span className="mono">
              TOTAL{!empty && ` · ${lines.length} DRINK${lines.length === 1 ? '' : 'S'}`}
            </span>
            <strong className="mono">{peso(total)}</strong>
          </div>
          <p className="r-fine">
            {coffee ? 'Extras are added at the counter. Prices may vary by branch.' : 'Prices may vary by branch.'}
          </p>
        </article>
      </div>

      {coffee && !empty && (
        <section className="card-box field dining">
          <h2 id="h-dining">
            For here or to go? <span className="muted">They'll ask</span>
          </h2>
          <div className="seg" role="group" aria-labelledby="h-dining">
            <button className={dining === 'here' ? 'on' : ''} aria-pressed={dining === 'here'} onClick={() => onDining('here')}>
              For here
              <small>dine in</small>
            </button>
            <button className={dining === 'to-go' ? 'on' : ''} aria-pressed={dining === 'to-go'} onClick={() => onDining('to-go')}>
              To go
              <small>take out</small>
            </button>
          </div>
        </section>
      )}

      {coffee && menu.tips && menu.tips.length > 0 && (
        <details className="card-box tips">
          <summary>
            <span className="tips-text">
              <strong>first time? what happens at the counter</strong>
              <span>{menu.tips.length} quick tips · tap to read</span>
            </span>
            <span className="tips-open" aria-hidden="true">
              <Icon name="chevron" size={18} />
            </span>
          </summary>
          <ol>
            {menu.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        </details>
      )}

      <footer className="dock">
        <div className="dock-inner">
          {empty ? (
            <button className="pill primary grow" onClick={onAdd}>
              Add a drink <Icon name="plus" size={18} />
            </button>
          ) : (
            <button className="pill primary grow" onClick={onLock}>
              show the cashier <Icon name="arrow" size={18} />
            </button>
          )}
        </div>
      </footer>
    </main>
  )
}
