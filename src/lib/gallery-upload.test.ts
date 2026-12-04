/** Run with `npm test` (Node's built-in test runner). */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  MAX_PHOTO_BYTES,
  defaultAlt,
  photoKey,
  photoWarning,
  rejectReason,
  storedPhotoKeys,
  uploadErrorMessage,
} from './gallery-upload.ts'

test('only JPG, PNG and WebP up to 20 MB', () => {
  assert.equal(rejectReason({ name: 'a.jpg', type: 'image/jpeg', size: 1000 }), null)
  assert.equal(rejectReason({ name: 'a.webp', type: '', size: 1000 }), null)
  assert.match(
    rejectReason({ name: 'a.gif', type: 'image/gif', size: 1000 }) ?? '',
    /JPG, PNG or WebP/,
  )
  assert.match(rejectReason({ name: 'a.pdf', type: 'application/pdf', size: 1000 }) ?? '', /JPG/)
  assert.match(
    rejectReason({ name: 'a.jpg', type: 'image/jpeg', size: MAX_PHOTO_BYTES + 1 }) ?? '',
    /Too large \(20\.0 MB\)/,
  )
  assert.equal(rejectReason({ name: 'a.jpg', type: 'image/jpeg', size: MAX_PHOTO_BYTES }), null)
})

test('duplicates match by name and size, whatever the upload did to the name', () => {
  const picked = photoKey('Booth Photo 01.JPG', 5000)
  assert.ok(storedPhotoKeys('booth-photo-01.jpg', 5000).includes(picked))
  assert.ok(storedPhotoKeys('booth-photo-01-1.jpg', 5000).includes(picked))
  assert.ok(!storedPhotoKeys('booth-photo-01.jpg', 5001).includes(picked))
  assert.ok(!storedPhotoKeys('booth-photo-02.jpg', 5000).includes(picked))
})

test('default alt text numbers the photo', () => {
  assert.equal(defaultAlt('World of Concrete 2027', 4), 'World of Concrete 2027 photo 4')
  assert.equal(defaultAlt('  ', 1), 'Event photo 1')
})

test('warns about shape and size, never blocks', () => {
  assert.equal(photoWarning(1800, 1200), null)
  assert.equal(photoWarning(3000, 2000), null)
  assert.equal(photoWarning(1830, 1200), null) // within 5% of 3:2
  assert.equal(photoWarning(1200, 800), '1200×800, smaller than 1800×1200')
  assert.equal(photoWarning(2000, 2000), '2000×2000, not 3:2')
  assert.equal(photoWarning(800, 800), '800×800, not 3:2 and smaller than 1800×1200')
  assert.equal(photoWarning(null, 100), null)
})

test('upload errors read as next steps', () => {
  assert.match(uploadErrorMessage(new TypeError('Failed to fetch')), /Couldn’t reach the server/)
  assert.match(
    uploadErrorMessage(new Error('Failed to initialize Vercel Blob client upload')),
    /still logged in/,
  )
  assert.match(uploadErrorMessage(new Error('Vercel Blob: Access denied')), /couldn’t be stored/)
  assert.equal(
    uploadErrorMessage(new Error('Too large for the server to accept.')),
    'Too large for the server to accept.',
  )
  assert.equal(uploadErrorMessage('x'), 'Upload failed. Use Retry.')
})
