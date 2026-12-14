import { ConfirmButton } from '../components/ConfirmButton'
import { CupToy } from '../components/CupToy'
import { Icon } from '../components/Icon'
import { InstallLink } from '../components/InstallLink'
import { LaunchVideo } from '../components/LaunchVideo'
import { StoreIcon } from '../components/StoreIcon'
// Tip button hidden until the app has regular users; restore this import and <TipJar /> below.
// import { TipJar } from '../components/TipJar'
import { Wordmark } from '../components/Logo'
import type { Order } from '../lib/types'
import { getStore, STORES } from '../stores'

interface Props {
  order: Order | null
  onStart: (storeId: string) => void
  onResume: () => void
  onAbout: () => void
}

function drinkCount(n: number) {
  return `${n} drink${n === 1 ? '' : 's'}`
}

export function Home({ order, onStart, onResume, onAbout }: Props) {
  const current = order ? getStore(order.storeId) : null
  const hasDrinks = (order?.lines.length ?? 0) > 0

  return (
    <div className="home">
      <header className="nav">
        <Wordmark />
      </header>

      <main>
        <section className="hero reveal">
          <CupToy />
          <h1 className="display">
            one phone.
            <br />
            every order.
          </h1>
        </section>

        <section className="shops reveal" aria-label="Shops" style={{ animationDelay: '80ms' }}>
          {!hasDrinks && <p className="eyebrow">Where are you ordering?</p>}

          <ul className="shop-list">
            {STORES.map((s) => {

              if (order && hasDrinks && order.storeId === s.id) {
                return (
                  <li key={s.id} className="shop open">
                    <div className="shop-row">
                      <StoreIcon kind={s.icon} name={s.name} />
                      <span className="shop-text">
                        <strong>{s.name}</strong>
                        {s.description && <span>{s.description}</span>}
                      </span>
                    </div>
                    <div className="shop-actions">
                      <button className="pill primary small grow" onClick={onResume}>
                        continue order <Icon name="arrow" size={16} />
                      </button>
                    </div>
                  </li>
                )
              }

              const body = (
                <>
                  <StoreIcon kind={s.icon} name={s.name} />
                  <span className="shop-text">
                    <strong>{s.name}</strong>
                    {s.description && <span>{s.description}</span>}
                  </span>
                  <span className="go">
                    <Icon name="arrow" size={18} />
                  </span>
                </>
              )
              return (
                <li key={s.id}>
                  {hasDrinks ? (
                    // Another shop has drinks in progress: starting here would throw them away.
                    <ConfirmButton
                      className="shop"
                      title={`Switch to ${s.name}?`}
                      message={`This clears your ${current?.name} order (${drinkCount(order?.lines.length ?? 0)}). You can't undo this.`}
                      confirmText={`Switch to ${s.name}`}
                      onConfirm={() => onStart(s.id)}
                    >
                      {body}
                    </ConfirmButton>
                  ) : (
                    <button className="shop" onClick={() => (order?.storeId === s.id ? onResume() : onStart(s.id))}>
                      {body}
                    </button>
                  )}
                </li>
              )
            })}
            <li className="shop soon" aria-label="More shops coming soon">
              <span className="shop-logo">
                <Icon name="plus" size={18} />
              </span>
              <span className="shop-text">
                <strong>more shops brewing.</strong>
                <span>coco and starbucks for now. more shops later!</span>
              </span>
            </li>
          </ul>

          <LaunchVideo />
        </section>
      </main>

      <footer className="foot">
        {/* <TipJar /> */}
        <div className="foot-links">
          <InstallLink />
          <button className="foot-link" onClick={onAbout}>
            send feedback
          </button>
        </div>
        <p>free · no sign-up · not affiliated with any shop · menus and prices may vary by branch</p>
      </footer>
    </div>
  )
}
