/** Shared AG Charts building blocks. Call these inside a theme-dependent useMemo. */

/** Resolves a CSS design token (following one level of var() indirection). */
export const css = (token: string): string => {
  const style = getComputedStyle(document.documentElement)
  let value = style.getPropertyValue(token).trim()
  const match = /^var\((--[\w-]+)\)$/.exec(value)
  if (match) value = style.getPropertyValue(match[1]).trim()
  return value
}

export function baseChartOptions<T>(data: T[], height: number) {
  return {
    data,
    height,
    padding: { top: 8, right: 0, bottom: 0, left: 0 },
    background: { visible: false },
    tooltip: { mode: 'single' as const },
    legend: { enabled: false },
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function barChartTheme(): any {
  const color = css('--cl-colour-text-light')
  return {
    overrides: {
      bar: {
        axes: {
          category: { label: { color, fontSize: 12 } },
          number: { label: { color }, title: { color } },
        },
      },
    },
  }
}

export function valueAxis(title: string) {
  return {
    type: 'number',
    nice: true,
    label: { enabled: false },
    title: { enabled: true, text: title, color: css('--cl-colour-text-light'), fontSize: 11 },
    gridLine: { style: [{ stroke: css('--cl-colour-border-muted'), lineDash: [] }] },
    line: { enabled: false },
  }
}

/** Category x axis plus value y axis, as used by the bar charts. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function barAxes(yTitle: string): any {
  return {
    x: {
      type: 'category',
      gridLine: { enabled: false },
      line: { enabled: false },
      tick: { enabled: false },
    },
    y: valueAxis(yTitle),
  }
}

export function moneyTooltip(heading: string, amount: number, symbol: string) {
  return { heading, data: [{ label: '', value: `${symbol}${amount.toFixed(2)}` }] }
}
