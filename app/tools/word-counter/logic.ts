import type { ToolOptions } from '@/app/tools/types'

export const MAX_INPUT_LENGTH = 1_000_000
const WORDS_PER_MINUTE = 200
const WHITESPACE = /^\s+$/u
const SENTENCE_ENDING = /[.!?…]+/u

export type WordCountResult = {
  words: number
  uniqueWords: number
  topWords: Array<{ word: string; count: number; densityPercent: number }>
  characters: number
  charactersWithoutWhitespace: number
  lines: number
  paragraphs: number
  sentences: number
  readingMinutes: number
}

function validateOptions(options: unknown): void {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new Error('Options must be an empty object; this tool does not accept options.')
  }

  const keys = Reflect.ownKeys(options)
  if (keys.length > 0) {
    const name = String(keys[0])
    throw new Error(`Unknown option: "${name}". This tool does not accept options.`)
  }

  const prototype = Object.getPrototypeOf(options)
  if (prototype !== Object.prototype && prototype !== null) {
    throw new Error('Options must be an empty object; this tool does not accept options.')
  }
}

function getWordTokens(input: string): string[] {
  if (typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'word' })
    const words: string[] = []
    for (const part of segmenter.segment(input)) {
      if (part.isWordLike) words.push(part.segment)
    }
    return words
  }

  // Start fallback tokens with a letter or number so a detached combining mark is not a word.
  const words = input.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:['’][\p{L}\p{N}][\p{L}\p{N}\p{M}]*)*/gu)
  return words ?? []
}

function summarizeWords(words: string[]): { uniqueWords: number; topWords: WordCountResult['topWords'] } {
  const frequencies = new Map<string, number>()
  for (const word of words) {
    const normalized = word.normalize('NFC').toLowerCase()
    frequencies.set(normalized, (frequencies.get(normalized) ?? 0) + 1)
  }

  const topWords = [...frequencies.entries()]
    .sort(([wordA, countA], [wordB, countB]) => countB - countA || (wordA < wordB ? -1 : wordA > wordB ? 1 : 0))
    .slice(0, 10)
    .map(([word, count]) => ({
      word,
      count,
      densityPercent: words.length === 0 ? 0 : Math.round((count / words.length) * 10_000) / 100,
    }))

  return { uniqueWords: frequencies.size, topWords }
}

function countCharacters(input: string): { characters: number; charactersWithoutWhitespace: number } {
  let characters = 0
  let charactersWithoutWhitespace = 0

  if (typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    for (const part of segmenter.segment(input)) {
      characters += 1
      if (!WHITESPACE.test(part.segment)) charactersWithoutWhitespace += 1
    }
    return { characters, charactersWithoutWhitespace }
  }

  for (const character of Array.from(input)) {
    characters += 1
    if (!WHITESPACE.test(character)) charactersWithoutWhitespace += 1
  }
  return { characters, charactersWithoutWhitespace }
}

function countLines(input: string): number {
  return input === '' ? 0 : input.split(/\r\n|\r|\n/u).length
}

function countParagraphs(input: string): number {
  if (input === '') return 0

  let paragraphs = 0
  let insideParagraph = false
  for (const line of input.split(/\r\n|\r|\n/u)) {
    if (line.trim().length === 0) {
      insideParagraph = false
    } else if (!insideParagraph) {
      paragraphs += 1
      insideParagraph = true
    }
  }
  return paragraphs
}

function countSentences(input: string): number {
  if (typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'sentence' })
    let count = 0
    for (const part of segmenter.segment(input)) {
      if (part.segment.trim().length > 0) count += 1
    }
    return count
  }

  // Simple fallback: split on sequences of sentence-ending punctuation.
  return input
    .split(SENTENCE_ENDING)
    .filter(part => part.trim().length > 0)
    .length
}

export function run(input: string, options: ToolOptions = {}): string {
  if (typeof input !== 'string') {
    throw new Error('Input must be a string.')
  }
  if (input.length > MAX_INPUT_LENGTH) {
    throw new Error(`Input must be no more than ${MAX_INPUT_LENGTH.toLocaleString('en-US')} characters.`)
  }

  validateOptions(options)

  const wordTokens = getWordTokens(input)
  const words = wordTokens.length
  const { characters, charactersWithoutWhitespace } = countCharacters(input)
  const { uniqueWords, topWords } = summarizeWords(wordTokens)
  const result: WordCountResult = {
    words,
    uniqueWords,
    topWords,
    characters,
    charactersWithoutWhitespace,
    lines: countLines(input),
    paragraphs: countParagraphs(input),
    sentences: countSentences(input),
    readingMinutes: words / WORDS_PER_MINUTE,
  }

  return JSON.stringify(result)
}
