/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/robots-txt-generator/definition.ts')
const implementation = require('../../app/tools/robots-txt-generator/logic.ts')

test('robots-txt-generator follows the per-tool contract and is implemented', () => {
  assert.equal(tool.id, 'robots-txt-generator')
  assert.equal(tool.href, '/robots-txt-generator')
  assert.equal(tool.status, 'implemented')
  assert.equal(typeof implementation.run, 'function')
  assert.equal(typeof implementation.generateRobotsTxt, 'function')
  const ui = require('node:fs').readFileSync('app/tools/robots-txt-generator/Tool.tsx', 'utf8')
  assert.doesNotMatch(ui, /UniversalTool/)
  assert.match(ui, /Add crawler group/)
  assert.match(ui, /Allowed paths/)
  assert.match(ui, /Blocked paths/)
  assert.match(ui, /aria-label="Generated robots\.txt file"/)
})

test('generates ordered rules, de-duplicates paths and validates sitemap URLs', () => {
  const output = implementation.run('/admin/\n/private/\n/admin/', {
    userAgent: 'Googlebot', allow: '/\n/public/', crawlDelay: '10', sitemap: 'https://example.com/sitemap.xml',
  })
  assert.equal(output, 'User-agent: Googlebot\nAllow: /\nAllow: /public/\nDisallow: /admin/\nDisallow: /private/\nCrawl-delay: 10\nSitemap: https://example.com/sitemap.xml\n')
})

test('generates a minimal default policy and allows a blank disallow list', () => {
  assert.equal(implementation.run('', {}), 'User-agent: *\n')
})

test('rejects whitespace that would otherwise be silently stripped and supports common line endings', () => {
  assert.throws(() => implementation.run(' /private/', {}), /no spaces/)
  assert.throws(() => implementation.run('/private/ ', {}), /no spaces/)
  assert.equal(
    implementation.run('/admin/\r\n/private/\r/admin/', {}),
    'User-agent: *\nDisallow: /admin/\nDisallow: /private/\n',
  )
})

test('rejects malformed paths, unsupported agents, bad delays, and unknown options', () => {
  assert.throws(() => implementation.run('admin', {}), /paths beginning with/)
  assert.throws(() => implementation.run('/private path', {}), /no spaces/)
  assert.throws(() => implementation.run('', { userAgent: 'bad bot' }), /userAgent/)
  assert.throws(() => implementation.run('', { crawlDelay: '86401' }), /crawlDelay/)
  assert.throws(() => implementation.run('', { extra: 'no' }), /Unknown option/)
  assert.throws(() => implementation.run('', { sitemap: 'javascript:alert(1)' }), /HTTP\(S\) URLs/)
  assert.throws(() => implementation.run('', { userAgent: 'Googlebot-2' }), /RFC 9309/)
  assert.throws(() => implementation.run('', { userAgent: 'Google.bot' }), /RFC 9309/)
})

test('bounds input size and directive count', () => {
  assert.throws(() => implementation.run('x'.repeat(100_001), {}), /100,000/)
  assert.throws(() => implementation.run(Array(1_002).fill('/x').join('\n'), {}), /at most 1000/)
})

test('generates separate crawler groups with shared crawl delay and site-wide sitemap', () => {
  const output = implementation.generateRobotsTxt([
    { userAgent: '*', allow: ['/public/'], disallow: ['/admin/'] },
    { userAgent: 'Googlebot', allow: ['/images/'], disallow: ['/private/'] },
  ], { crawlDelay: '5', sitemap: 'https://example.com/sitemap.xml' })
  assert.equal(output, 'User-agent: *\nAllow: /public/\nDisallow: /admin/\nCrawl-delay: 5\n\nUser-agent: Googlebot\nAllow: /images/\nDisallow: /private/\nCrawl-delay: 5\n\nSitemap: https://example.com/sitemap.xml\n')
})

test('merges duplicate agents case-insensitively and prefers Allow for an exact conflict', () => {
  const output = implementation.generateRobotsTxt([
    { userAgent: 'Googlebot', allow: ['/shared/'], disallow: ['/shared/'] },
    { userAgent: 'googleBOT', allow: ['/images/'], disallow: ['/private/'] },
  ])
  assert.equal(output, 'User-agent: Googlebot\nAllow: /shared/\nAllow: /images/\nDisallow: /private/\n')
})

test('validates multiple-group product tokens and path rules against the protocol format', () => {
  assert.throws(() => implementation.generateRobotsTxt([{ userAgent: 'bot.1', allow: [], disallow: [] }]), /RFC 9309/)
  assert.throws(() => implementation.generateRobotsTxt([{ userAgent: 'Googlebot', allow: ['private'], disallow: [] }]), /beginning with/)
  assert.throws(() => implementation.generateRobotsTxt([]), /between 1 and 100/)
})
