/** Run with `npm test`. */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { DEFAULT_GUIDE_LABEL, eventGuide, validateGuideUrl } from './event-guide.ts'

const FILE = '/api/media/file/expo-guide.pdf'
const LINK = 'https://example.com/guide.pdf'

test('no file and no link: no guide (the button is hidden)', () => {
  assert.equal(eventGuide(null), null)
  assert.equal(eventGuide({}), null)
  assert.equal(eventGuide({ fileUrl: ' ', url: '', buttonLabel: 'Get it' }), null)
  // An invalid link counts as none.
  assert.equal(eventGuide({ url: 'not a link' }), null)
})

test('the file wins over the link; either alone works', () => {
  assert.deepEqual(eventGuide({ fileUrl: FILE, url: LINK }), {
    url: FILE,
    label: DEFAULT_GUIDE_LABEL,
  })
  assert.equal(eventGuide({ url: ` ${LINK} ` })?.url, LINK)
  assert.equal(eventGuide({ fileUrl: FILE })?.url, FILE)
})

test('button label: the editor’s, else “View event guide”', () => {
  assert.equal(
    eventGuide({ url: LINK, buttonLabel: ' Download the show guide ' })?.label,
    'Download the show guide',
  )
  assert.equal(eventGuide({ url: LINK, buttonLabel: '  ' })?.label, 'View event guide')
})

test('link validator: empty or a full web address', () => {
  assert.equal(validateGuideUrl(''), true)
  assert.equal(validateGuideUrl(null), true)
  assert.equal(validateGuideUrl(LINK), true)
  assert.equal(typeof validateGuideUrl('example.com/guide'), 'string')
  assert.equal(typeof validateGuideUrl('/guides/x'), 'string')
})
