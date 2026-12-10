import { useState } from 'react'
import { isInstalled, platform, promptInstall, useInstallState } from '../lib/install'
import { Icon } from './Icon'

/** The steps for browsers with no install dialog to open. */
function Steps() {
  return platform() === 'ios' ? (
    <p className="install-steps">
      Tap <span className="install-share" aria-label="Share"><Icon name="share" size={15} /></span> Share in Safari,
      then <strong>Add to Home Screen</strong>.
    </p>
  ) : (
    <p className="install-steps">
      Open your browser's menu <strong>⋮</strong>, then <strong>Add to Home screen</strong> or <strong>Install app</strong>.
    </p>
  )
}

/** A quiet link in the home footer, there until installed. Optional: no prompts, no nagging. */
export function InstallLink() {
  useInstallState()
  const [steps, setSteps] = useState(false)
  if (isInstalled()) return null
  return (
    <div className="install-link">
      <button
        onClick={async () => {
          if (!(await promptInstall())) setSteps((s) => !s)
        }}
      >
        install for offline use
      </button>
      {steps && <Steps />}
    </div>
  )
}
