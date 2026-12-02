/** Insights CSV export (spec §7g). Admins and editors only. */
import { headers } from 'next/headers'

import { getPayloadClient } from '@/lib/cms'
import { todayISO } from '@/lib/dates'
import { getInsights, insightsCsv, parseInsightsFilters } from '@/lib/insights'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  const role = (user as { role?: string } | null)?.role
  if (role !== 'admin' && role !== 'editor') {
    return new Response('Sign in to the admin to export insights.', { status: 401 })
  }
  const filters = parseInsightsFilters(Object.fromEntries(new URL(req.url).searchParams))
  const csv = insightsCsv(await getInsights(payload, filters))
  return new Response('﻿' + csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="insights-${todayISO()}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
