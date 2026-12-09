/**
 * Calendar bar layout (design `renderCalendar`). Pure and client-safe.
 * Bars sit at day-of-year / 365. An event goes in the first lane whose last bar
 * ended at least two days before it starts, otherwise in a new lane.
 */
import { dayOfYear } from './dates'
import type { DatedEvent } from './types'

export interface CalendarBarLayout {
  event: DatedEvent
  leftPct: number
  widthPct: number
  top: number
}

export function layoutRow(events: DatedEvent[]): { bars: CalendarBarLayout[]; height: number } {
  const lanes: number[] = []
  const bars = events.map((event) => {
    const a = dayOfYear(event.startDate)
    const b = dayOfYear(event.endDate)
    let lane = lanes.findIndex((end) => end < a - 1)
    if (lane < 0) {
      lane = lanes.length
      lanes.push(b)
    } else lanes[lane] = b
    return {
      event,
      leftPct: Number(((a / 365) * 100).toFixed(2)),
      widthPct: Number((((b - a + 1) / 365) * 100).toFixed(2)),
      top: 10 + lane * 20,
    }
  })
  return { bars, height: 20 + lanes.length * 20 }
}
