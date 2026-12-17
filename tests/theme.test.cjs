/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const css = fs.readFileSync(path.join(__dirname, '../app/styles/globals.css'), 'utf8')

function relativeLuminance(hex) {
  const channels = [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16) / 255)
  const linear = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}

function contrastRatio(first, second) {
  const values = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a)
  return (values[0] + 0.05) / (values[1] + 0.05)
}

function tokenValue(block, name) {
  const match = block.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`))
  assert.ok(match, `Missing CSS color token ${name}`)
  return match[1]
}

test('primary action text keeps WCAG AA contrast in light and dark themes', () => {
  const lightTheme = css.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1]
  const darkTheme = css.match(/\[data-theme="dark"\]\s*\{([\s\S]*?)\n\}/)?.[1]
  assert.ok(lightTheme)
  assert.ok(darkTheme)
  for (const theme of [lightTheme, darkTheme]) {
    const foreground = tokenValue(theme, '--button-primary-text')
    const background = tokenValue(theme, '--button-primary-bg')
    const hover = tokenValue(theme, '--button-primary-hover')
    assert.ok(contrastRatio(foreground, background) >= 4.5, `${foreground} on ${background} must meet 4.5:1`)
    assert.ok(contrastRatio(foreground, hover) >= 4.5, `${foreground} on ${hover} must meet 4.5:1`)
  }
})

test('theme-aware action utilities exist and high-contrast text is not paired with primary/accent fills', () => {
  assert.match(css, /\.bg-action\s*\{\s*background-color:\s*var\(--button-primary-bg\)/)
  assert.match(css, /\.text-action\s*\{\s*color:\s*var\(--button-primary-text\)/)
  const sourceRoot = path.join(__dirname, '../app')
  const files = []
  function visit(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name)
      if (entry.isDirectory()) visit(fullPath)
      else if (entry.isFile() && entry.name.endsWith('.tsx')) files.push(fullPath)
    }
  }
  visit(sourceRoot)
  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8')
    for (const line of source.split('\n')) {
      assert.doesNotMatch(line, /bg-(?:primary|accent)[^"'`]{0,180}text-white|text-white[^"'`]{0,180}bg-(?:primary|accent)/, `${file} must use theme-aware action foreground/background pairs`)
    }
  }
})
