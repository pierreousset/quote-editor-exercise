import type {
  ApiErrorCode,
  ApiErrorDetail,
  CreateQuoteInput,
  Customer,
  ListCustomersParams,
  ListProductsParams,
  ListQuotesParams,
  Page,
  Product,
  Quote,
  QuoteSummary,
  UpdateQuoteInput,
} from './types'

export class ApiError extends Error {
  readonly status: number
  readonly code: ApiErrorCode
  readonly details: ApiErrorDetail[]

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    details: ApiErrorDetail[] = []
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

type Query = Record<string, string | number | string[] | undefined>

const toSearchParams = (query: Query = {}) => {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === '') continue
    params.set(key, Array.isArray(value) ? value.join(',') : String(value))
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

export interface ApiClientOptions {
  baseUrl: string
  token: string
}

export const createApiClient = ({ baseUrl, token }: ApiClientOptions) => {
  const request = async <T>(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path: string,
    { query, body }: { query?: Query; body?: unknown } = {}
  ): Promise<T> => {
    const response = await fetch(`${baseUrl}${path}${toSearchParams(query)}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })

    if (response.status === 204) return undefined as T

    const payload = await response.json().catch(() => null)
    if (!response.ok) {
      const error = payload?.error
      throw new ApiError(
        response.status,
        error?.code ?? 'internal_error',
        error?.message ?? `Request failed with status ${response.status}`,
        error?.details
      )
    }
    return payload as T
  }

  return {
    listQuotes: (params: ListQuotesParams = {}) =>
      request<Page<QuoteSummary>>('GET', '/quotes', { query: { ...params } }),
    getQuote: (id: number) => request<Quote>('GET', `/quotes/${id}`),
    createQuote: (input: CreateQuoteInput) =>
      request<Quote>('POST', '/quotes', { body: input }),
    updateQuote: (id: number, input: UpdateQuoteInput) =>
      request<Quote>('PATCH', `/quotes/${id}`, { body: input }),
    deleteQuote: (id: number) => request<void>('DELETE', `/quotes/${id}`),
    sendQuote: (id: number) => request<Quote>('POST', `/quotes/${id}/send`),
    acceptQuote: (id: number) => request<Quote>('POST', `/quotes/${id}/accept`),
    declineQuote: (id: number) =>
      request<Quote>('POST', `/quotes/${id}/decline`),

    listCustomers: (params: ListCustomersParams = {}) =>
      request<Page<Customer>>('GET', '/customers', { query: { ...params } }),
    getCustomer: (id: number) => request<Customer>('GET', `/customers/${id}`),

    listProducts: (params: ListProductsParams = {}) =>
      request<Page<Product>>('GET', '/products', { query: { ...params } }),
  }
}

export type ApiClient = ReturnType<typeof createApiClient>
