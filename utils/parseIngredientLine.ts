/**
 * Reads a quantity off the front of a free-text ingredient line so the
 * recipe screen can show a temporary half or double batch.
 *
 * The saved string is unchanged. At 1× the original line is returned as
 * stored. A line with no leading quantity, or with a second amount still
 * in the name ("1 (14 oz) can"), is left as written.
 */

import { formatMeasurementAmount, parseMeasurementAmount } from "@/utils/measurementConvert"

const FRACTION_CHARS = "½⅓⅔¼¾⅙⅚⅛⅜⅝⅞"

const HEDGES = [
  "approximately",
  "approx.",
  "approx",
  "roughly",
  "about",
  "scant",
  "heaping",
  "heaped",
  "generous",
  "packed",
].sort((a, b) => b.length - a.length)

/** Display spellings. The longest alias that fits the line wins. */
const UNITS: readonly { singular: string; plural: string }[] = [
  { singular: "fluid ounce", plural: "fluid ounces" },
  { singular: "fl. oz.", plural: "fl. oz." },
  { singular: "fl oz", plural: "fl oz" },
  { singular: "teaspoon", plural: "teaspoons" },
  { singular: "tsp.", plural: "tsp." },
  { singular: "tsp", plural: "tsp" },
  { singular: "tablespoon", plural: "tablespoons" },
  { singular: "tbsp.", plural: "tbsp." },
  { singular: "tbsp", plural: "tbsp" },
  { singular: "tbs", plural: "tbs" },
  { singular: "millilitre", plural: "millilitres" },
  { singular: "milliliter", plural: "milliliters" },
  { singular: "ml", plural: "ml" },
  { singular: "litre", plural: "litres" },
  { singular: "liter", plural: "liters" },
  { singular: "l", plural: "l" },
  { singular: "stick", plural: "sticks" },
  { singular: "cup", plural: "cups" },
  { singular: "c.", plural: "c." },
  { singular: "c", plural: "c" },
  { singular: "pint", plural: "pints" },
  { singular: "pt", plural: "pt" },
  { singular: "quart", plural: "quarts" },
  { singular: "qt", plural: "qt" },
  { singular: "ounce", plural: "ounces" },
  { singular: "oz", plural: "oz" },
  { singular: "pound", plural: "pounds" },
  { singular: "lbs", plural: "lbs" },
  { singular: "lb", plural: "lb" },
  { singular: "kilogram", plural: "kilograms" },
  { singular: "kg", plural: "kg" },
  { singular: "gramme", plural: "grammes" },
  { singular: "gram", plural: "grams" },
  { singular: "g", plural: "g" },
  { singular: "pinch", plural: "pinches" },
  { singular: "dash", plural: "dashes" },
  { singular: "scoop", plural: "scoops" },
  { singular: "clove", plural: "cloves" },
  { singular: "can", plural: "cans" },
  { singular: "bunch", plural: "bunches" },
  { singular: "package", plural: "packages" },
  { singular: "pkg", plural: "pkg" },
  { singular: "sprig", plural: "sprigs" },
  { singular: "slice", plural: "slices" },
  { singular: "piece", plural: "pieces" },
  { singular: "head", plural: "heads" },
  { singular: "stalk", plural: "stalks" },
  { singular: "sheet", plural: "sheets" },
  { singular: "drop", plural: "drops" },
  { singular: "handful", plural: "handfuls" },
  { singular: "splash", plural: "splashes" },
  { singular: "cuillère à café", plural: "cuillères à café" },
  { singular: "cuillère à soupe", plural: "cuillères à soupe" },
  { singular: "c. à café", plural: "c. à café" },
  { singular: "c. à soupe", plural: "c. à soupe" },
  { singular: "tasse", plural: "tasses" },
  { singular: "pincée", plural: "pincées" },
  { singular: "gousse", plural: "gousses" },
  { singular: "밀리리터", plural: "밀리리터" },
  { singular: "작은술", plural: "작은술" },
  { singular: "큰술", plural: "큰술" },
  { singular: "그램", plural: "그램" },
  { singular: "컵", plural: "컵" },
  { singular: "꼬집", plural: "꼬집" },
]

const AMOUNT_PATTERNS: readonly RegExp[] = [
  /^\d+\s+\d+\s*[/⁄]\s*\d+/,
  new RegExp(`^\\d+\\s*[${FRACTION_CHARS}]`),
  new RegExp(`^[${FRACTION_CHARS}]`),
  /^\d+\s*[/⁄]\s*\d+/,
  /^(?:\d+(?:[.,]\d+)?|\.\d+)/,
]

type UnitForm = { singular: string; plural: string }

type ParsedLine = {
  leadingHedge: string | null
  quantity: number
  quantityEnd: number | null
  separator: string
  middleHedge: string | null
  unit: UnitForm | null
  name: string
}

function isLetter(character: string): boolean {
  return character !== "" && /\p{L}/u.test(character)
}

function matchesAtStart(input: string, alias: string): boolean {
  if (input.length < alias.length) return false
  if (input.slice(0, alias.length).toLowerCase() !== alias.toLowerCase()) return false
  return !isLetter(input.charAt(alias.length))
}

function takeHedge(input: string): number {
  for (const hedge of HEDGES) {
    if (matchesAtStart(input, hedge)) return hedge.length
  }
  return 0
}

function takeUnit(input: string): (UnitForm & { length: number }) | null {
  let best: (UnitForm & { length: number }) | null = null
  for (const unit of UNITS) {
    const aliases = unit.singular === unit.plural ? [unit.singular] : [unit.singular, unit.plural]
    for (const alias of aliases) {
      if (!matchesAtStart(input, alias)) continue
      if (!best || alias.length > best.length) best = { ...unit, length: alias.length }
    }
  }
  return best
}

