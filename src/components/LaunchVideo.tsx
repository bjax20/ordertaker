import { useState } from 'react'
import { Icon } from './Icon'

/**
 * The launch video, light: just a card until someone taps. The <video> isn't in the page
 * before that, so nothing of the 1.7 MB file downloads. (.mp4 and .jpg aren't in the PWA precache
 * globs, so the offline install doesn't grow either.)
 */
export function LaunchVideo() {
  const [open, setOpen] = useState(false)

  if (open) {
    return (
      <div className="launch open">
        <video
          className="launch-video"
          src="/launch/launch.mp4"
          poster="/launch/poster.jpg"
          controls
          autoPlay
          playsInline
          preload="auto"
        />
        <button className="pill small" onClick={() => setOpen(false)}>
          close <Icon name="close" size={16} />
        </button>
      </div>
    )
  }

  return (
    <button className="shop launch" onClick={() => setOpen(true)}>
      <span className="shop-logo launch-play">
        <Icon name="play" size={18} />
      </span>
      <span className="shop-text">
        <strong>watch the launch</strong>
        <span>49 seconds · see how it works</span>
      </span>
    </button>
  )
}
