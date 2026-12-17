/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const test = require('node:test')
const { tool } = require('../../app/tools/currency-converter/definition.ts')
const implementation = require('../../app/tools/currency-converter/logic.ts')

test('currency-converter has implemented metadata and a dedicated reference/manual UI', () => {
  assert.equal(tool.id, 'currency-converter')
  assert.equal(tool.href, '/currency-converter')
  assert.equal(tool.status, 'implemented')
  assert.match(tool.description, /reference rates/i)
  assert.equal(typeof implementation.run, 'function')
  const ui = fs.readFileSync('app/tools/currency-converter/Tool.tsx', 'utf8')
  assert.match(ui, /Reference rate/)
  assert.match(ui, /Custom rate/)
  assert.match(ui, /Only the currency pair is sent/)
  assert.match(ui, /Browse supported currencies/)
  assert.match(ui, /datalist id="supported-currencies"/)
  assert.match(ui, /aria-label="Source currency code"/)
  assert.doesNotMatch(ui, /UniversalTool/)
})

test('uses a declared custom rate, normalizes codes, and rounds to requested precision', () => {
  const result = JSON.parse(implementation.run('100', { from: 'usd', to: 'eur', rate: '0.92', precision: '2' }))
  assert.deepEqual(result, { from: 'USD', to: 'EUR', rate: 0.92, amount: 100, result: 92 })
  assert.equal(JSON.parse(implementation.run('12.345', { from: 'GBP', to: 'JPY', rate: '190', precision: '0' })).result, 2346)
  assert.equal(JSON.parse(implementation.run('1', { rate: '1.23456789', precision: '6' })).result, 1.234568)
  assert.equal(JSON.parse(implementation.run('7.25', {})).result, 7.25)
})

test('uses decimal arithmetic and rounds half away from zero', () => {
  assert.equal(implementation.convertCurrency('1.005', '1', 2), '1.01')
  assert.equal(implementation.convertCurrency('-1.005', '1', 2), '-1.01')
  assert.equal(implementation.convertCurrency('0.1', '0.2', 3), '0.020')
  assert.equal(implementation.convertCurrency('999999999999999999.99', '1.01', 2), '1009999999999999999.99')
})

test('supports a conversion round trip when the reciprocal rate is supplied', () => {
  const forward = JSON.parse(implementation.run('123.45', { from: 'USD', to: 'EUR', rate: '0.8', precision: '6' }))
  const reverse = JSON.parse(implementation.run(String(forward.result), { from: 'EUR', to: 'USD', rate: '1.25', precision: '2' }))
  assert.equal(forward.result, 98.76)
  assert.equal(reverse.result, 123.45)
})

test('rejects invalid amounts, oversized input, and invalid currency codes', () => {
  for (const amount of ['', 'NaN', 'Infinity', '1e2', '0x10', '1,25', '.']) {
    assert.throws(() => implementation.run(amount, {}), /finite decimal/)
  }
  assert.throws(() => implementation.run('1'.repeat(101), {}), /100 characters/)
  assert.throws(() => implementation.run('1', { from: 'US', to: 'EUR' }), /three ASCII letters/)
  assert.throws(() => implementation.run('1', { from: 'USÉ', to: 'EUR' }), /three ASCII letters/)
  assert.throws(() => implementation.run('1', { to: 'E1R' }), /three ASCII letters/)
})

test('rejects invalid rates, precision, oversized option values, and unknown options', () => {
  for (const rate of ['0', '-1', 'NaN', 'Infinity', '1e2', '']) {
    assert.throws(() => implementation.run('1', { rate }), /rate/)
  }
  assert.throws(() => implementation.run('1', { precision: '-1' }), /precision/)
  assert.throws(() => implementation.run('1', { precision: '7' }), /precision/)
  assert.throws(() => implementation.run('1', { precision: '2.5' }), /precision/)
  assert.throws(() => implementation.run('1', { extra: 'x' }), /Unknown option/)
  assert.throws(() => implementation.run('1', { rate: '1'.repeat(101) }), /100-character limit/)
})

test('fetches a validated reference rate with only the currency pair in the request', async t => {
  const fake = t.mock.method(global, 'fetch', async (url, options) => {
    assert.equal(String(url), 'https://api.frankfurter.dev/v2/rate/usd/eur')
    assert.equal(options.credentials, 'omit')
    assert.equal(options.referrerPolicy, 'no-referrer')
    return new Response(JSON.stringify({ date: '2025-05-15', base: 'USD', quote: 'EUR', rate: 0.92 }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  })
  const rate = await implementation.fetchReferenceRate('usd', 'eur')
  assert.deepEqual(rate, { date: '2025-05-15', base: 'USD', quote: 'EUR', rate: 0.92 })
  assert.equal(fake.mock.callCount(), 1)
})

test('handles same-currency pairs locally and rejects invalid provider responses', async t => {
  const same = await implementation.fetchReferenceRate('USD', 'USD')
  assert.deepEqual(same, { date: '', base: 'USD', quote: 'USD', rate: 1 })
  t.mock.method(global, 'fetch', async () => new Response(JSON.stringify({ message: 'not found' }), { status: 404 }))
  await assert.rejects(() => implementation.fetchReferenceRate('AAA', 'BBB'), /could not find this currency pair/)
})

test('rejects values outside the safe JSON-number precision range', () => {
  assert.throws(() => implementation.run('9'.repeat(100), { rate: '1' }), /safe JSON number range/)
  assert.throws(() => implementation.run('1', { rate: '1'.repeat(16) }), /safe JSON number range/)
  const result = JSON.parse(implementation.run('999999999999999', { rate: '1', precision: '2' }))
  assert.equal(result.result, 999999999999999)
})

test('rejects impossible calendar dates in reference-rate responses', async t => {
  t.mock.method(global, 'fetch', async () => new Response(JSON.stringify({
    date: '2025-02-30', base: 'USD', quote: 'EUR', rate: 0.92,
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  }))
  await assert.rejects(() => implementation.fetchReferenceRate('USD', 'EUR'), /unexpected fields/)
})

test('loads named supported fiat currencies only on request and validates the provider response', async t => {
  const fake = t.mock.method(global, 'fetch', async (url, options) => {
    assert.equal(String(url), 'https://api.frankfurter.dev/v2/currencies')
    assert.equal(options.credentials, 'omit')
    assert.equal(options.referrerPolicy, 'no-referrer')
    return new Response(JSON.stringify([
      { iso_code: 'EUR', name: 'Euro', type: 'currency' },
      { iso_code: 'BTC', name: 'Bitcoin', type: 'crypto' },
      { iso_code: 'USD', name: 'US Dollar', type: 'currency' },
    ]), { status: 200, headers: { 'Content-Type': 'application/json' } })
  })
  assert.deepEqual(await implementation.fetchSupportedCurrencies(), [
    { code: 'EUR', name: 'Euro' },
    { code: 'USD', name: 'US Dollar' },
  ])
  assert.equal(fake.mock.callCount(), 1)

  t.mock.method(global, 'fetch', async () => new Response(JSON.stringify([
    { iso_code: 'US$', name: 'Invalid', type: 'currency' },
  ]), { status: 200, headers: { 'Content-Type': 'application/json' } }))
  await assert.rejects(() => implementation.fetchSupportedCurrencies(), /invalid currency list/)
})
