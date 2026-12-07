/** Run with `npm test`. */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { localizePath, publicPath, splitSitePath } from './locale-paths.ts'

test('localizePath: US paths on the Canada site', () => {
  assert.equal(localizePath('/', 'ca'), '/ca')
  assert.equal(localizePath('/events?q=roof', 'ca'), '/ca/events?q=roof')
  assert.equal(localizePath('/states/ontario', 'ca'), '/ca/provinces/ontario')
  assert.equal(localizePath('/months/may', 'ca'), '/ca/months/may')
  assert.equal(localizePath('/ca/events', 'ca'), '/ca/events')
  assert.equal(localizePath('/api/visitor', 'ca'), '/api/visitor')
  assert.equal(localizePath('https://example.com/x', 'ca'), 'https://example.com/x')
  assert.equal(localizePath('/states/texas', 'us'), '/states/texas')
})

test('splitSitePath: the site and the US path of a public path', () => {
  assert.deepEqual(splitSitePath('/ca/provinces/ontario'), {
    locale: 'ca',
    path: '/states/ontario',
  })
  assert.deepEqual(splitSitePath('/ca'), { locale: 'ca', path: '/' })
  assert.deepEqual(splitSitePath('/ca/events?q=a#b'), { locale: 'ca', path: '/events?q=a#b' })
  assert.deepEqual(splitSitePath('/states/texas/'), { locale: 'us', path: '/states/texas' })
  assert.deepEqual(splitSitePath('/'), { locale: 'us', path: '/' })
  // "/cart" is not under /ca.
  assert.deepEqual(splitSitePath('/cart'), { locale: 'us', path: '/cart' })
})

test('localizePath and splitSitePath are inverses', () => {
  for (const p of ['/', '/events', '/states/ontario', '/cities/toronto', '/my-events']) {
    assert.deepEqual(splitSitePath(localizePath(p, 'ca')), { locale: 'ca', path: p })
  }
})

test('publicPath: route paths back to the address bar path', () => {
  assert.equal(publicPath('/us'), '/')
  assert.equal(publicPath('/us/events/world-of-concrete'), '/events/world-of-concrete')
  assert.equal(publicPath('/ca/states/ontario'), '/ca/provinces/ontario')
  assert.equal(publicPath('/ca/provinces/ontario'), '/ca/provinces/ontario')
  assert.equal(publicPath('/events'), '/events')
  assert.equal(publicPath('/ca'), '/ca')
  assert.equal(publicPath('/user'), '/user')
})
