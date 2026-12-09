import { useMemo } from 'react'
import { AgCharts } from 'ag-charts-react'
import type { AgChartOptions } from 'ag-charts-community'
import { useInsights } from '@/api/analytics'
import { useCurrency } from '@/context/CurrencyContext'
import { useTheme } from '@/context/ThemeContext'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card/Card'
import { TopCategoriesTable } from '@/pages/AnalyticsPage/components/TopCategoriesTable/TopCategoriesTable'
import { css, baseChartOptions, barChartTheme, barAxes, moneyTooltip } from '@/lib/chartOptions'
import './InsightsPanel.scss'

interface YearDatum {
  year: string
  total: number
}

function fmt(symbol: string, amount: number): string {
  if (amount >= 1000) return `${symbol}${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}k`
  return `${symbol}${amount.toFixed(2)}`
}

interface InsightsPanelProps {
  accountId?: string | null
}

export function InsightsPanel({ accountId }: InsightsPanelProps) {
  const { currencySymbol } = useCurrency()
  const { theme } = useTheme()
  const { data, isLoading } = useInsights({ accountId })

  const chartData = useMemo<YearDatum[]>(
    () => data?.yearlyTrend.map(y => ({ year: String(y.year), total: y.total })) ?? [],
    [data],
  )

  const chartOptions = useMemo<AgChartOptions>(() => ({
    ...baseChartOptions(chartData, 260),
    theme: barChartTheme(),
    series: [
      {
        type: 'bar',
        xKey: 'year',
        yKey: 'total',
        cornerRadius: 4,
        widthRatio: 0.46,
        strokeWidth: 0,
        fill: css('--cl-colour-chart-categorical-default-01'),
        tooltip: {
          renderer: ({ datum }: { datum: YearDatum }) =>
            moneyTooltip(datum.year, datum.total, currencySymbol),
        },
      },
    ],
    axes: barAxes(`Spending (${currencySymbol})`),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [chartData, currencySymbol, theme])

  if (isLoading || !data) {
    return (
      <div className="insights-panel">
        <div className="insights-panel__full-width insights-panel__skeleton" />
      </div>
    )
  }

  const cards = [
    { label: 'Total Income', value: fmt(currencySymbol, data.totalIncome), valueClass: 'insights-stat-card__value--credit' },
    { label: 'Total Expense', value: fmt(currencySymbol, data.totalExpense), valueClass: 'insights-stat-card__value--debit' },
    {
      label: 'Net',
      value: `${data.net >= 0 ? '+' : '−'}${fmt(currencySymbol, Math.abs(data.net))}`,
      valueClass: data.net >= 0 ? 'insights-stat-card__value--credit' : 'insights-stat-card__value--debit',
    },
  ]

  return (
    <div className="insights-panel">
      <div className="insights-panel__full-width insights-stats-row">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardContent className="insights-stat-card">
              <span className="insights-stat-card__label">{card.label}</span>
              <span className={`insights-stat-card__value ${card.valueClass}`}>{card.value}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="insights-panel__full-width">
        <Card>
          <CardHeader>
            <CardTitle>Yearly Spending</CardTitle>
            <CardDescription>All time, by year</CardDescription>
          </CardHeader>
          <CardContent>
            {chartData.length === 0 ? (
              <div className="insights-panel__empty">No spending recorded</div>
            ) : (
              <AgCharts options={chartOptions} style={{ width: '100%' }} />
            )}
          </CardContent>
        </Card>
      </div>

      <TopCategoriesTable
        title="Top 5 Categories"
        groupByField="categoryName"
        columnLabel="Category"
        barColor="--cl-colour-chart-categorical-default-01"
        accountId={accountId}
        allTime
      />
      <TopCategoriesTable
        title="Top 5 Brands"
        groupByField="brandName"
        columnLabel="Brand"
        barColor="--cl-colour-base-red-10"
        accountId={accountId}
        allTime
      />
    </div>
  )
}
