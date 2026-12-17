import type { ToolOptions } from '@/app/tools/types'

export const MAX_INPUT_CHARS = 1_000_000
export const DEFAULT_WORDS_PER_MINUTE = 200
export const MIN_WORDS_PER_MINUTE = 1
export const MAX_WORDS_PER_MINUTE = 1_000

export type TextStatistics = {
  words: number
  uniqueWords: number
  sentences: number
  averageWordLength: number
  averageSentenceWords: number
  shortestSentenceWords: number
  longestSentenceWords: number
  characters: number
  charactersWithoutWhitespace: number
  lines: number
  paragraphs: number
  readingTimeMinutes?: number
  wordsPerMinute?: number
}

const LINE_BREAK_PATTERN = /\r\n|[\n\r\u0085\u2028\u2029]/
const UNICODE_WHITESPACE_ONLY_PATTERN = /^\p{White_Space}*$/u
const FALLBACK_WORD_PATTERN = /[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’\-\u2010-\u2015][\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*/gu
const FALLBACK_SENTENCE_PATTERN = /[.!?。！？]+[’'”")\]]*\s+/u

function validateInput(input: string): void {
  if (typeof input !== 'string') throw new Error('Input must be a string.')
  if (input.length > MAX_INPUT_CHARS) {
    throw new Error(`Input exceeds the ${MAX_INPUT_CHARS.toLocaleString()} character limit.`)
  }
}

function validateOptions(options: ToolOptions): { includeReadingTime: boolean; wordsPerMinute: number } {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new Error('Options must be an object.')
  }
  const prototype = Object.getPrototypeOf(options)
  if (prototype !== Object.prototype && prototype !== null) {
    throw new Error('Options must be a plain object.')
  }
  const allowed = new Set(['includeReadingTime', 'wordsPerMinute'])
  for (const key of Object.keys(options)) {
    if (!allowed.has(key)) throw new Error(`Unsupported option: ${key}.`)
  }

  const includeValue = Object.hasOwn(options, 'includeReadingTime') ? options.includeReadingTime : 'true'
  if (includeValue !== 'true' && includeValue !== 'false') {
    throw new Error('The includeReadingTime option must be "true" or "false".')
  }

  const speedValue = Object.hasOwn(options, 'wordsPerMinute') ? options.wordsPerMinute : String(DEFAULT_WORDS_PER_MINUTE)
  if (typeof speedValue !== 'string' || !/^[1-9]\d{0,3}$/.test(speedValue)) {
    throw new Error(`The wordsPerMinute option must be an integer from ${MIN_WORDS_PER_MINUTE} to ${MAX_WORDS_PER_MINUTE}.`)
  }
  const wordsPerMinute = Number(speedValue)
  if (wordsPerMinute > MAX_WORDS_PER_MINUTE) {
    throw new Error(`The wordsPerMinute option must be an integer from ${MIN_WORDS_PER_MINUTE} to ${MAX_WORDS_PER_MINUTE}.`)
  }

  return { includeReadingTime: includeValue === 'true', wordsPerMinute }
}

function createWordSegmenter(): Intl.Segmenter | undefined {
  return typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'word' })
    : undefined
}

function getWordTokens(input: string, segmenter: Intl.Segmenter | undefined = createWordSegmenter()): string[] {
  if (segmenter) {
    return [...segmenter.segment(input)]
      .filter(segment => segment.isWordLike)
      .map(segment => segment.segment)
  }
  // Fallback for older runtimes: Unicode letters/numbers, combining marks, and
  // internal apostrophes/hyphens make a token; other punctuation separates it.
  return [...input.matchAll(FALLBACK_WORD_PATTERN)].map(match => match[0])
}

function countSentences(input: string, wordSegmenter: Intl.Segmenter | undefined): number[] {
  if (typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'sentence' })
    const sentenceWordCounts: number[] = []
    for (const { segment } of segmenter.segment(input)) {
      const words = getWordTokens(segment, wordSegmenter).length
      if (words > 0) sentenceWordCounts.push(words)
    }
    return sentenceWordCounts
  }

  return input
    .split(FALLBACK_SENTENCE_PATTERN)
    .map(sentence => getWordTokens(sentence, wordSegmenter).length)
    .filter(words => words > 0)
}

function createGraphemeSegmenter(): Intl.Segmenter | undefined {
  return typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : undefined
}

function countGraphemes(input: string, segmenter: Intl.Segmenter | undefined): number {
  if (segmenter) return [...segmenter.segment(input)].length
  return [...input].length
}

