import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Outlet } from 'react-router'
import { Header } from '../Header/Header'
import { Sidebar } from '../Sidebar/Sidebar'
import { AskAiDrawer } from '../AskAiDrawer/AskAiDrawer'
import { cn } from '@/lib/utils'
import './AppLayout.scss'

const MOBILE_MEDIA_QUERY = '(max-width: 639px)'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

// Must match the sidebar's width transition in Sidebar.scss
const SIDEBAR_DURATION_MS = 250
const SIDEBAR_EASING = 'cubic-bezier(0.2, 0, 0, 1)'
const PUSHED_CLASS = 'app-layout__main--pushed'

/** Current translateX (px) of an element, including any in-flight animation. */
function getTranslateX(el: HTMLElement) {
  const { transform } = getComputedStyle(el)
  return transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m41
}

/**
 * The element whose position represents "the page content": descend from main
 * through full-width wrappers to the first width-constrained element. Pages centre
 * their content (max-width + margin-inline: auto), so it moves by a different
 * amount than main itself when main's width changes.
 */
function getContentProbe(main: HTMLElement) {
  let el: Element = main
  while (el.firstElementChild) {
    const child = el.firstElementChild
    // clientWidth excludes the parent's scrollbar, so a full-width wrapper isn't mistaken for content
    if (child.getBoundingClientRect().width < el.clientWidth - 1) return child
    el = child
  }
  return el
}

export function AppLayout() {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isLocked, setIsLocked] = useState(
    () => localStorage.getItem('sidebar-locked') === 'true',
  )
  // Whether main's margin reserves the full sidebar width. Lags behind `isLocked`
  // while locking so the content can slide with `transform` and resize only once.
  const [isContentPushed, setIsContentPushed] = useState(isLocked)
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false)

  const mainRef = useRef<HTMLElement>(null)
  const slideRef = useRef<Animation | null>(null)

  useEffect(() => {
    localStorage.setItem('sidebar-locked', String(isLocked))
  }, [isLocked])

  /**
   * FLIP-style lock toggle: the content slides via `transform` (compositor-only)
   * in step with the sidebar's width transition, and its margin — which resizes
   * every chart/grid on the page — changes exactly once, when nothing is moving.
   */
  const toggleLock = () => {
    const main = mainRef.current
    const nextLocked = !isLocked

    if (!main || window.matchMedia(REDUCED_MOTION_QUERY).matches) {
      setIsLocked(nextLocked)
      setIsContentPushed(nextLocked)
      return
    }

    // Pick up from wherever an interrupted slide currently is; cancel before
    // measuring so getBoundingClientRect reflects layout, not the transform
    const currentX = getTranslateX(main)
    slideRef.current?.cancel()
    const probe = getContentProbe(main)
    const leftBefore = probe.getBoundingClientRect().left

    let slide: Animation
    if (nextLocked) {
      // Measure where the content will land once pushed: apply the class, read, revert.
      // All synchronous in one task, so nothing paints and ResizeObservers don't fire.
      main.classList.add(PUSHED_CLASS)
      const offset = probe.getBoundingClientRect().left - leftBefore
      main.classList.remove(PUSHED_CLASS)

      // Slide to the measured spot at the current width, then apply the margin at the end
      setIsLocked(true)
      slide = main.animate(
        [{ transform: `translateX(${currentX}px)` }, { transform: `translateX(${offset}px)` }],
        { duration: SIDEBAR_DURATION_MS, easing: SIDEBAR_EASING, fill: 'forwards' },
      )
      slide.onfinish = () => {
        // Commit the margin synchronously so it lands in the same frame the transform is removed
        flushSync(() => setIsContentPushed(true))
        slide.cancel()
        slideRef.current = null
      }
    } else {
      // Drop the margin now (content widens once), measure how far the content moved,
      // then slide it back from where it visually was
      flushSync(() => {
        setIsLocked(false)
        setIsContentPushed(false)
      })
      const startX = currentX + leftBefore - probe.getBoundingClientRect().left
      slide = main.animate(
        [{ transform: `translateX(${startX}px)` }, { transform: 'translateX(0)' }],
        { duration: SIDEBAR_DURATION_MS, easing: SIDEBAR_EASING },
      )
      slide.onfinish = () => {
        slideRef.current = null
      }
    }
    slideRef.current = slide
  }

  const handleSidebarToggle = () => {
    const isMobile = window.matchMedia(MOBILE_MEDIA_QUERY).matches
    if (isMobile) {
      setIsMobileSidebarOpen((v) => !v)
    } else {
      toggleLock()
    }
  }

  return (
    <div className="app-layout">
      <Header
        onSidebarToggle={handleSidebarToggle}
        onAskAiToggle={() => setIsAiDrawerOpen((v) => !v)}
      />
      <div className="app-layout__body">
        <Sidebar
          isLocked={isLocked}
          isMobileOpen={isMobileSidebarOpen}
          onMobileClose={() => setIsMobileSidebarOpen(false)}
        />
        {isMobileSidebarOpen && (
          <button
            type="button"
            className="app-layout__backdrop"
            aria-label="Close sidebar"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
        )}
        <main
          ref={mainRef}
          className={cn('app-layout__main', isContentPushed && 'app-layout__main--pushed')}
        >
          <Outlet />
        </main>
        <AskAiDrawer isOpen={isAiDrawerOpen} onClose={() => setIsAiDrawerOpen(false)} />
      </div>
    </div>
  )
}
