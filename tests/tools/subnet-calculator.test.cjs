/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const { tool } = require('../../app/tools/subnet-calculator/definition.ts')
const implementation = require('../../app/tools/subnet-calculator/logic.ts')

function calculate(input, options) {
  return JSON.parse(implementation.run(input, options))
}

test('subnet-calculator follows the implemented tool contract', () => {
  assert.equal(tool.id, 'subnet-calculator')
  assert.equal(tool.href, '/subnet-calculator')
  assert.equal(tool.status, 'implemented')
  assert.equal(tool.badge, '')
  assert.equal(tool.exampleInput, '192.168.1.10/24')
  assert.deepEqual(tool.defaultOptions, {})
  assert.equal(tool.outputExtension, 'json')
  assert.equal(typeof implementation.run, 'function')
})

test('calculates IPv4 subnet, range, masks, counts, and input classifications', () => {
  assert.deepEqual(calculate('192.168.1.10/24'), {
    version: 4,
    input: '192.168.1.10/24',
    prefixLength: 24,
    networkAddress: '192.168.1.0',
    broadcastAddress: '192.168.1.255',
    subnetMask: '255.255.255.0',
    wildcardMask: '0.0.0.255',
    firstUsableAddress: '192.168.1.1',
    lastUsableAddress: '192.168.1.254',
    totalAddresses: '256',
    usableHostCount: '254',
    isNetworkAddress: false,
    isBroadcastAddress: false,
  })
  assert.equal(calculate('10.2.3.4/16').networkAddress, '10.2.0.0')
  assert.equal(calculate('10.2.0.0/16').isNetworkAddress, true)
  assert.equal(calculate('10.2.255.255/16').isBroadcastAddress, true)
})

test('handles IPv4 /0, /31, and /32 boundaries without 32-bit number overflow', () => {
  assert.deepEqual(calculate('255.255.255.255/0'), {
    version: 4,
    input: '255.255.255.255/0',
    prefixLength: 0,
    networkAddress: '0.0.0.0',
    broadcastAddress: '255.255.255.255',
    subnetMask: '0.0.0.0',
    wildcardMask: '255.255.255.255',
    firstUsableAddress: '0.0.0.1',
    lastUsableAddress: '255.255.255.254',
    totalAddresses: '4294967296',
    usableHostCount: '4294967294',
    isNetworkAddress: false,
    isBroadcastAddress: true,
  })
  const pointToPoint = calculate('192.0.2.0/31')
  assert.equal(pointToPoint.totalAddresses, '2')
  assert.equal(pointToPoint.usableHostCount, '2')
  assert.equal(pointToPoint.firstUsableAddress, '192.0.2.0')
  assert.equal(pointToPoint.lastUsableAddress, '192.0.2.1')
  assert.equal(pointToPoint.broadcastAddress, '192.0.2.1') // retained range-end field for result-shape compatibility
  assert.equal(pointToPoint.isBroadcastAddress, false)
  assert.equal(calculate('192.0.2.1/31').isBroadcastAddress, false)
  const single = calculate('203.0.113.9/32')
  assert.equal(single.totalAddresses, '1')
  assert.equal(single.usableHostCount, '1')
  assert.equal(single.firstUsableAddress, '203.0.113.9')
  assert.equal(single.lastUsableAddress, '203.0.113.9')
  assert.equal(single.broadcastAddress, '203.0.113.9') // retained range-end field for result-shape compatibility
  assert.equal(single.isBroadcastAddress, false)
})

test('calculates compressed and full IPv6 prefixes, including 128-bit boundaries', () => {
  assert.deepEqual(calculate('2001:0db8:0000:0000:0000:0000:0000:0001/64'), {
    version: 6,
    input: '2001:0db8:0000:0000:0000:0000:0000:0001/64',
    prefixLength: 64,
    networkAddress: '2001:db8::',
    lastAddress: '2001:db8::ffff:ffff:ffff:ffff',
    totalAddresses: '18446744073709551616',
    isNetworkAddress: false,
  })
  assert.equal(calculate('2001:db8::/64').isNetworkAddress, true)
  assert.deepEqual(calculate('ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff/0'), {
    version: 6,
    input: 'ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff/0',
    prefixLength: 0,
    networkAddress: '::',
    lastAddress: 'ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff',
    totalAddresses: '340282366920938463463374607431768211456',
    isNetworkAddress: false,
  })
  assert.equal(calculate('2001:db8::1/128').totalAddresses, '1')
  assert.equal(calculate('::ffff:192.0.2.1/128').networkAddress, '::ffff:c000:201')
})

