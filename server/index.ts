// API REST locale de l'exercice. Aucune dépendance : Node.js exécute ce
// fichier TypeScript directement.
//
//   yarn api          démarre l'API sur http://localhost:3001
//   yarn api:reset    remet les données dans leur état initial
//
// Variables d'environnement facultatives :
//   API_PORT      port d'écoute (3001)
//   API_TOKEN     jeton attendu dans « Authorization: Bearer … » (local-dev-token)
//   API_LATENCY   délai simulé en ms, fixe (« 300 ») ou aléatoire (« 150-600 ») ; « 0 » pour le couper

import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http'
import { loadDatabase, saveDatabase } from './db.ts'
import {
  ApiError,
  matchesSearch,
  notFound,
  paginate,
  readBody,
  sendError,
  sendJson,
  simulateLatency,
} from './http.ts'
import {
  answerQuote,
  createQuote,
  deleteQuote,
  findQuote,
  sendQuote,
  updateQuote,
} from './quotes.ts'
import type { Category, Customer, QuoteStatus, StoredQuote } from './types.ts'

const PORT = Number(process.env.API_PORT ?? 3001)
const TOKEN = process.env.API_TOKEN ?? 'local-dev-token'
const LATENCY = process.env.API_LATENCY ?? '150-600'

const db = loadDatabase()

// ---------------------------------------------------------------------------
// Représentations renvoyées au client

const customerOf = (quote: StoredQuote): Customer =>
  db.customers.find((customer) => customer.id === quote.customer_id)!

// Dans la liste, un devis est résumé : pas de lignes, seulement leur nombre.
const toSummary = (quote: StoredQuote) => {
  const { lines, customer_id, ...rest } = quote
  const customer = customerOf(quote)
  return {
    ...rest,
    customer: {
      id: customer.id,
      first_name: customer.first_name,
      last_name: customer.last_name,
      city: customer.city,
    },
    line_count: lines.length,
  }
}

const toDetail = (quote: StoredQuote) => {
  const { customer_id, ...rest } = quote
  return { ...rest, customer: customerOf(quote) }
}

// ---------------------------------------------------------------------------
// Liste des devis : filtres et tri

const STATUSES: QuoteStatus[] = ['draft', 'sent', 'accepted', 'declined']
const CATEGORIES: Category[] = [
  'insulation',
  'heating',
  'joinery',
  'ventilation',
  'solar',
  'labour',
  'services',
]

const SORTS: Record<string, (quote: StoredQuote) => string | number | null> = {
  number: (quote) => quote.number,
  status: (quote) => STATUSES.indexOf(quote.status),
  customer: (quote) => {
    const customer = customerOf(quote)
    return `${customer.last_name} ${customer.first_name}`.toLowerCase()
  },
  issued_on: (quote) => quote.issued_on,
  valid_until: (quote) => quote.valid_until,
  total: (quote) => Number(quote.totals.incl_tax),
  created_at: (quote) => quote.created_at,
}

const compareValues = (
  a: string | number | null,
  b: string | number | null
) => {
  if (a === b) return 0
  if (a === null) return 1 // les valeurs vides toujours à la fin
  if (b === null) return -1
  return a < b ? -1 : 1
}

const listQuotes = (params: URLSearchParams) => {
  let quotes = db.quotes

  const status = params.get('status')
  if (status) {
    const wanted = status.split(',')
    const unknown = wanted.filter(
      (value) => !STATUSES.includes(value as QuoteStatus)
    )
    if (unknown.length > 0) {
      throw new ApiError(
        400,
        'bad_request',
        `Unknown status: ${unknown.join(', ')}`
      )
    }
    quotes = quotes.filter((quote) => wanted.includes(quote.status))
  }

  const customerId = params.get('customer_id')
  if (customerId) {
    quotes = quotes.filter((quote) => quote.customer_id === Number(customerId))
  }

  const search = params.get('search')
  if (search) {
    quotes = quotes.filter((quote) => {
      const customer = customerOf(quote)
      return matchesSearch(
        search,
        quote.number,
        customer.first_name,
        customer.last_name
      )
    })
  }

  const sort = params.get('sort') ?? '-created_at'
  const descending = sort.startsWith('-')
  const key = sort.replace(/^-/, '')
  const valueOf = SORTS[key]
  if (!valueOf) {
    throw new ApiError(
      400,
      'bad_request',
      `Unknown sort: ${key}. Use one of ${Object.keys(SORTS).join(', ')}, optionally prefixed with -`
    )
  }
  const sorted = [...quotes].sort((a, b) => {
    const va = valueOf(a)
    const vb = valueOf(b)
    if (va === null || vb === null) return compareValues(va, vb)
    return compareValues(va, vb) * (descending ? -1 : 1) || b.id - a.id
  })

  const { data, meta } = paginate(sorted, params)
  return { data: data.map(toSummary), meta }
}

