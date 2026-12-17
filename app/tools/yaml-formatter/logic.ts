import YAML, { isAlias, isMap, isScalar, isSeq } from 'yaml'
import type { Pair } from 'yaml'

const MAX_INPUT_LENGTH = 1_000_000
const MAX_ALIAS_COUNT = 100
const DEFAULT_INDENT = 2
const MAX_INDENT = 8

type SortableKey = string | number | boolean | bigint | null

function sortableKey(node: unknown): SortableKey | undefined {
  if (!isScalar(node)) return undefined
  const value = node.value
  if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return value
  }
  return undefined
}

function compareKeys(left: unknown, right: unknown): number {
  const leftKey = sortableKey(left)
  const rightKey = sortableKey(right)
  if (leftKey === undefined || rightKey === undefined) return 0
  const leftText = String(leftKey)
  const rightText = String(rightKey)
  return leftText < rightText ? -1 : leftText > rightText ? 1 : 0
}

interface AnchorReferences {
  anchors: Set<string>
  aliases: Set<string>
}

function collectAnchorReferences(node: unknown, anchors = new Set<string>(), aliases = new Set<string>(), seen = new Set<object>()): AnchorReferences {
  if (!node || typeof node !== 'object' || seen.has(node)) return { anchors, aliases }
  seen.add(node)
  if (isAlias(node)) {
    aliases.add(node.source)
    return { anchors, aliases }
  }
  if ('anchor' in node && typeof node.anchor === 'string') anchors.add(node.anchor)
  if (isMap(node)) {
    for (const pair of node.items) {
      collectAnchorReferences(pair.key, anchors, aliases, seen)
      collectAnchorReferences(pair.value, anchors, aliases, seen)
    }
  } else if (isSeq(node)) {
    for (const item of node.items) collectAnchorReferences(item, anchors, aliases, seen)
  }
  return { anchors, aliases }
}

function sortPairsSafely(items: Pair<unknown, unknown>[]): void {
  const sorted = [...items].sort((left, right) => compareKeys(left.key, right.key))
  const references = new Map<Pair<unknown, unknown>, AnchorReferences>()
  for (const pair of sorted) {
    const pairReferences = collectAnchorReferences(pair.key)
    collectAnchorReferences(pair.value, pairReferences.anchors, pairReferences.aliases)
    references.set(pair, pairReferences)
  }
  const emitted = new Set<Pair<unknown, unknown>>()
  const ordered: Pair<unknown, unknown>[] = []

  while (ordered.length < sorted.length) {
    const next = sorted.find(pair => {
      if (emitted.has(pair)) return false
      const pairAliases = references.get(pair)?.aliases ?? new Set<string>()
      return !sorted.some(candidate => {
        if (candidate === pair || emitted.has(candidate)) return false
        const candidateAnchors = references.get(candidate)?.anchors ?? new Set<string>()
        return [...pairAliases].some(alias => candidateAnchors.has(alias))
      })
    })
    // Valid YAML cannot contain a forward alias dependency cycle across sibling nodes.
    // Keep the remaining source order if a custom node graph nevertheless creates one.
    if (!next) {
      for (const pair of sorted) if (!emitted.has(pair)) ordered.push(pair)
      break
    }
    emitted.add(next)
    ordered.push(next)
  }

  items.splice(0, items.length, ...ordered)
}

function sortDocumentMappings(node: unknown, seen = new Set<object>()): void {
  if (!node || typeof node !== 'object' || seen.has(node)) return
  seen.add(node)

  if (isMap(node)) {
    sortPairsSafely(node.items)
    for (const pair of node.items) {
      sortDocumentMappings(pair.key, seen)
      sortDocumentMappings(pair.value, seen)
    }
  } else if (isSeq(node)) {
    for (const item of node.items) sortDocumentMappings(item, seen)
  }
}

export function run(input: string, options: Record<string, string>): string {
  if (!input.trim()) throw new Error('Paste YAML data to format.')
  if (input.length > MAX_INPUT_LENGTH) {
    throw new Error(`YAML input is too large. The limit is ${MAX_INPUT_LENGTH.toLocaleString('en-US')} characters.`)
  }

  const rawIndent = options.indent ?? String(DEFAULT_INDENT)
  if (!/^[1-8]$/.test(rawIndent)) {
    throw new Error(`Indent must be a whole number between 1 and ${MAX_INDENT} spaces.`)
  }
  const sortKeysOption = options.sortKeys ?? 'false'
  if (sortKeysOption !== 'true' && sortKeysOption !== 'false') {
    throw new Error('Sort keys must be either true or false.')
  }

  const document = YAML.parseDocument(input, { uniqueKeys: true })
  if (document.errors.length) throw new Error(document.errors.map(error => error.message).join('\n'))

  try {
    // Resolve aliases for safety checks, but serialize the YAML document tree itself
    // so comments, anchors, tags and node types are not reduced to plain JS values.
    document.toJS({ maxAliasCount: MAX_ALIAS_COUNT })
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`Could not resolve YAML data safely: ${detail}`)
  }

  if (sortKeysOption === 'true') sortDocumentMappings(document.contents)
  try {
    return document.toString({ indent: Number(rawIndent), lineWidth: 0 })
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`Could not serialize YAML data: ${detail}`)
  }
}
