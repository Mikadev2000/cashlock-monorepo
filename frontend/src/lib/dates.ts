import { format } from 'date-fns'

/** Today as "YYYY-MM-DD" in the user's timezone (toISOString() would give the UTC date). */
export const todayLocalISO = () => format(new Date(), 'yyyy-MM-dd')
