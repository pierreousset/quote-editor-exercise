// Règles métier des devis : validation des écritures et cycle de vie.
//
//   draft ──send──▶ sent ──accept──▶ accepted
//                        └─decline─▶ declined
//
// Seul un brouillon peut être modifié ou supprimé.

import {
  ApiError,
  notFound,
  validationFailed,
  type ErrorDetail,
} from './http.ts'
import { buildLine, totalsOf, withQuantity } from './money.ts'
import type { Database, QuoteLine, StoredQuote } from './types.ts'

const DAY = 24 * 60 * 60 * 1000
const today = () => new Date().toISOString().slice(0, 10)
const addDays = (date: string, days: number) =>
  new Date(new Date(`${date}T00:00:00Z`).getTime() + days * DAY)
    .toISOString()
    .slice(0, 10)

const isDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false
  const date = new Date(`${value}T00:00:00Z`)
  // Refuse aussi les dates impossibles comme 2026-02-30.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

const isQuantity = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value > 0 &&
  value <= 10000 &&
  Math.round(value * 100) === value * 100

interface LineInput {
  id?: number
  product_id?: number
  quantity?: number
}

interface QuoteInput {
  customer_id?: number
  issued_on?: string | null
  valid_until?: string | null
  lines?: LineInput[]
}

// Vérifie la forme du corps et renvoie toutes les erreurs d'un coup, pour
// que l'interface puisse les afficher à côté de chaque champ.
const parseQuoteInput = (
  db: Database,
  body: Record<string, unknown>,
  { requireCustomer }: { requireCustomer: boolean }
): QuoteInput => {
  const details: ErrorDetail[] = []
  const input: QuoteInput = {}

  if ('customer_id' in body || requireCustomer) {
    const id = body.customer_id
    if (id === undefined || id === null) {
      details.push({ field: 'customer_id', message: 'Customer is required' })
    } else if (!db.customers.some((customer) => customer.id === id)) {
      details.push({
        field: 'customer_id',
        message: `Customer ${String(id)} does not exist`,
      })
    } else {
      input.customer_id = id as number
    }
  }

  for (const field of ['issued_on', 'valid_until'] as const) {
    if (!(field in body)) continue
    const value = body[field]
    if (value !== null && !isDate(value)) {
      details.push({
        field,
        message: 'Must be a date formatted as YYYY-MM-DD, or null',
      })
    } else {
      input[field] = value as string | null
    }
  }

  if ('lines' in body) {
    if (!Array.isArray(body.lines)) {
      details.push({ field: 'lines', message: 'Must be an array' })
    } else {
      input.lines = body.lines.map((raw: unknown, index: number) => {
        const line = (raw && typeof raw === 'object' ? raw : {}) as Record<
          string,
          unknown
        >
        const prefix = `lines[${index}]`
        if (line.id !== undefined && typeof line.id !== 'number') {
          details.push({ field: `${prefix}.id`, message: 'Must be a number' })
        }
        if (line.id === undefined && line.product_id === undefined) {
          details.push({
            field: `${prefix}.product_id`,
            message: 'Product is required',
          })
        }
        if (
          line.product_id !== undefined &&
          !db.products.some((product) => product.id === line.product_id)
        ) {
          details.push({
            field: `${prefix}.product_id`,
            message: `Product ${String(line.product_id)} does not exist`,
          })
        }
        if (line.id === undefined && line.quantity === undefined) {
          details.push({
            field: `${prefix}.quantity`,
            message: 'Quantity is required',
          })
        } else if (line.quantity !== undefined && !isQuantity(line.quantity)) {
          details.push({
            field: `${prefix}.quantity`,
            message:
              'Must be greater than 0, at most 10000, with up to 2 decimals',
          })
        }
        return line as LineInput
      })
    }
  }

  if (details.length > 0) throw validationFailed(details)
  return input
}

const checkDateOrder = (issuedOn: string | null, validUntil: string | null) => {
  if (issuedOn && validUntil && validUntil < issuedOn) {
    throw validationFailed([
      { field: 'valid_until', message: 'Must be on or after issued_on' },
    ])
  }
}

const findProduct = (db: Database, id: number) =>
  db.products.find((product) => product.id === id)!

export const findQuote = (db: Database, id: number) => {
  const quote = db.quotes.find((candidate) => candidate.id === id)
  if (!quote) throw notFound(`Quote ${id} not found`)
  return quote
}

const assertDraft = (quote: StoredQuote) => {
  if (quote.status !== 'draft') {
    throw new ApiError(
      409,
      'quote_locked',
      `Quote ${quote.number} is ${quote.status} and can no longer be changed`
    )
  }
}

