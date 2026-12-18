/* eslint-disable @typescript-eslint/no-require-imports */
require('./register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { absoluteUrl, createPageMetadata, createToolSeoDescription, createToolSeoTitle, DEFAULT_SOCIAL_IMAGE, SITE_ORIGIN } = require('../app/lib/seo.ts')
const { allTools } = require('../app/lib/utils/tools.ts')

test('builds absolute public URLs from the configured canonical origin', () => {
  assert.equal(SITE_ORIGIN, 'https://devtools.zyther.dev')
  assert.equal(absoluteUrl('/json-formatter'), 'https://devtools.zyther.dev/json-formatter')
})

test('creates matching canonical, Open Graph, and Twitter metadata for a route', () => {
  const metadata = createPageMetadata({ title: 'JSON Formatter', description: 'Format and validate JSON documents.', path: '/json-formatter' })
  assert.equal(metadata.alternates.canonical, 'https://devtools.zyther.dev/json-formatter')
  assert.equal(metadata.openGraph.url, 'https://devtools.zyther.dev/json-formatter')
  assert.match(metadata.openGraph.title, /JSON Formatter/)
  assert.equal(metadata.twitter.card, 'summary_large_image')
  assert.equal(metadata.openGraph.images, undefined)
  assert.equal(metadata.twitter.images, undefined)
  assert.equal(metadata.robots.index, true)
})

test('provides a distinct search title and 120-160 character description for every tool', () => {
  const descriptions = allTools.map(tool => createToolSeoDescription(tool.name, tool.description))
  assert.equal(allTools.length, 86)
  assert.equal(new Set(descriptions).size, allTools.length)
  for (const [index, tool] of allTools.entries()) {
    assert.equal(createToolSeoTitle(tool.name), `${tool.name} Online`)
    assert.ok(descriptions[index].length >= 120 && descriptions[index].length <= 160, `${tool.id}: ${descriptions[index].length} characters`)
    assert.ok(descriptions[index].startsWith(`${tool.name}:`))
  }
})

test('adds a valid shared social image when requested by institutional pages', () => {
  const metadata = createPageMetadata({
    title: 'About',
    description: 'Learn about the site.',
    path: '/about',
    imagePath: DEFAULT_SOCIAL_IMAGE,
  })
  assert.equal(DEFAULT_SOCIAL_IMAGE, '/opengraph-image')
  assert.equal(metadata.openGraph.images[0].url, 'https://devtools.zyther.dev/opengraph-image')
  assert.equal(metadata.twitter.images[0].url, 'https://devtools.zyther.dev/opengraph-image')
})

test('marks planned tools noindex while retaining crawlable links', () => {
  const metadata = createPageMetadata({ title: 'Planned Tool', description: 'A planned tool entry.', path: '/planned-tool', noIndex: true })
  assert.equal(metadata.robots.index, false)
  assert.equal(metadata.robots.follow, true)
})

test('limits descriptions to a concise, complete phrase', () => {
  const metadata = createPageMetadata({ title: 'Long', description: 'A useful tool '.repeat(30), path: '/long' })
  assert.ok(metadata.description.length <= 160)
  assert.match(metadata.description, /…$/)
})
