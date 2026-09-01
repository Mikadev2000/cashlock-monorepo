import type { CSSProperties, ReactNode } from 'react'
import './BorderGlow.scss'

export interface BorderGlowProps {
  children: ReactNode
  /** Corner radius in px. Match the wrapped element's own radius. */
  radius?: number
  /** Ring thickness in px. */
  ring?: number
  /** Seconds for one full rotation. */
  speed?: number
  /** Gradient stops. Repeat the first colour last for a seamless loop. */
  colors?: string[]
  /** Render the blurred halo behind the ring. */
  glow?: boolean
  paused?: boolean
  /**
   * Sweep a linear gradient instead of rotating a conic one. Rotation needs
   * @property (Chrome 85+ / Safari 16.4+ / Firefox 128+); the sweep animates
   * everywhere. Use it only if you must support below that floor.
   */
  sweep?: boolean
  className?: string
  style?: CSSProperties
}

const DEFAULT_COLORS = ['#EF7BAA', '#BBD83D', '#689CE3', '#CD8AE4', '#EF7BAA']

/**
 * Animated metallic ring, done entirely in CSS.
 *
 * Purely presentational — no effects, no refs, no observers, no animation loop.
 * Every prop lands on a custom property that the stylesheet reads, so React
 * re-renders cost a style recalc and nothing more, and StrictMode's double
 * render is a no-op.
 */
export function BorderGlow({
  children,
  radius = 8,
  ring = 2,
  speed = 4,
  colors = DEFAULT_COLORS,
  glow = true,
  paused = false,
  sweep = false,
  className,
  style,
}: BorderGlowProps) {
  const vars = {
    '--bglow-radius': `${radius}px`,
    '--bglow-ring': `${ring}px`,
    '--bglow-speed': `${speed}s`,
    '--bglow-colors': colors.join(', '),
    '--bglow-play': paused ? 'paused' : 'running',
  } as CSSProperties

  const classes = ['border-glow']
  if (sweep) classes.push('border-glow--sweep')
  if (className) classes.push(className)

  return (
    <div
      className={classes.join(' ')}
      data-glow={glow ? 'true' : 'false'}
      style={{ ...vars, ...style }}
    >
      {children}
    </div>
  )
}