test('splits IPv4 and IPv6 blocks into bounded, correctly paginated child ranges', () => {
  const ipv4 = implementation.splitSubnet('192.168.1.10/24', 26)
  assert.deepEqual(ipv4, {
    version: 4,
    parentPrefixLength: 24,
    targetPrefixLength: 26,
    subnetCount: '4',
    pageIndex: 0,
    pageCount: '1',
    subnets: [
      { networkAddress: '192.168.1.0', lastAddress: '192.168.1.63' },
      { networkAddress: '192.168.1.64', lastAddress: '192.168.1.127' },
      { networkAddress: '192.168.1.128', lastAddress: '192.168.1.191' },
      { networkAddress: '192.168.1.192', lastAddress: '192.168.1.255' },
    ],
    hasPrevious: false,
    hasNext: false,
  })

  const many = implementation.splitSubnet('10.2.3.4/16', 24)
  assert.equal(many.subnetCount, '256')
  assert.equal(many.pageCount, '16')
  assert.equal(many.subnets.length, 16)
  assert.equal(many.subnets[0].networkAddress, '10.2.0.0')
  assert.equal(many.subnets[15].networkAddress, '10.2.15.0')
  assert.equal(many.hasNext, true)
  const nextPage = implementation.splitSubnet('10.2.3.4/16', 24, 1)
  assert.equal(nextPage.subnets[0].networkAddress, '10.2.16.0')
  assert.equal(nextPage.hasPrevious, true)
  assert.equal(nextPage.hasNext, true)
  const lastPage = implementation.splitSubnet('10.2.3.4/16', 24, 15)
  assert.equal(lastPage.subnets.length, 16)
  assert.equal(lastPage.subnets[15].lastAddress, '10.2.255.255')
  assert.equal(lastPage.hasNext, false)

  const ipv6 = implementation.splitSubnet('2001:db8::5/126', 128)
  assert.equal(ipv6.subnetCount, '4')
  assert.deepEqual(ipv6.subnets, [
    { networkAddress: '2001:db8::4', lastAddress: '2001:db8::4' },
    { networkAddress: '2001:db8::5', lastAddress: '2001:db8::5' },
    { networkAddress: '2001:db8::6', lastAddress: '2001:db8::6' },
    { networkAddress: '2001:db8::7', lastAddress: '2001:db8::7' },
  ])
})

test('bounds enormous splits to one page and rejects invalid prefixes or page indexes', () => {
  const huge = implementation.splitSubnet('255.255.255.255/0', 32)
  assert.equal(huge.subnetCount, '4294967296')
  assert.equal(huge.pageCount, '268435456')
  assert.equal(huge.subnets.length, 16)
  assert.equal(huge.subnets[0].networkAddress, '0.0.0.0')
  assert.equal(huge.subnets[15].networkAddress, '0.0.0.15')
  const hugeIPv6 = implementation.splitSubnet('::/0', 128)
  assert.equal(hugeIPv6.subnetCount, (BigInt(1) << BigInt(128)).toString())
  assert.equal(hugeIPv6.pageCount, ((BigInt(1) << BigInt(128)) / BigInt(16)).toString())
  assert.equal(hugeIPv6.subnets.length, 16)
  assert.equal(hugeIPv6.subnets[15].networkAddress, '::f')
  assert.equal(hugeIPv6.hasNext, true)
  assert.throws(() => implementation.splitSubnet('192.0.2.1/24', 24), /Target prefix/)
  assert.throws(() => implementation.splitSubnet('192.0.2.1/24', 33), /Target prefix/)
  assert.throws(() => implementation.splitSubnet('192.0.2.1/24', 25, -1), /Page index/)
  assert.throws(() => implementation.splitSubnet('192.0.2.1/24', 25, 999), /out of range/)
  assert.throws(() => implementation.splitSubnet('192.0.2.1/32', 32), /Target prefix/)
})

test('rejects malformed addresses, ambiguous octets, invalid prefixes, and unsupported options', () => {
  const invalid = [
    '', '192.168.1.1', '/24', '192.168.1.1/', '192.168.1.1/24/1',
    ' 192.168.1.1/24', '192.168.1.1/24 ', '192.168.001.1/24',
    '256.0.0.1/24', '1.2.3/24', '1..2.3/24', '1.2.3.+4/24',
    '192.0.2.1/-1', '192.0.2.1/+24', '192.0.2.1/024', '192.0.2.1/33',
    '2001:db8::1/129', '2001:db8::1/064', '2001::db8::1/64',
    '1:2:3:4:5:6:7/64', '1:2:3:4:5:6:7:8:9/64', ':::1/64',
    '2001:db8::gg/64', 'fe80::1%eth0/64', '1.2.3.4::/64',
  ]
  for (const input of invalid) {
    assert.throws(() => implementation.run(input), Error, `expected ${JSON.stringify(input)} to be rejected`)
  }
  assert.throws(() => implementation.run(null), /input|address/i)
  assert.throws(() => implementation.run('192.0.2.1/24', { format: 'text' }), /does not accept options/i)
  assert.throws(() => implementation.run('192.0.2.1/24', null), /options/i)
  assert.throws(() => implementation.run('x'.repeat(65)), /64 characters/i)
})

test('UI is connected to the dynamic slug, exposes CIDR calculation controls, and stays local', () => {
  const toolSource = fs.readFileSync(path.join(__dirname, '../../app/tools/subnet-calculator/Tool.tsx'), 'utf8')
  const logicSource = fs.readFileSync(path.join(__dirname, '../../app/tools/subnet-calculator/logic.ts'), 'utf8')
  assert.match(toolSource, /ToolPanel/)
  assert.match(toolSource, /subnet-cidr-input/)
  assert.match(toolSource, /Calculate subnet/)
  assert.match(toolSource, /Load example/)
  assert.match(toolSource, /Clear/)
  assert.match(toolSource, /aria-live="polite"/)
  assert.match(toolSource, /Not applicable for \/31 or \/32/)
  assert.match(toolSource, /Split into smaller subnets/)
  assert.match(toolSource, /subnet-split-prefix/)
  assert.match(toolSource, /Next ranges/)
  assert.match(toolSource, /aria-label="Subnet result pages"/)
  assert.match(logicSource, /export function calculate/)
  assert.match(logicSource, /export function splitSubnet/)
  assert.doesNotMatch(toolSource + logicSource, /fetch\s*\(|XMLHttpRequest|node:child_process|execSync|spawnSync/)
})
