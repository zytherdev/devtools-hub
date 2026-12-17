/* eslint-disable @typescript-eslint/no-require-imports -- This test is intentionally CommonJS (.cjs). */
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const root = path.join(__dirname, '..')
const home = fs.readFileSync(path.join(root, 'app/page.tsx'), 'utf8')
const styles = fs.readFileSync(path.join(root, 'app/styles/globals.css'), 'utf8')
const heroStyles = styles.match(/\.hub-hero\s*\{([^}]*)\}/)?.[1] ?? ''
const lightTheme = styles.match(/:root\s*\{([^}]*)\}/)?.[1] ?? ''
const darkTheme = styles.match(/\[data-theme="dark"\]\s*\{([^}]*)\}/)?.[1] ?? ''

function token(block, name) {
  const value = block.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1]
  assert.ok(value, `Missing color token --${name}`)
  return value
}

function luminance(hex) {
  const channels = [0, 2, 4].map(index => parseInt(hex.slice(index + 1, index + 3), 16) / 255)
  const linear = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}

function contrast(foreground, background) {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

test('homepage hero grid stays within the viewport at mobile widths', () => {
  assert.match(home, /grid-cols-1[^\n]*lg:grid-cols-\[minmax\(0,1\.2fr\)_minmax\(0,\.8fr\)\]/)
  assert.match(home, /relative z-10 min-w-0/)
  assert.match(home, /flex w-full min-w-0 max-w-2xl/)
  assert.match(home, /relative z-10 min-w-0 rounded-3xl/)
  assert.match(home, /line-clamp-2 text-xs leading-5/)
})

test('homepage colors use theme tokens and theme-aware hero surfaces', () => {
  assert.match(styles, /--color-card:\s*#ffffff/)
  assert.match(styles, /\[data-theme="dark"\]\s*\{[\s\S]*?--color-card:\s*#17181f/)
  assert.match(styles, /--button-primary-bg:/)
  assert.match(styles, /--button-primary-hover:/)
  assert.match(styles, /--button-primary-text:/)
  assert.match(styles, /\.btn-primary\s*\{\s*background:\s*var\(--button-primary-bg\);\s*color:\s*var\(--button-primary-text\);/)
  assert.match(heroStyles, /var\(--color-accent\)/)
  assert.match(home, /border-border\/70 bg-card\/80/)
  assert.doesNotMatch(heroStyles, /#[0-9a-f]{3,8}/i)
})

test('text, badges, and primary actions meet WCAG AA contrast in both themes', () => {
  for (const [name, theme] of [['light', lightTheme], ['dark', darkTheme]]) {
    for (const [tailwindToken, semanticToken] of [
      ['color-bg-body', 'bg-body'], ['color-bg-card', 'bg-card'], ['color-bg-panel', 'bg-panel'],
      ['color-bg-input', 'bg-input'], ['color-bg-input-readonly', 'bg-input-readonly'], ['color-bg-hover', 'bg-hover'],
      ['color-text-primary', 'text-primary'], ['color-text-secondary', 'text-secondary'], ['color-text-muted', 'text-muted'],
      ['color-border', 'border-color'], ['color-border-focus', 'border-focus'],
      ['color-badge-bg', 'badge-bg'], ['color-badge-text', 'badge-text'], ['color-badge', 'badge-bg'],
      ['color-card', 'bg-card'],
    ]) {
      assert.equal(token(theme, tailwindToken), token(theme, semanticToken), `${name}: --${tailwindToken} must match --${semanticToken}`)
    }

    for (const foreground of ['text-primary', 'text-secondary', 'text-muted']) {
      for (const background of ['bg-body', 'bg-card', 'bg-panel']) {
        const ratio = contrast(token(theme, foreground), token(theme, background))
        assert.ok(ratio >= 4.5, `${name}: --${foreground} on --${background} is ${ratio.toFixed(2)}:1`)
      }
    }

    assert.ok(contrast(token(theme, 'badge-text'), token(theme, 'badge-bg')) >= 4.5, `${name}: badge contrast`)
    assert.ok(contrast(token(theme, 'button-primary-text'), token(theme, 'button-primary-bg')) >= 4.5, `${name}: primary button contrast`)
    assert.ok(contrast(token(theme, 'color-card'), token(theme, 'color-primary')) >= 4.5, `${name}: foreground on primary surface`)
  }
})
