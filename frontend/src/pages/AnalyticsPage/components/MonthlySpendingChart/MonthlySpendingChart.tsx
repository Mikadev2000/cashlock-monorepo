import { useMemo } from 'react'
import { AgCharts } from 'ag-charts-react'
import type { AgChartOptions } from 'ag-charts-community'
import { format, parseISO } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useSpendingByDay } from '@/api/analytics'
import { useCurrency } from '@/context/CurrencyContext'
import { useTheme } from '@/context/ThemeContext'
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent } from '@/components/ui/Card/Card'
import { Button } from '@/components/ui/Button/Button'
import { css, baseChartOptions, barChartTheme, barAxes, moneyTooltip } from '@/lib/chartOptions'
import { useContentHeight } from '@/hooks/useContentHeight'
import { usePayPeriod } from '@/hooks/usePayPeriod'
import { formatPeriodLabel, periodEnd, periodKeyFor, yearStart as periodYearStart } from '@/lib/periods'
import './MonthlySpendingChart.scss'

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

interface MonthDatum {
  month: number // 1-indexed
  label: string
  /** Full period label for the tooltip, e.g. "15 Nov – 14 Dec 2026". */
  periodLabel: string
  total: number
}

interface MonthlySpendingChartProps {
  accountId?: string | null
  year: number
  selectedMonth: number // 1-indexed
  onSelectPeriod: (period: { year: number; month: number }) => void
}

export function MonthlySpendingChart({ accountId, year, selectedMonth, onSelectPeriod }: MonthlySpendingChartProps) {
  const { currencySymbol } = useCurrency()
  const { theme } = useTheme()
  const { contentRef, contentHeight } = useContentHeight()

  const { startDay, current } = usePayPeriod()
  const canGoForward = year < current.year

  // Bars are the year's twelve periods, Jan through Dec, keyed by the month each starts in.
  const yearStart = format(periodYearStart(year, startDay), 'yyyy-MM-dd')
  const yearEnd = format(periodEnd({ year, month: 12 }, startDay), 'yyyy-MM-dd')

  const { data: daySums, isLoading } = useSpendingByDay(yearStart, yearEnd, { accountId })

  const chartData = useMemo<MonthDatum[]>(() => {
    const totals = Array(12).fill(0) as number[]
    daySums?.forEach(d => {
      const key = periodKeyFor(parseISO(d.date), startDay)
      if (key.year === year) totals[key.month - 1] += d.total
    })
    return MONTH_NAMES.map((label, i) => ({
      month: i + 1,
      label,
      periodLabel: formatPeriodLabel({ year, month: i + 1 }, startDay),
      total: totals[i],
    }))
  }, [daySums, startDay, year])

  const yearTotal = useMemo(
    () => chartData.reduce((s, d) => s + d.total, 0),
    [chartData],
  )

  const chartOptions = useMemo<AgChartOptions>(() => ({
    ...baseChartOptions(chartData, contentHeight),
    theme: barChartTheme(),
    series: [
      {
        type: 'bar',
        xKey: 'label',
        yKey: 'total',
        cornerRadius: 4,
        widthRatio: 0.46,
        strokeWidth: 0,
        cursor: 'pointer',
        itemStyler: ({ datum }: { datum: MonthDatum }) => ({
          fill: datum.month === selectedMonth
            ? css('--cl-colour-chart-categorical-default-01')
            : css('--cl-colour-surface-secondary'),
        }),
        tooltip: {
          renderer: ({ datum }: { datum: MonthDatum }) =>
            moneyTooltip(datum.periodLabel, datum.total, currencySymbol),
        },
        listeners: {
          seriesNodeClick: ({ datum }: { datum: MonthDatum }) => {
            onSelectPeriod({ year, month: datum.month })
          },
        },
      },
    ],
    axes: barAxes(`Spending (${currencySymbol})`),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [chartData, currencySymbol, theme, contentHeight, selectedMonth, year, onSelectPeriod])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Monthly Spending</CardTitle>
        <CardDescription>
          <div className="monthly-spending-chart__title-row">
            <span className="monthly-spending-chart__year-label">{year}</span>
            <span className="monthly-spending-chart__total">
              -{currencySymbol}{yearTotal.toFixed(2)}
            </span>
          </div>
        </CardDescription>
        <CardAction>
          <div className="monthly-spending-chart__nav">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onSelectPeriod({ year: year - 1, month: selectedMonth })}
              aria-label="Previous year"
            >
              <ChevronLeft size={16} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onSelectPeriod({ year: year + 1, month: selectedMonth })}
              disabled={!canGoForward}
              aria-label="Next year"
            >
              <ChevronRight size={16} />
            </Button>
          </div>
        </CardAction>
      </CardHeader>
      <CardContent ref={contentRef} style={{ flex: 1 }}>
        {isLoading ? (
          <div className="monthly-spending-chart__skeleton" />
        ) : (
          <AgCharts options={chartOptions} style={{ width: '100%' }} />
        )}
      </CardContent>
    </Card>
  )
}
