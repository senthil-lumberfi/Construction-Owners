/** Live "Who's going" summary for one event (total + per role; never names). */
import { getEventGoingSummary } from '@/lib/attendance'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, ctx: RouteContext<'/api/going/[eventId]'>) {
  const { eventId } = await ctx.params
  return Response.json(await getEventGoingSummary(eventId), {
    headers: { 'Cache-Control': 'no-store' },
  })
}
