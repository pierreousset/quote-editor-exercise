import { ApiError, createApiClient } from './client'
import {
  apiUrl,
  http,
  HttpResponse,
  server,
  TEST_API_BASE_URL,
  TEST_API_TOKEN,
} from '../test/server'

const api = createApiClient({
  baseUrl: TEST_API_BASE_URL,
  token: TEST_API_TOKEN,
})

describe('api client', () => {
  it('sends the token and the query parameters', async () => {
    let received: Request | undefined
    server.use(
      http.get(apiUrl('/quotes'), ({ request }) => {
        received = request
        return HttpResponse.json({
          data: [],
          meta: { page: 2, per_page: 20, total_items: 0, total_pages: 0 },
        })
      })
    )

    const page = await api.listQuotes({
      page: 2,
      status: ['draft', 'sent'],
      sort: '-total',
    })

    expect(page.meta.page).toBe(2)
    expect(received?.headers.get('Authorization')).toBe(
      `Bearer ${TEST_API_TOKEN}`
    )
    const params = new URL(received!.url).searchParams
    expect(params.get('status')).toBe('draft,sent')
    expect(params.get('sort')).toBe('-total')
  })

  it('turns error responses into an ApiError with field details', async () => {
    server.use(
      http.post(apiUrl('/quotes'), () =>
        HttpResponse.json(
          {
            error: {
              code: 'validation_failed',
              message: 'Some fields are invalid',
              details: [
                { field: 'customer_id', message: 'Customer is required' },
              ],
            },
          },
          { status: 422 }
        )
      )
    )

    const error = await api
      .createQuote({ customer_id: 0 })
      .catch((caught) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 422,
      code: 'validation_failed',
      details: [{ field: 'customer_id', message: 'Customer is required' }],
    })
  })
})
