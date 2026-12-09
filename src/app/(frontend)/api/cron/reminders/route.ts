/**
 * Daily reminders (spec §7d), run by Vercel Cron at 14:00 UTC. Published, scheduled
 * events with confirmed dates that start in exactly 14 or 2 days (US Eastern date)
 * email their attendees and subscribers. The email log prevents repeats, so a rerun
 * on the same day is safe.
 */
import { getPayloadClient } from '@/lib/cms'
import { addDays, todayISO } from '@/lib/dates'
import { sendReminder } from '@/lib/email'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const today = todayISO()
  const payload = await getPayloadClient()
  const results: {
    slug: string
    days: number
    sent: number
    duplicate: number
    skipped: number
    failed: number
  }[] = []

  for (const days of [14, 2] as const) {
    const day = addDays(today, days)
    const { docs } = await payload.find({
      collection: 'events',
      draft: false,
      pagination: false,
      depth: 1,
      where: {
        and: [
          { _status: { equals: 'published' } },
          { status: { equals: 'scheduled' } },
          { datesConfirmed: { equals: true } },
          { startDate: { greater_than_equal: `${day}T00:00:00.000Z` } },
          { startDate: { less_than: `${addDays(day, 1)}T00:00:00.000Z` } },
        ],
      },
    })
    for (const doc of docs) {
      results.push({ slug: doc.slug ?? '', days, ...(await sendReminder(doc, days)) })
    }
  }
  return Response.json({ today, results })
}
