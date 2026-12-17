import type { ToolOptions } from '@/app/tools/types'

export const UNIT_GROUPS = {
  length: {
    label: 'Length',
    units: [
      { value: 'mm', label: 'Millimeters' }, { value: 'cm', label: 'Centimeters' }, { value: 'm', label: 'Meters' }, { value: 'km', label: 'Kilometers' },
      { value: 'in', label: 'Inches' }, { value: 'ft', label: 'Feet' }, { value: 'yd', label: 'Yards' }, { value: 'mi', label: 'Miles' },
    ],
  },
  mass: {
    label: 'Mass',
    units: [
      { value: 'mg', label: 'Milligrams' }, { value: 'g', label: 'Grams' }, { value: 'kg', label: 'Kilograms' }, { value: 'oz', label: 'Ounces' }, { value: 'lb', label: 'Pounds' },
    ],
  },
  volume: {
    label: 'Volume',
    units: [
      { value: 'ml', label: 'Milliliters' }, { value: 'l', label: 'Liters' }, { value: 'm3', label: 'Cubic meters' }, { value: 'gal', label: 'US gallons' },
    ],
  },
  area: {
    label: 'Area',
    units: [
      { value: 'mm2', label: 'Square millimeters' }, { value: 'cm2', label: 'Square centimeters' }, { value: 'm2', label: 'Square meters' },
      { value: 'km2', label: 'Square kilometers' }, { value: 'ft2', label: 'Square feet' }, { value: 'acre', label: 'Acres' },
    ],
  },
  time: {
    label: 'Time',
    units: [
      { value: 'ms', label: 'Milliseconds' }, { value: 's', label: 'Seconds' }, { value: 'min', label: 'Minutes' }, { value: 'h', label: 'Hours' }, { value: 'day', label: 'Days' },
    ],
  },
  temperature: {
    label: 'Temperature',
    units: [
      { value: 'C', label: 'Celsius' }, { value: 'F', label: 'Fahrenheit' }, { value: 'K', label: 'Kelvin' },
    ],
  },
} as const

export type UnitDimension = keyof typeof UNIT_GROUPS
export type ConversionAllResult = {
  input: number
  from: string
  dimension: UnitDimension
  results: Array<{ unit: string; label: string; result: number }>
}

type Unit = { dimension: Exclude<UnitDimension, 'temperature'>; factor: number }
const UNITS: Record<string, Unit> = {
  mm: { dimension: 'length', factor: 0.001 }, cm: { dimension: 'length', factor: 0.01 }, m: { dimension: 'length', factor: 1 }, km: { dimension: 'length', factor: 1000 },
  in: { dimension: 'length', factor: 0.0254 }, ft: { dimension: 'length', factor: 0.3048 }, yd: { dimension: 'length', factor: 0.9144 }, mi: { dimension: 'length', factor: 1609.344 },
  mg: { dimension: 'mass', factor: 0.000001 }, g: { dimension: 'mass', factor: 0.001 }, kg: { dimension: 'mass', factor: 1 }, oz: { dimension: 'mass', factor: 0.028349523125 }, lb: { dimension: 'mass', factor: 0.45359237 },
  ml: { dimension: 'volume', factor: 0.001 }, l: { dimension: 'volume', factor: 1 }, m3: { dimension: 'volume', factor: 1000 }, gal: { dimension: 'volume', factor: 3.785411784 },
  mm2: { dimension: 'area', factor: 0.000001 }, cm2: { dimension: 'area', factor: 0.0001 }, m2: { dimension: 'area', factor: 1 }, km2: { dimension: 'area', factor: 1_000_000 }, ft2: { dimension: 'area', factor: 0.09290304 }, acre: { dimension: 'area', factor: 4046.8564224 },
  ms: { dimension: 'time', factor: 0.001 }, s: { dimension: 'time', factor: 1 }, min: { dimension: 'time', factor: 60 }, h: { dimension: 'time', factor: 3600 }, day: { dimension: 'time', factor: 86400 },
}
const TEMPERATURES = new Set(['C', 'F', 'K'])
const BIGINT_TEN = BigInt(10)

