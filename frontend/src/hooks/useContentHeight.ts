import { useEffect, useRef, useState } from 'react'

/** Tracks the rendered height of an element so a chart can fill it. */
export function useContentHeight(initialHeight = 320) {
  const contentRef = useRef<HTMLDivElement>(null)
  const [contentHeight, setContentHeight] = useState(initialHeight)

  useEffect(() => {
    const el = contentRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      setContentHeight(entry.contentRect.height)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return { contentRef, contentHeight }
}
