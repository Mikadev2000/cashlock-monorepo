import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card/Card'
import { Button } from '@/components/ui/Button/Button'
import { useUpdateSettings } from '@/api/settings'
import { usePayPeriod } from '@/hooks/usePayPeriod'
import { formatPeriodLabel, periodKeyFor } from '@/lib/periods'
import './PayCycleCard.scss'

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1)

function ordinal(n: number): string {
  if (n % 100 >= 11 && n % 100 <= 13) return `${n}th`
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`
}

/** Lets the user start each month on their payday instead of the 1st. */
export function PayCycleCard() {
  const { startDay } = usePayPeriod()
  const [picked, setPicked] = useState<number | null>(null)
  const selectedDay = picked ?? startDay
  const { mutate, isPending, isError, isSuccess, reset } = useUpdateSettings()

  const preview = formatPeriodLabel(periodKeyFor(new Date(), selectedDay), selectedDay)

  function choose(day: number) {
    setPicked(day)
    reset()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Month Start Day</CardTitle>
        <CardDescription>
          Start each month on your payday. Charts, budgets, the forecast and Ask AI all use it.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="pay-cycle-card__days" role="radiogroup" aria-label="Month starts on day">
          {DAYS.map(day => (
            <button
              key={day}
              type="button"
              role="radio"
              aria-checked={selectedDay === day}
              className={cn('pay-cycle-card__day', selectedDay === day && 'pay-cycle-card__day--active')}
              onClick={() => choose(day)}
            >
              {day}
            </button>
          ))}
        </div>
        <p className="pay-cycle-card__preview">
          {selectedDay === 1
            ? 'Months run from the 1st to the last day.'
            : `Months start on the ${ordinal(selectedDay)}.`}{' '}
          Current month: <strong>{preview}</strong>
        </p>
        {selectedDay > 28 && (
          <p className="pay-cycle-card__hint">
            In shorter months it starts on the last day instead.
          </p>
        )}
        {isError && <p className="pay-cycle-card__error">Couldn't save. Please try again.</p>}
        {isSuccess && <p className="pay-cycle-card__success">Month start day saved</p>}
      </CardContent>
      <CardFooter className="pay-cycle-card__footer">
        <Button
          size="sm"
          disabled={selectedDay === startDay || isPending}
          onClick={() => mutate({ monthStartDay: selectedDay }, { onSuccess: () => setPicked(null) })}
        >
          {isPending ? 'Saving...' : 'Save Start Day'}
        </Button>
      </CardFooter>
    </Card>
  )
}