function countCharacters(input: string, segmenter: Intl.Segmenter | undefined): { characters: number; charactersWithoutWhitespace: number } {
  let characters = 0
  let charactersWithoutWhitespace = 0
  if (segmenter) {
    for (const { segment } of segmenter.segment(input)) {
      characters += 1
      if (!UNICODE_WHITESPACE_ONLY_PATTERN.test(segment)) charactersWithoutWhitespace += 1
    }
    return { characters, charactersWithoutWhitespace }
  }

  for (const character of input) {
    characters += 1
    if (!UNICODE_WHITESPACE_ONLY_PATTERN.test(character)) charactersWithoutWhitespace += 1
  }
  return { characters, charactersWithoutWhitespace }
}

function countLinesAndParagraphs(input: string): { lines: number; paragraphs: number } {
  if (input.length === 0) return { lines: 0, paragraphs: 0 }
  const lines = input.split(LINE_BREAK_PATTERN)
  let paragraphs = 0
  let inParagraph = false
  for (const line of lines) {
    if (!UNICODE_WHITESPACE_ONLY_PATTERN.test(line)) {
      if (!inParagraph) paragraphs += 1
      inParagraph = true
    } else {
      inParagraph = false
    }
  }
  return { lines: lines.length, paragraphs }
}

function roundedAverage(total: number, count: number): number {
  return count === 0 ? 0 : Math.round((total / count) * 100) / 100
}

export function analyzeText(input: string, options: ToolOptions = {}): TextStatistics {
  validateInput(input)
  const validatedOptions = validateOptions(options)
  const wordSegmenter = createWordSegmenter()
  const words = getWordTokens(input, wordSegmenter)
  const sentenceWordCounts = countSentences(input, wordSegmenter)
  const graphemeSegmenter = createGraphemeSegmenter()
  const { characters, charactersWithoutWhitespace } = countCharacters(input, graphemeSegmenter)
  const { lines, paragraphs } = countLinesAndParagraphs(input)
  const wordLengthTotal = words.reduce((total, word) => total + countGraphemes(word, graphemeSegmenter), 0)
  const uniqueWords = new Set(words.map(word => word.normalize('NFKC').toLowerCase())).size
  const totalSentenceWords = sentenceWordCounts.reduce((total, count) => total + count, 0)
  const shortestSentenceWords = sentenceWordCounts.reduce((shortest, count) => Math.min(shortest, count), Infinity)
  const longestSentenceWords = sentenceWordCounts.reduce((longest, count) => Math.max(longest, count), 0)

  return {
    words: words.length,
    uniqueWords,
    sentences: sentenceWordCounts.length,
    averageWordLength: roundedAverage(wordLengthTotal, words.length),
    averageSentenceWords: roundedAverage(totalSentenceWords, sentenceWordCounts.length),
    shortestSentenceWords: Number.isFinite(shortestSentenceWords) ? shortestSentenceWords : 0,
    longestSentenceWords,
    characters,
    charactersWithoutWhitespace,
    lines,
    paragraphs,
    ...(validatedOptions.includeReadingTime
      ? {
          readingTimeMinutes: words.length === 0 ? 0 : Math.ceil(words.length / validatedOptions.wordsPerMinute),
          wordsPerMinute: validatedOptions.wordsPerMinute,
        }
      : {}),
  }
}

export function formatStatistics(statistics: TextStatistics): string {
  const lines = [
    `Words: ${statistics.words.toLocaleString()}`,
    `Unique words (case-insensitive): ${statistics.uniqueWords.toLocaleString()}`,
    `Sentences: ${statistics.sentences.toLocaleString()}`,
    `Average word length: ${statistics.averageWordLength.toLocaleString()} characters`,
    `Average sentence length: ${statistics.averageSentenceWords.toLocaleString()} words`,
    `Shortest sentence: ${statistics.shortestSentenceWords.toLocaleString()} words`,
    `Longest sentence: ${statistics.longestSentenceWords.toLocaleString()} words`,
    `Characters (grapheme clusters, including whitespace): ${statistics.characters.toLocaleString()}`,
    `Characters (excluding whitespace): ${statistics.charactersWithoutWhitespace.toLocaleString()}`,
    `Lines: ${statistics.lines.toLocaleString()}`,
    `Paragraphs: ${statistics.paragraphs.toLocaleString()}`,
  ]
  if (statistics.readingTimeMinutes !== undefined) {
    lines.push(`Estimated reading time: ${statistics.readingTimeMinutes.toLocaleString()} min at ${statistics.wordsPerMinute} words/min`)
  }
  return lines.join('\n')
}

export function run(input: string, options: ToolOptions = {}): string {
  return formatStatistics(analyzeText(input, options))
}
