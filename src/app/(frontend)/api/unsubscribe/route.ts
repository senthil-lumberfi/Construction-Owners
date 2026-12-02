/** One-click unsubscribe for the List-Unsubscribe-Post header (RFC 8058). */
import { applyUnsubscribe } from '@/lib/unsubscribe-actions'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const token = new URL(req.url).searchParams.get('token')
  const result = await applyUnsubscribe(token)
  return Response.json({ ok: result.ok }, { status: result.ok ? 200 : 400 })
}
