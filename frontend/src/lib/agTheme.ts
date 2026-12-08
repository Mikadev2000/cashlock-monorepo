import { themeQuartz } from 'ag-grid-community'

// Colours come from the --cl-* design tokens so grids follow light/dark mode.
export const agTheme = themeQuartz.withParams({
  backgroundColor: 'var(--cl-colour-surface)',
  foregroundColor: 'var(--cl-colour-text)',
  headerTextColor: 'var(--cl-colour-text-light)',
  borderColor: 'var(--cl-colour-border-strong)',
  headerBackgroundColor: 'var(--cl-colour-surface)',
  rowHoverColor: 'var(--cl-colour-surface-secondary-hover)',
  accentColor: 'oklch(0.43 0.12 142)',
  chromeBackgroundColor: 'var(--cl-colour-surface)',
  oddRowBackgroundColor: 'var(--cl-colour-base-gray-a2)',
  fontFamily: 'Inter Variable, Inter, sans-serif',
  fontSize: 12,
  rowHeight: 34,
  headerHeight: 42,
})
