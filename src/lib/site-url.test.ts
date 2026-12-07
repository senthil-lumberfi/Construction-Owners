/** Run with `npm test`. */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { deploymentUrl, siteUrl, trustedOrigins } from './site-url.ts'

const KEYS = [
  'VERCEL_ENV',
  'VERCEL_BRANCH_URL',
  'VERCEL_URL',
  'NEXT_PUBLIC_SITE_URL',
  'PREVIEW_SITE_URL',
] as const

function withEnv(env: Partial<Record<(typeof KEYS)[number], string>>, fn: () => void) {
  const saved = KEYS.map((k) => [k, process.env[k]] as const)
  for (const k of KEYS) delete process.env[k]
  Object.assign(process.env, env)
  try {
    fn()
  } finally {
    for (const [k, v] of saved) {
      if (v === undefined) delete process.env[k]
      else process.env[k] = v
    }
  }
}

const PROD = 'https://construction-events.vercel.app'
const BRANCH = 'construction-events-git-localization-team.vercel.app'
const DEPLOY = 'construction-events-abc123-team.vercel.app'

test('production trusts and uses only its own domain', () => {
  withEnv(
    {
      VERCEL_ENV: 'production',
      NEXT_PUBLIC_SITE_URL: `${PROD}/`,
      PREVIEW_SITE_URL: 'https://preview.example.com',
      VERCEL_BRANCH_URL: BRANCH,
      VERCEL_URL: DEPLOY,
    },
    () => {
      assert.deepEqual(trustedOrigins(), [PROD])
      assert.equal(deploymentUrl(), PROD)
      assert.equal(siteUrl(), PROD)
    },
  )
})

test('a preview trusts its branch and deployment URLs and uses the branch URL', () => {
  withEnv(
    {
      VERCEL_ENV: 'preview',
      NEXT_PUBLIC_SITE_URL: PROD,
      VERCEL_BRANCH_URL: BRANCH,
      VERCEL_URL: DEPLOY,
    },
    () => {
      assert.deepEqual(trustedOrigins(), [PROD, `https://${BRANCH}`, `https://${DEPLOY}`])
      assert.equal(deploymentUrl(), `https://${BRANCH}`)
      assert.equal(siteUrl(), `https://${BRANCH}`)
    },
  )
})

test('a preview without a branch URL uses its deployment URL', () => {
  withEnv({ VERCEL_ENV: 'preview', NEXT_PUBLIC_SITE_URL: PROD, VERCEL_URL: DEPLOY }, () => {
    assert.deepEqual(trustedOrigins(), [PROD, `https://${DEPLOY}`])
    assert.equal(deploymentUrl(), `https://${DEPLOY}`)
  })
})

test('locally, the site URL from the env, else localhost; no wildcards anywhere', () => {
  withEnv({ NEXT_PUBLIC_SITE_URL: 'http://localhost:3000' }, () => {
    assert.deepEqual(trustedOrigins(), ['http://localhost:3000'])
  })
  withEnv({}, () => {
    assert.deepEqual(trustedOrigins(), [])
    assert.equal(deploymentUrl(), null)
    assert.equal(siteUrl(), 'http://localhost:3000')
  })
})

test('a preview with PREVIEW_SITE_URL uses it and trusts it, with or without https://', () => {
  const env = { VERCEL_ENV: 'preview', NEXT_PUBLIC_SITE_URL: PROD, VERCEL_BRANCH_URL: BRANCH }
  withEnv({ ...env, PREVIEW_SITE_URL: 'https://preview.example.com/' }, () => {
    assert.equal(deploymentUrl(), 'https://preview.example.com')
    assert.equal(siteUrl(), 'https://preview.example.com')
    assert.deepEqual(trustedOrigins(), [PROD, 'https://preview.example.com', `https://${BRANCH}`])
  })
  withEnv({ ...env, PREVIEW_SITE_URL: BRANCH }, () => {
    assert.equal(deploymentUrl(), `https://${BRANCH}`)
    assert.deepEqual(trustedOrigins(), [PROD, `https://${BRANCH}`])
  })
  withEnv({ ...env, PREVIEW_SITE_URL: ' ' }, () => {
    assert.equal(deploymentUrl(), `https://${BRANCH}`)
  })
})