export const createQuote = (
  db: Database,
  body: Record<string, unknown>
): StoredQuote => {
  const input = parseQuoteInput(db, body, { requireCustomer: true })
  checkDateOrder(input.issued_on ?? null, input.valid_until ?? null)
  for (const [index, line] of (input.lines ?? []).entries()) {
    if (line.id !== undefined) {
      throw validationFailed([
        {
          field: `lines[${index}].id`,
          message: 'A new quote cannot reference existing lines',
        },
      ])
    }
  }

  const id = db.nextQuoteId++
  const lines = (input.lines ?? []).map((line) =>
    buildLine(
      db.nextLineId++,
      findProduct(db, line.product_id!),
      line.quantity!
    )
  )
  const now = new Date().toISOString()
  return {
    id,
    number: `D-${now.slice(0, 4)}-${String(id).padStart(4, '0')}`,
    status: 'draft',
    customer_id: input.customer_id!,
    issued_on: input.issued_on ?? null,
    valid_until: input.valid_until ?? null,
    lines,
    totals: totalsOf(lines),
    created_at: now,
    updated_at: now,
    sent_at: null,
  }
}

// `lines` remplace toute la liste : une ligne absente est supprimée, une
// ligne sans `id` est ajoutée, une ligne avec `id` est mise à jour.
export const updateQuote = (
  db: Database,
  quote: StoredQuote,
  body: Record<string, unknown>
) => {
  assertDraft(quote)
  const input = parseQuoteInput(db, body, { requireCustomer: false })
  const issuedOn = 'issued_on' in input ? input.issued_on! : quote.issued_on
  const validUntil =
    'valid_until' in input ? input.valid_until! : quote.valid_until
  checkDateOrder(issuedOn ?? null, validUntil ?? null)

  let lines = quote.lines
  if (input.lines) {
    const seen = new Set<number>()
    const details: ErrorDetail[] = []
    input.lines.forEach((line, index) => {
      if (line.id === undefined) return
      if (seen.has(line.id)) {
        details.push({
          field: `lines[${index}].id`,
          message: `Line ${line.id} appears twice`,
        })
      } else if (!quote.lines.some((existing) => existing.id === line.id)) {
        details.push({
          field: `lines[${index}].id`,
          message: `Line ${line.id} does not belong to quote ${quote.number}`,
        })
      }
      seen.add(line.id)
    })
    if (details.length > 0) throw validationFailed(details)

    lines = input.lines.map((line): QuoteLine => {
      const existing = quote.lines.find((candidate) => candidate.id === line.id)
      if (!existing) {
        return buildLine(
          db.nextLineId++,
          findProduct(db, line.product_id!),
          line.quantity!
        )
      }
      const quantity = line.quantity ?? existing.quantity
      if (
        line.product_id !== undefined &&
        line.product_id !== existing.product_id
      ) {
        return buildLine(
          existing.id,
          findProduct(db, line.product_id),
          quantity
        )
      }
      return quantity === existing.quantity
        ? existing
        : withQuantity(existing, quantity)
    })
  }

  if (input.customer_id !== undefined) quote.customer_id = input.customer_id
  quote.issued_on = issuedOn
  quote.valid_until = validUntil
  quote.lines = lines
  quote.totals = totalsOf(lines)
  quote.updated_at = new Date().toISOString()
}

export const deleteQuote = (db: Database, quote: StoredQuote) => {
  assertDraft(quote)
  db.quotes = db.quotes.filter((candidate) => candidate.id !== quote.id)
}

export const sendQuote = (quote: StoredQuote) => {
  if (quote.status !== 'draft') {
    throw new ApiError(
      409,
      'invalid_transition',
      `Only a draft can be sent, this quote is ${quote.status}`
    )
  }
  if (quote.lines.length === 0) {
    throw validationFailed([
      { field: 'lines', message: 'A quote needs at least one line to be sent' },
    ])
  }
  const issuedOn = quote.issued_on ?? today()
  const now = new Date().toISOString()
  quote.status = 'sent'
  quote.issued_on = issuedOn
  quote.valid_until = quote.valid_until ?? addDays(issuedOn, 30)
  quote.sent_at = now
  quote.updated_at = now
}

export const answerQuote = (
  quote: StoredQuote,
  answer: 'accepted' | 'declined'
) => {
  if (quote.status !== 'sent') {
    throw new ApiError(
      409,
      'invalid_transition',
      `Only a sent quote can be ${answer}, this quote is ${quote.status}`
    )
  }
  quote.status = answer
  quote.updated_at = new Date().toISOString()
}
