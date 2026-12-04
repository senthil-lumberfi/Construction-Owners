/** Run with `npm test` (Node's built-in test runner). */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  autoThumbnails,
  embedSrc,
  parseTime,
  parseVideoUrl,
  VIDEO_URL_ERROR,
  validateVideoUrl,
} from './video.ts'

const ID = 'dQw4w9WgXcQ'
const yt = (startSeconds = 0) => ({ provider: 'youtube', id: ID, startSeconds })

test('YouTube: every link format', () => {
  const cases: [string, number][] = [
    [`https://www.youtube.com/watch?v=${ID}`, 0],
    [`https://www.youtube.com/watch?v=${ID}&t=30s`, 30],
    [`https://www.youtube.com/watch?v=${ID}&list=PL123&index=2`, 0],
    [`https://www.youtube.com/watch?feature=share&v=${ID}&t=1m5s`, 65],
    [`youtube.com/watch?v=${ID}`, 0],
    [`www.youtube.com/watch?v=${ID}`, 0],
    [`http://youtube.com/watch?v=${ID}`, 0],
    [`https://m.youtube.com/watch?v=${ID}&t=42`, 42],
    [`https://youtu.be/${ID}`, 0],
    [`https://youtu.be/${ID}?t=42`, 42],
    [`youtu.be/${ID}?si=abc&t=1h0m2s`, 3602],
    [`https://www.youtube.com/embed/${ID}`, 0],
    [`https://www.youtube.com/embed/${ID}?start=90`, 90],
    [`https://www.youtube-nocookie.com/embed/${ID}`, 0],
    [`https://www.youtube.com/live/${ID}?feature=share`, 0],
    [`https://www.youtube.com/v/${ID}`, 0],
    [`  https://www.youtube.com/watch?v=${ID}  `, 0],
  ]
  for (const [url, start] of cases) assert.deepEqual(parseVideoUrl(url), yt(start), url)
})

test('YouTube Shorts are marked vertical', () => {
  assert.deepEqual(parseVideoUrl('https://www.youtube.com/shorts/aqz-KE-bpKQ'), {
    provider: 'youtube',
    id: 'aqz-KE-bpKQ',
    startSeconds: 0,
    vertical: true,
  })
  assert.equal(parseVideoUrl('youtube.com/shorts/aqz-KE-bpKQ?feature=share')?.vertical, true)
})

test('Vimeo and uploaded files still work', () => {
  assert.deepEqual(parseVideoUrl('https://vimeo.com/76979871'), {
    provider: 'vimeo',
    id: '76979871',
    startSeconds: 0,
  })
  assert.deepEqual(parseVideoUrl('https://player.vimeo.com/video/76979871#t=30s'), {
    provider: 'vimeo',
    id: '76979871',
    startSeconds: 30,
  })
  assert.equal(parseVideoUrl('https://vimeo.com/channels/staffpicks/76979871')?.id, '76979871')
  assert.deepEqual(parseVideoUrl('https://cdn.example.com/clips/floor.mp4'), {
    provider: 'file',
    id: 'https://cdn.example.com/clips/floor.mp4',
    startSeconds: 0,
  })
  assert.deepEqual(parseVideoUrl('/api/media/file/interview.webm'), {
    provider: 'file',
    id: '/api/media/file/interview.webm',
    startSeconds: 0,
  })
})

test('invalid links are rejected', () => {
  for (const url of [
    '',
    '   ',
    null,
    undefined,
    'not a link',
    'https://example.com/video',
    'https://www.youtube.com/',
    'https://www.youtube.com/watch?v=short',
    'https://www.youtube.com/watch?list=PL123',
    'https://www.youtube.com/@channel',
    'https://youtu.be/',
    'https://www.youtube.com/shorts/',
    'https://vimeo.com/about',
    'ftp://example.com/a.mp4',
    'javascript:alert(1)',
    'https://notyoutube.com/watch?v=dQw4w9WgXcQ',
  ])
    assert.equal(parseVideoUrl(url), null, String(url))
})

test('validation: empty is fine, unrecognised links get the message', () => {
  assert.equal(validateVideoUrl(''), true)
  assert.equal(validateVideoUrl(null), true)
  assert.equal(validateVideoUrl(`https://youtu.be/${ID}`), true)
  assert.equal(validateVideoUrl('https://example.com/watch'), VIDEO_URL_ERROR)
})

test('player and thumbnail addresses', () => {
  assert.equal(
    embedSrc(yt(42) as never),
    `https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&rel=0&start=42`,
  )
  assert.equal(
    embedSrc(yt() as never),
    `https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&rel=0`,
  )
  assert.deepEqual(autoThumbnails(yt() as never), [
    `https://i.ytimg.com/vi/${ID}/maxresdefault.jpg`,
    `https://i.ytimg.com/vi/${ID}/hqdefault.jpg`,
  ])
  assert.deepEqual(autoThumbnails({ provider: 'vimeo', id: '1', startSeconds: 0 }), [])
  assert.equal(parseTime('1h2m3s'), 3723)
  assert.equal(parseTime('abc'), 0)
})
