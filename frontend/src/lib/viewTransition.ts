import { flushSync } from 'react-dom'

interface ViewTransitionOptions {
  /** Extra condition for animating, e.g. a viewport check. Defaults to true. */
  when?: boolean
}

/**
 * Runs a state update inside a View Transition when the browser supports it and the
 * user allows motion; otherwise runs it directly. The DOM changes once (so charts and
 * grids lay out once) and the browser animates snapshots of the old and new states.
 */
export function withViewTransition(update: () => void, { when = true }: ViewTransitionOptions = {}) {
  const canAnimate =
    when &&
    typeof document.startViewTransition === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!canAnimate) {
    update()
    return
  }

  // flushSync makes React commit inside the callback, before the "new" snapshot is taken
  document.startViewTransition(() => flushSync(update))
}
