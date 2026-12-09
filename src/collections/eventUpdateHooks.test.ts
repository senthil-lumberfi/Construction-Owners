/** Run with `npm test`. */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { describeChanges } from './eventUpdateHooks.ts'

const base = {
  id: 1,
  name: 'Test Expo',
  slug: 'test-expo',
  startDate: '2027-05-03T00:00:00.000Z',
  endDate: '2027-05-05T00:00:00.000Z',
  datesConfirmed: true,
  venue: 'Hall B',
  city: 7,
  status: 'scheduled' as const,
}

test('content-only edits describe no change', () => {
  assert.equal(describeChanges(base, { ...base, name: 'Renamed' }), null)
})

test('changes are described without words, for each email to write in its language', () => {
  const after = { ...base, startDate: '2027-05-10', endDate: '2027-05-12', city: { id: 8 } }
  const u = describeChanges(base, after)!
  assert.equal(u.kind, 'dates')
  assert.deepEqual(u.changes, [
    {
      key: 'dates',
      from: { startDate: '2027-05-03', endDate: '2027-05-05' },
      to: { startDate: '2027-05-10', endDate: '2027-05-12' },
    },
    { key: 'location', from: { venue: 'Hall B', cityId: 7 }, to: { venue: 'Hall B', cityId: 8 } },
  ])
})

test('change keys are the same as before locales (sent emails stay deduplicated)', () => {
  // Values from the earlier English-title implementation.
  const moved = { ...base, startDate: '2027-05-10', endDate: '2027-05-12' }
  assert.equal(describeChanges(base, moved)?.changeKey, '93238c5f9e6e6ffe')
  const cancelled = { ...base, status: 'cancelled' as const }
  assert.equal(describeChanges(base, cancelled)?.kind, 'cancelled')
  assert.equal(describeChanges(base, cancelled)?.changeKey, '1e3ae0513b8c7fe9')
})