function takeSingleAmount(input: string): { value: number; length: number } | null {
  for (const pattern of AMOUNT_PATTERNS) {
    const match = pattern.exec(input)
    if (!match) continue
    const value = parseMeasurementAmount(match[0])
    if (value == null) continue
    return { value, length: match[0].length }
  }
  return null
}

function rangeSeparator(raw: string): string {
  if (/\bto\b/i.test(raw)) return " to "
  if (raw.includes("–")) return "–"
  if (raw.includes("—")) return "—"
  return "-"
}

type AmountMatch = {
  quantity: number
  quantityEnd: number | null
  separator: string
  length: number
}

/** "1-inch" is a size, so the line is not a quantity we should multiply. */
function takeAmount(input: string): AmountMatch | "size" | null {
  const first = takeSingleAmount(input)
  if (!first) return null

  const after = input.slice(first.length)
  const range = /^(?:\s*[-–—]\s*|\s+to\s+)/i.exec(after)
  if (range) {
    const second = takeSingleAmount(after.slice(range[0].length))
    if (second) {
      return {
        quantity: first.value,
        quantityEnd: second.value,
        separator: rangeSeparator(range[0]),
        length: first.length + range[0].length + second.length,
      }
    }
    if (/^\s*[-–—]\s*\p{L}/u.test(after)) return "size"
  }

  return {
    quantity: first.value,
    quantityEnd: null,
    separator: "",
    length: first.length,
  }
}

function takeArticle(input: string): number {
  const match = /^(?:a|an)(?!\p{L})/iu.exec(input)
  return match ? match[0].length : 0
}

function startsWithQuantity(input: string): boolean {
  if (takeSingleAmount(input)) return true
  const articleLength = takeArticle(input)
  if (articleLength === 0) return false
  let rest = input.slice(articleLength).trimStart()
  const hedgeLength = takeHedge(rest)
  if (hedgeLength > 0) rest = rest.slice(hedgeLength).trimStart()
  return takeUnit(rest) != null
}

function containsNumber(input: string): boolean {
  return /\d/u.test(input) || new RegExp(`[${FRACTION_CHARS}]`).test(input)
}

function parseIngredientLine(line: string): ParsedLine | null {
  let rest = line.trim()
  if (!rest) return null

  let leadingHedge: string | null = null
  const leadingHedgeLength = takeHedge(rest)
  if (leadingHedgeLength > 0) {
    const afterHedge = rest.slice(leadingHedgeLength).trimStart()
    if (startsWithQuantity(afterHedge)) {
      leadingHedge = rest.slice(0, leadingHedgeLength)
      rest = afterHedge
    }
  }

  let quantity: number
  let quantityEnd: number | null = null
  let separator = ""

  const articleLength = takeArticle(rest)
  const afterArticle = articleLength > 0 ? rest.slice(articleLength).trimStart() : rest
  const articleIsQuantity =
    articleLength > 0 &&
    (() => {
      let probe = afterArticle
      const hedgeLength = takeHedge(probe)
      if (hedgeLength > 0) probe = probe.slice(hedgeLength).trimStart()
      return takeUnit(probe) != null
    })()

  if (articleIsQuantity) {
    quantity = 1
    rest = afterArticle
  } else {
    const amount = takeAmount(rest)
    if (amount == null || amount === "size") return null
    quantity = amount.quantity
    quantityEnd = amount.quantityEnd
    separator = amount.separator
    rest = rest.slice(amount.length).trimStart()
  }

  let middleHedge: string | null = null
  const middleHedgeLength = takeHedge(rest)
  if (middleHedgeLength > 0) {
    const afterHedge = rest.slice(middleHedgeLength).trimStart()
    if (takeUnit(afterHedge)) {
      middleHedge = rest.slice(0, middleHedgeLength)
      rest = afterHedge
    }
  }

  const unit = takeUnit(rest)
  if (unit) rest = rest.slice(unit.length).trimStart()

  if (containsNumber(rest)) return null
  if (/^to taste\b/i.test(rest)) return null

  return {
    leadingHedge,
    quantity,
    quantityEnd,
    separator,
    middleHedge,
    unit: unit ? { singular: unit.singular, plural: unit.plural } : null,
    name: rest,
  }
}

function joinName(head: string, name: string): string {
  if (!name) return head
  if (/^[.,;:]/.test(name)) return `${head}${name}`
  return `${head} ${name}`
}

function formatParsed(parsed: ParsedLine, factor: number): string | null {
  const start = parsed.quantity * factor
  const end = parsed.quantityEnd == null ? null : parsed.quantityEnd * factor
  const startText = formatMeasurementAmount(start)
  if (!startText) return null

  let amountText = startText
  if (end != null) {
    const endText = formatMeasurementAmount(end)
    if (!endText) return null
    amountText = `${startText}${parsed.separator}${endText}`
  }

  const plural = (end == null ? start : Math.max(start, end)) > 1
  const unitText = parsed.unit ? (plural ? parsed.unit.plural : parsed.unit.singular) : null
  const head = [parsed.leadingHedge, amountText, parsed.middleHedge, unitText]
    .filter((part): part is string => !!part)
    .join(" ")

  return joinName(head, parsed.name)
}

export function scaleIngredientLine(line: string, factor: number): string {
  if (!(factor > 0) || !Number.isFinite(factor) || factor === 1) return line
  const parsed = parseIngredientLine(line)
  if (!parsed) return line
  return formatParsed(parsed, factor) ?? line
}
