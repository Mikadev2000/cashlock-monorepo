import { useMemo } from 'react'
import { AgCharts } from 'ag-charts-react'
import type { AgChartOptions } from 'ag-charts-community'
import { format } from 'date-fns'
import { useTopGroups } from '@/api/analytics'
import { useCards } from '@/api/reference'
import { useCurrency } from '@/context/CurrencyContext'
import { useTheme } from '@/context/ThemeContext'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card/Card'
import { css, baseChartOptions, moneyTooltip } from '@/lib/chartOptions'
import { useContentHeight } from '@/hooks/useContentHeight'
import { usePayPeriod } from '@/hooks/usePayPeriod'
import { periodRange } from '@/lib/periods'
import './CardBreakdownChart.scss'

interface CardDatum {
  name: string
  total: number
  fill: string
}

const PALETTE_SIZE = 10

interface CardBreakdownChartProps {
  accountId: string
}

export function CardBreakdownChart({ accountId }: CardBreakdownChartProps) {
  const { currencySymbol } = useCurrency()
  const { theme } = useTheme()
  const { contentRef, contentHeight } = useContentHeight(280)

  const today = useMemo(() => new Date(), [])
  const { startDay, current } = usePayPeriod()
  const from = periodRange(current, startDay).from
  const to = useMemo(() => format(today, 'yyyy-MM-dd'), [today])

  const { data: allCards } = useCards()
  const linkedCards = useMemo(
    () => (allCards ?? []).filter(c => c.accountId === accountId),
    [allCards, accountId],
  )

  const { data: groups, isLoading, isError } = useTopGroups(from, to, 'card', {
    accountId,
    type: 'EXPENSE',
    limit: 10,
  })

  const chartData = useMemo<CardDatum[]>(() => (groups ?? []).map((g, i) => ({
    name: g.name ?? 'Unnamed card',
    total: g.total,
    fill: css(`--cl-colour-chart-categorical-default-${String((i % PALETTE_SIZE) + 1).padStart(2, '0')}`),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  })), [groups, theme])

  const monthTotal = useMemo(() => chartData.reduce((s, d) => s + d.total, 0), [chartData])

  const chartOptions = useMemo<AgChartOptions>(() => ({
    ...baseChartOptions(chartData, contentHeight),
    series: [
      {
        type: 'bar',
        xKey: 'name',
        yKey: 'total',
        cornerRadius: 4,
        widthRatio: 0.6,
        strokeWidth: 0,
        itemStyler: ({ datum }: { datum: CardDatum }) => ({ fill: datum.fill }),
        tooltip: {
          renderer: ({ datum }: { datum: CardDatum }) =>
            moneyTooltip(datum.name, datum.total, currencySymbol),
        },
      },
    ],
    axes: {
      x: {
        type: 'category',
        gridLine: { enabled: false },
        line: { enabled: false },
        label: {
          color: css('--cl-colour-text-light'),
          fontSize: 12,
        },
      },
      y: {
        type: 'number',
        nice: true,
        label: { enabled: false },
        title: {
          enabled: true,
          text: `Spend (${currencySymbol})`,
          color: css('--cl-colour-text-light'),
          fontSize: 11,
        },
        gridLine: {
          style: [{ stroke: css('--cl-colour-border-muted'), lineDash: [] }],
        },
        line: { enabled: false },
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any,
    legend: { enabled: false },
  }), [chartData, currencySymbol, contentHeight])

  const hasLinkedCards = linkedCards.length > 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>Spend by Card</CardTitle>
        <CardDescription>
          <div className="card-breakdown-chart__title-row">
            <span className="card-breakdown-chart__month-label">This month</span>
            <span className="card-breakdown-chart__total">
              -{currencySymbol}{monthTotal.toFixed(2)}
            </span>
          </div>
        </CardDescription>
      </CardHeader>
      <CardContent ref={contentRef} style={{ flex: 1 }}>
        {isLoading ? (
          <div className="card-breakdown-chart__skeleton" />
        ) : isError ? (
          <div className="card-breakdown-chart__empty">Couldn't load card spend. Try again shortly.</div>
        ) : !hasLinkedCards ? (
          <div className="card-breakdown-chart__empty">No cards linked to this account yet.</div>
        ) : chartData.length === 0 ? (
          <div className="card-breakdown-chart__empty">No spend on these cards yet this month.</div>
        ) : (
          <AgCharts options={chartOptions} style={{ width: '100%' }} />
        )}
      </CardContent>
    </Card>
  )
}
