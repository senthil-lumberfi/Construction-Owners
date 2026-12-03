/**
 * TEMPORARY staff-only storage diagnostic. Reports env var names (never values),
 * whether the Blob token is well formed, and whether it can write a public blob.
 */
import { del, put } from '@vercel/blob'
import { headers } from 'next/headers'

import { getPayloadClient } from '@/lib/cms'

export const dynamic = 'force-dynamic'

export async function GET() {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  const role = (user as { role?: string } | null)?.role
  if (role !== 'admin') return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const token = process.env.BLOB_READ_WRITE_TOKEN
  const out: Record<string, unknown> = {
    blobEnvNames: Object.keys(process.env).filter((k) => /BLOB/i.test(k)),
    tokenSet: Boolean(token),
    tokenFormatOk: /^vercel_blob_rw_[a-z\d]+_[a-z\d]+$/i.test(token ?? ''),
    vercelEnv: process.env.VERCEL_ENV ?? null,
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
  }
  if (token) {
    try {
      const r = await put(`diag/${Date.now()}.txt`, 'ok', { access: 'public', token })
      await del(r.url, { token })
      out.publicWrite = 'ok'
    } catch (e) {
      out.publicWrite = (e as Error).message
    }
  }
  return Response.json(out)
}