function precisionOption(value: string | undefined): number {
  if (value === undefined) return 4
  if (typeof value !== 'string' || !/^\d+$/.test(value)) throw new Error('precision must be a whole number from 0 to 12.')
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 12) throw new Error('precision must be a whole number from 0 to 12.')
  return parsed
}

/** Round the number's shortest decimal representation; ties are rounded away from zero. */
function roundToPrecision(value: number, precision: number): number {
  const negative = value < 0
  const [coefficientText, exponentText] = Math.abs(value).toString().toLowerCase().split('e')
  const exponent = Number(exponentText ?? '0')
  const [whole, fractional = ''] = coefficientText.split('.')
  const coefficient = BigInt(`${whole}${fractional}`)
  const shift = exponent - fractional.length + precision

  let roundedUnits: bigint
  if (shift >= 0) {
    roundedUnits = coefficient * BIGINT_TEN ** BigInt(shift)
  } else {
    const divisor = BIGINT_TEN ** BigInt(-shift)
    const quotient = coefficient / divisor
    const remainder = coefficient % divisor
    roundedUnits = quotient + (remainder * BigInt(2) >= divisor ? BigInt(1) : BigInt(0))
  }

  const digits = roundedUnits.toString().padStart(precision + 1, '0')
  const decimal = precision === 0 ? digits : `${digits.slice(0, -precision)}.${digits.slice(-precision)}`
  const rounded = Number(decimal)
  return negative ? -rounded : rounded
}

export function run(input: string, options: ToolOptions = {}): string {
  if (typeof input !== 'string' || input.length > 100) throw new Error('Input must be a number with no more than 100 characters.')
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(input.trim())) throw new Error('Input must be a finite decimal number.')
  const value = Number(input.trim())
  if (!Number.isFinite(value)) throw new Error('Input must be a finite decimal number.')
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('Options must be an object.')
  const unknown = Object.keys(options).find(key => !['from', 'to', 'precision'].includes(key))
  if (unknown) throw new Error(`Unknown option: ${unknown}.`)
  for (const [key, option] of Object.entries(options)) if (typeof option !== 'string') throw new Error(`${key} must be a string.`)

  const from = options.from ?? 'm'
  const to = options.to ?? 'km'
  const precision = precisionOption(options.precision)
  const isTemperatureFrom = TEMPERATURES.has(from)
  const isTemperatureTo = TEMPERATURES.has(to)
  if (isTemperatureFrom !== isTemperatureTo) throw new Error('The selected units belong to different dimensions.')

  let dimension: UnitDimension
  let result: number
  if (isTemperatureFrom && isTemperatureTo) {
    dimension = 'temperature'
    const kelvin = from === 'C' ? value + 273.15 : from === 'F' ? (value - 32) * 5 / 9 + 273.15 : value
    if (kelvin < 0) throw new Error('Temperature cannot be below absolute zero.')
    result = to === 'C' ? kelvin - 273.15 : to === 'F' ? (kelvin - 273.15) * 9 / 5 + 32 : kelvin
  } else {
    const source = UNITS[from]
    const destination = UNITS[to]
    if (!source || !destination) throw new Error('Unknown unit. See the supported units in the documentation.')
    if (source.dimension !== destination.dimension) throw new Error('The selected units belong to different dimensions.')
    dimension = source.dimension
    result = value * source.factor / destination.factor
  }
  if (!Number.isFinite(result)) throw new Error('Converted value is outside the supported numeric range.')
  const rounded = roundToPrecision(result, precision)
  return JSON.stringify({ input: value, from, to, dimension, result: Object.is(rounded, -0) ? 0 : rounded })
}

/** Return a same-dimension conversion to every supported unit, rounded only for each displayed result. */
export function convertAll(input: string, options: ToolOptions = {}): string {
  const from = options.from ?? 'm'
  const validation = JSON.parse(run(input, { ...options, from, to: from })) as { input: number; dimension: UnitDimension }
  const units = UNIT_GROUPS[validation.dimension].units
  const results = units.map(unit => {
    const converted = JSON.parse(run(input, { ...options, from, to: unit.value })) as { result: number }
    return { unit: unit.value, label: unit.label, result: converted.result }
  })
  return JSON.stringify({ input: validation.input, from, dimension: validation.dimension, results } satisfies ConversionAllResult)
}
