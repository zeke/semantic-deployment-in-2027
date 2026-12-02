import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bump } from './index.js'

test('feat is a minor bump', () => {
  assert.equal(bump('feat: add a thing'), 'minor')
})

test('fix is a patch bump', () => {
  assert.equal(bump('fix: correct a thing'), 'patch')
})

test('! is a major bump', () => {
  assert.equal(bump('feat!: drop Node 20'), 'major')
  assert.equal(bump('refactor(api)!: rename everything'), 'major')
})

test('BREAKING CHANGE footer is a major bump', () => {
  assert.equal(bump('feat: new config\n\nBREAKING CHANGE: the old config is gone'), 'major')
  assert.equal(bump('fix: tweak\n\nBREAKING-CHANGE: output changed'), 'major')
})

test('BREAKING CHANGE in the middle of a line is not a footer', () => {
  assert.equal(bump('fix: mention BREAKING CHANGE: in docs'), 'patch')
})

test('types are case-insensitive', () => {
  assert.equal(bump('Feat: add a thing'), 'minor')
  assert.equal(bump('FIX: correct a thing'), 'patch')
})

test('scopes are allowed', () => {
  assert.equal(bump('fix(parser): handle empty input'), 'patch')
})

test('other types do not release', () => {
  assert.equal(bump('docs: fix typo'), null)
  assert.equal(bump('chore: update deps'), null)
})

test('non-conventional titles return null', () => {
  assert.equal(bump('Update README.md'), null)
})
