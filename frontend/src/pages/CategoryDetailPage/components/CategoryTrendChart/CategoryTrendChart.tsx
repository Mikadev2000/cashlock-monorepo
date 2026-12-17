import { useMemo } from 'react'
import { AgCharts } from 'ag-charts-react'
import type { AgChartOptions } from 'ag-charts-community'
import { format, parseISO } from 'date-fns'
import { useTransactions } from '@/api/transactions'
import { useCurrency } from '@/context/CurrencyContext'
import { useTheme } from '@/context/ThemeContext'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card/Card'
import { css, baseChartOptions, barChartTheme, barAxes, moneyTooltip } from '@/lib/chartOptions'
import { useContentHeight } from '@/hooks/useContentHeight'
import { usePayPeriod } from '@/hooks/usePayPeriod'
import { formatPeriodLabel, periodEnd, periodKeyFor, yearStart as periodYearStart } from '@/lib/periods'
import './CategoryTrendChart.scss'

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const FETCH_SIZE = 5000

interface MonthDatum {
  label: string
  periodLabel: string
  total: number
}

interface CategoryTrendChartProps {
  categoryName: string
}

export function CategoryTrendChart({ categoryName }: CategoryTrendChartProps) {
  const { currencySymbol } = useCurrency()
  const { theme } = useTheme()
  const { contentRef, contentHeight } = useContentHeight()

  // The current year's twelve periods, keyed by the month each starts in.
  const { startDay, current } = usePayPeriod()
  const year = current.year
  const yearStart = format(periodYearStart(year, startDay), 'yyyy-MM-dd')
  const yearEnd = format(periodEnd({ year, month: 12 }, startDay), 'yyyy-MM-dd')

  const { data: transactions, isLoading } = useTransactions({ from: yearStart, to: yearEnd, size: FETCH_SIZE })

  const chartData = useMemo<MonthDatum[]>(() => {
    const totals = Array(12).fill(0) as number[]
    transactions?.forEach(tx => {
      if (tx.type !== 'EXPENSE' || tx.categoryName !== categoryName) return
      const key = periodKeyFor(parseISO(tx.date), startDay)
      if (key.year === year) totals[key.month - 1] += tx.amount
    })
    return MONTH_NAMES.map((label, i) => ({
      label,
      periodLabel: formatPeriodLabel({ year, month: i + 1 }, startDay),
      total: totals[i],
    }))
  }, [transactions, categoryName, startDay, year])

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
        fill: css('--cl-colour-chart-categorical-default-01'),
        strokeWidth: 0,
        tooltip: {
          renderer: ({ datum }: { datum: MonthDatum }) =>
            moneyTooltip(datum.periodLabel, datum.total, currencySymbol),
        },
      },
    ],
    axes: barAxes(`Spending (${currencySymbol})`),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [chartData, currencySymbol, theme, contentHeight])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Spending Trend</CardTitle>
        <CardDescription>
          <div className="category-trend-chart__title-row">
            <span className="category-trend-chart__year-label">{year}</span>
            <span className="category-trend-chart__total">
              -{currencySymbol}{yearTotal.toFixed(2)}
            </span>
          </div>
        </CardDescription>
      </CardHeader>
      <CardContent ref={contentRef} style={{ flex: 1 }}>
        {isLoading ? (
          <div className="category-trend-chart__skeleton" />
        ) : (
          <AgCharts options={chartOptions} style={{ width: '100%' }} />
        )}
      </CardContent>
    </Card>
  )
}
