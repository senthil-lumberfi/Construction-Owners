/**
 * Calendar bar layout (live site `renderSched`). Pure and client-safe.
 * Bars sit at day-of-year / 365; an event goes in the first lane whose last bar
 * ended at least 2 days before it starts, otherwise in a new lane.
 */
import { dayOfYear } from './dates'
import type { Event } from './types'

export const LANE_HEIGHT = 18
const TOP_PAD = 6
const MIN_WIDTH_PCT = 0.8

export interface CalendarBarLayout {
  event: Event
  leftPct: number
  widthPct: number
  top: number
}

export function layoutRow(events: Event[]): { bars: CalendarBarLayout[]; height: number } {
  const lanes: number[] = []
  const bars = events.map((event) => {
    const a = dayOfYear(event.startDate)
    const b = dayOfYear(event.endDate) + 1
    let lane = lanes.findIndex((end) => end <= a - 2)
    if (lane < 0) {
      lane = lanes.length
      lanes.push(0)
    }
    lanes[lane] = b
    return {
      event,
      leftPct: (a / 365) * 100,
      widthPct: Math.max(((b - a) / 365) * 100, MIN_WIDTH_PCT),
      top: TOP_PAD + lane * LANE_HEIGHT,
    }
  })
  return { bars, height: Math.max(1, lanes.length) * LANE_HEIGHT + 10 }
}
