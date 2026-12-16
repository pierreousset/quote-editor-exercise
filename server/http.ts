// Petits utilitaires HTTP partagés par les routes.

import type { IncomingMessage, ServerResponse } from 'node:http'

export interface ErrorDetail {
  field: string
  message: string
}

export type ErrorCode =
  | 'bad_request'
  | 'unauthorized'
  | 'not_found'
  | 'validation_failed'
  | 'invalid_transition'
  | 'quote_locked'
  | 'internal_error'

export class ApiError extends Error {
  status: number
  code: ErrorCode
  details?: ErrorDetail[]

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    details?: ErrorDetail[]
  ) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

export const notFound = (message: string) =>
  new ApiError(404, 'not_found', message)

export const validationFailed = (details: ErrorDetail[]) =>
  new ApiError(422, 'validation_failed', 'Some fields are invalid', details)

export const sendJson = (
  res: ServerResponse,
  status: number,
  body?: unknown
) => {
  if (body === undefined) {
    res.writeHead(status)
    res.end()
    return
  }
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

export const sendError = (res: ServerResponse, error: ApiError) =>
  sendJson(res, error.status, {
    error: {
      code: error.code,
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
    },
  })

export const readBody = async (
  req: IncomingMessage
): Promise<Record<string, unknown>> => {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  if (chunks.length === 0) return {}
  let body: unknown
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new ApiError(400, 'bad_request', 'The request body is not valid JSON')
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(
      400,
      'bad_request',
      'The request body must be a JSON object'
    )
  }
  return body as Record<string, unknown>
}

export const paginate = <T>(items: T[], params: URLSearchParams) => {
  const read = (name: string, fallback: number) => {
    const raw = params.get(name)
    if (raw === null || raw === '') return fallback
    const value = Number(raw)
    if (!Number.isInteger(value) || value < 1) {
      throw new ApiError(
        400,
        'bad_request',
        `${name} must be a positive integer`
      )
    }
    return value
  }
  const page = read('page', 1)
  const perPage = Math.min(read('per_page', 20), 100)
  return {
    data: items.slice((page - 1) * perPage, page * perPage),
    meta: {
      page,
      per_page: perPage,
      total_items: items.length,
      total_pages: Math.ceil(items.length / perPage),
    },
  }
}

// Recherche insensible à la casse et aux accents : « main oeuvre » trouve
// « Main d’œuvre », « elodie » trouve « Élodie ».
const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[’'-]/g, ' ')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')

export const matchesSearch = (search: string | null, ...fields: string[]) => {
  if (!search) return true
  const haystack = normalize(fields.join(' '))
  return normalize(search)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}

export const simulateLatency = (setting: string) => {
  const [min, max = min] = setting.split('-').map(Number)
  const ms = min + Math.random() * (max - min)
  return new Promise((resolve) => setTimeout(resolve, ms))
}
