/** Run with `npm test` (Node's built-in test runner). */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { addressLines, socialLinks, socialUrls, validateSocialUrl } from './social.ts'

test('social links: only the ones set, in a fixed order', () => {
  const links = socialLinks({
    youtube: ' https://www.youtube.com/@co ',
    x: '',
    linkedin: 'https://www.linkedin.com/company/co',
    facebook: null,
    instagram: 'N/A',
  })
  assert.deepEqual(
    links.map((l) => [l.label, l.url]),
    [
      ['LinkedIn', 'https://www.linkedin.com/company/co'],
      ['YouTube', 'https://www.youtube.com/@co'],
    ],
  )
  assert.deepEqual(socialLinks(null), [])
  assert.deepEqual(socialUrls({ x: '  ' }), {
    linkedin: null,
    x: null,
    facebook: null,
    instagram: null,
    youtube: null,
  })
})

test('address lines drop blank lines and spaces', () => {
  assert.deepEqual(addressLines(' 1 Main St \r\n\n Austin, TX 78701\n'), [
    '1 Main St',
    'Austin, TX 78701',
  ])
  assert.deepEqual(addressLines(null), [])
})

test('social URL validation: empty or a full https link', () => {
  assert.equal(validateSocialUrl(''), true)
  assert.equal(validateSocialUrl(null), true)
  assert.equal(validateSocialUrl('https://x.com/co'), true)
  assert.notEqual(validateSocialUrl('http://x.com/co'), true)
  assert.notEqual(validateSocialUrl('x.com/co'), true)
})