// ---------------------------------------------------------------------------
// Routage

const quoteRoute = /^\/quotes\/(\d+)(?:\/(send|accept|decline))?$/
const customerRoute = /^\/customers\/(\d+)$/

const handle = async (req: IncomingMessage, res: ServerResponse, url: URL) => {
  const method = req.method ?? 'GET'
  const { pathname, searchParams: params } = url

  if (pathname === '/customers' && method === 'GET') {
    const search = params.get('search')
    const customers = db.customers.filter((customer) =>
      matchesSearch(
        search,
        customer.first_name,
        customer.last_name,
        customer.city,
        customer.email
      )
    )
    return sendJson(res, 200, paginate(customers, params))
  }

  const customerMatch = pathname.match(customerRoute)
  if (customerMatch && method === 'GET') {
    const customer = db.customers.find(
      (candidate) => candidate.id === Number(customerMatch[1])
    )
    if (!customer) throw notFound(`Customer ${customerMatch[1]} not found`)
    return sendJson(res, 200, customer)
  }

  if (pathname === '/products' && method === 'GET') {
    const search = params.get('search')
    const category = params.get('category')
    if (category && !CATEGORIES.includes(category as Category)) {
      throw new ApiError(400, 'bad_request', `Unknown category: ${category}`)
    }
    const products = db.products.filter(
      (product) =>
        (!category || product.category === category) &&
        matchesSearch(search, product.name)
    )
    return sendJson(res, 200, paginate(products, params))
  }

  if (pathname === '/quotes') {
    if (method === 'GET') return sendJson(res, 200, listQuotes(params))
    if (method === 'POST') {
      const quote = createQuote(db, await readBody(req))
      db.quotes.push(quote)
      saveDatabase(db)
      return sendJson(res, 201, toDetail(quote))
    }
  }

  const quoteMatch = pathname.match(quoteRoute)
  if (quoteMatch) {
    const quote = findQuote(db, Number(quoteMatch[1]))
    const action = quoteMatch[2]

    if (!action && method === 'GET') return sendJson(res, 200, toDetail(quote))

    if (!action && method === 'PATCH') {
      const body = await readBody(req)
      // On modifie une copie : si la validation échoue, rien n'est enregistré.
      const draft = structuredClone(quote)
      const nextLineId = db.nextLineId
      try {
        updateQuote(db, draft, body)
      } catch (error) {
        db.nextLineId = nextLineId
        throw error
      }
      Object.assign(quote, draft)
      saveDatabase(db)
      return sendJson(res, 200, toDetail(quote))
    }

    if (!action && method === 'DELETE') {
      deleteQuote(db, quote)
      saveDatabase(db)
      return sendJson(res, 204)
    }

    if (action && method === 'POST') {
      if (action === 'send') sendQuote(quote)
      else answerQuote(quote, action === 'accept' ? 'accepted' : 'declined')
      saveDatabase(db)
      return sendJson(res, 200, toDetail(quote))
    }
  }

  throw notFound(`No route for ${method} ${pathname}`)
}

const server = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader(
    'Access-Control-Allow-Methods',
    'GET, POST, PATCH, DELETE, OPTIONS'
  )
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type')

  const url = new URL(req.url ?? '/', 'http://localhost')
  const started = Date.now()
  res.on('finish', () => {
    console.log(
      `${req.method} ${url.pathname}${url.search} → ${res.statusCode} (${Date.now() - started} ms)`
    )
  })

  if (req.method === 'OPTIONS') return sendJson(res, 204)

  try {
    await simulateLatency(LATENCY)
    if (req.headers.authorization !== `Bearer ${TOKEN}`) {
      throw new ApiError(401, 'unauthorized', 'Missing or invalid bearer token')
    }
    await handle(req, res, url)
  } catch (error) {
    if (error instanceof ApiError) return sendError(res, error)
    console.error(error)
    sendError(
      res,
      new ApiError(500, 'internal_error', 'Unexpected server error')
    )
  }
})

server.listen(PORT, () => {
  console.log(`API locale prête sur http://localhost:${PORT}`)
  console.log(
    `  ${db.quotes.length} devis, ${db.customers.length} clients, ${db.products.length} produits`
  )
  console.log(`  En-tête attendu : Authorization: Bearer ${TOKEN}`)
})
