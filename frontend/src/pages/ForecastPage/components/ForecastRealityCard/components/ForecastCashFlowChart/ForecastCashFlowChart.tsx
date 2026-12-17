import { useMemo } from 'react'
import { AgCharts } from 'ag-charts-react'
import type { AgChartOptions } from 'ag-charts-community'
import { format } from 'date-fns'
import { useSpendingByDay } from '@/api/analytics'
import { useCurrency } from '@/context/CurrencyContext'
import { useTheme } from '@/context/ThemeContext'
import { buildCashFlowSeries, type CashFlowPoint } from '@/pages/ForecastPage/forecastMath'
import { css, baseChartOptions, moneyTooltip } from '@/lib/chartOptions'
import { usePayPeriod } from '@/hooks/usePayPeriod'
import { periodRange, shiftPeriod } from '@/lib/periods'
import './ForecastCashFlowChart.scss'

const MONTHS_BACK = 3
const CHART_HEIGHT = 260

interface ForecastCashFlowChartProps {
  freeMoney: number
}

/** Cumulative spending this month against the forecast allowance and the recent average pace. */
export function ForecastCashFlowChart({ freeMoney }: Readonly<ForecastCashFlowChartProps>) {
  const { currencySymbol } = useCurrency()
  const { theme } = useTheme()
  const today = useMemo(() => new Date(), [])
  const { startDay, current } = usePayPeriod()
  const from = periodRange(shiftPeriod(current, -MONTHS_BACK), startDay).from
  const to = useMemo(() => format(today, 'yyyy-MM-dd'), [today])
  const { data: daySums, isLoading } = useSpendingByDay(from, to, { type: 'EXPENSE' })

  const series = useMemo(
    () => buildCashFlowSeries(freeMoney, today, daySums ?? [], MONTHS_BACK, startDay),
    [freeMoney, today, daySums, startDay],
  )

  const chartOptions = useMemo<AgChartOptions>(() => {
    const allowanceColour = css('--cl-colour-chart-categorical-default-01')
    const actualColour = css('--cl-colour-chart-categorical-default-06')
    const averageColour = css('--cl-colour-text-muted')
    const tip = (name: string, key: 'allowance' | 'actual' | 'average') =>
      ({ datum }: { datum: CashFlowPoint }) =>
        moneyTooltip(`${name} · ${datum.dateLabel}`, datum[key] ?? 0, currencySymbol)

    return {
      ...baseChartOptions(series, CHART_HEIGHT),
      // Room on the right so the last day label isn't clipped.
      padding: { top: 8, right: 16, bottom: 0, left: 0 },
      series: [
        {
          type: 'area',
          xKey: 'label',
          yKey: 'allowance',
          yName: 'Projected allowance',
          fill: allowanceColour,
          fillOpacity: 0.15,
          stroke: allowanceColour,
          strokeWidth: 2,
          marker: { enabled: false },
          tooltip: { renderer: tip('Projected allowance', 'allowance') },
        },
        {
          type: 'line',
          xKey: 'label',
          yKey: 'average',
          yName: '3-month average pace',
          stroke: averageColour,
          strokeWidth: 1.5,
          lineDash: [4, 4],
          marker: { enabled: false },
          tooltip: { renderer: tip('3-month average pace', 'average') },
        },
        {
          type: 'line',
          xKey: 'label',
          yKey: 'actual',
          yName: 'Spent this month',
          stroke: actualColour,
          strokeWidth: 2.5,
          marker: { enabled: false },
          tooltip: { renderer: tip('Spent this month', 'actual') },
        },
      ],
      axes: {
        x: {
          type: 'category',
          gridLine: { enabled: false },
          line: { enabled: false },
          tick: { enabled: false },
          label: { color: css('--cl-colour-text-light'), fontSize: 11, rotation: 0, avoidCollisions: true },
        },
        y: {
          type: 'number',
          nice: true,
          label: {
            color: css('--cl-colour-text-light'),
            fontSize: 11,
            formatter: ({ value }: { value: number }) => `${currencySymbol}${value}`,
          },
          gridLine: { style: [{ stroke: css('--cl-colour-border-muted'), lineDash: [4, 4] }] },
          line: { enabled: false },
        },
      },
    } as AgChartOptions
    // `theme` is listed so the chart recolours when light/dark flips; css() reads the live tokens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, currencySymbol, theme])

  return (
    <div className="forecast-cash-flow">
      <h3 className="forecast-cash-flow__title">Cumulative spending this month</h3>
      <ul className="forecast-cash-flow__legend">
        <li className="forecast-cash-flow__legend-item forecast-cash-flow__legend-item--allowance">Projected allowance</li>
        <li className="forecast-cash-flow__legend-item forecast-cash-flow__legend-item--actual">Spent this month</li>
        <li className="forecast-cash-flow__legend-item forecast-cash-flow__legend-item--average">{MONTHS_BACK}-month average pace</li>
      </ul>
      {isLoading ? (
        <div className="forecast-cash-flow__skeleton" style={{ height: CHART_HEIGHT }} />
      ) : (
        <AgCharts options={chartOptions} style={{ width: '100%' }} />
      )}
    </div>
  )
}
