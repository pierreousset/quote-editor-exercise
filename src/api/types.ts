// Contrat de l'API locale (voir README, section « L'API »).
// Montants : chaînes décimales ("1234.50"). Dates : "YYYY-MM-DD".
// Horodatages : chaînes ISO 8601.

export type Unit = 'unit' | 'm2' | 'hour' | 'day'
export type VatRate = '5.5' | '10' | '20'
export type ProductCategory =
  | 'insulation'
  | 'heating'
  | 'joinery'
  | 'ventilation'
  | 'solar'
  | 'labour'
  | 'services'
export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'declined'

export interface Customer {
  id: number
  first_name: string
  last_name: string
  email: string
  phone: string
  street: string
  postal_code: string
  city: string
}

export interface Product {
  id: number
  name: string
  category: ProductCategory
  unit: Unit
  unit_price_excl_tax: string
  vat_rate: VatRate
}

export interface QuoteLine {
  id: number
  product_id: number
  label: string
  unit: Unit
  quantity: number
  unit_price_excl_tax: string
  vat_rate: VatRate
  total_excl_tax: string
  total_tax: string
  total_incl_tax: string
}

export interface QuoteTotals {
  excl_tax: string
  tax: string
  incl_tax: string
}

interface QuoteBase {
  id: number
  number: string
  status: QuoteStatus
  issued_on: string | null
  valid_until: string | null
  totals: QuoteTotals
  created_at: string
  updated_at: string
  sent_at: string | null
}

// Élément de GET /quotes : client résumé, lignes non incluses.
export interface QuoteSummary extends QuoteBase {
  customer: Pick<Customer, 'id' | 'first_name' | 'last_name' | 'city'>
  line_count: number
}

// Réponse de GET /quotes/:id et des écritures.
export interface Quote extends QuoteBase {
  customer: Customer
  lines: QuoteLine[]
}

export interface PageMeta {
  page: number
  per_page: number
  total_items: number
  total_pages: number
}

export interface Page<T> {
  data: T[]
  meta: PageMeta
}

export interface PageParams {
  page?: number
  per_page?: number
}

export type QuoteSort =
  | 'number'
  | 'status'
  | 'customer'
  | 'issued_on'
  | 'valid_until'
  | 'total'
  | 'created_at'

export interface ListQuotesParams extends PageParams {
  status?: QuoteStatus[]
  customer_id?: number
  search?: string
  // Préfixer par « - » pour un tri décroissant, par exemple « -total ».
  sort?: QuoteSort | `-${QuoteSort}`
}

export interface ListCustomersParams extends PageParams {
  search?: string
}

export interface ListProductsParams extends PageParams {
  search?: string
  category?: ProductCategory
}

export interface QuoteLineInput {
  // Absent : nouvelle ligne. Présent : ligne existante à conserver ou modifier.
  id?: number
  product_id?: number
  quantity?: number
}

export interface CreateQuoteInput {
  customer_id: number
  issued_on?: string | null
  valid_until?: string | null
  lines?: Omit<QuoteLineInput, 'id'>[]
}

// `lines` remplace toute la liste : une ligne absente est supprimée.
export interface UpdateQuoteInput {
  customer_id?: number
  issued_on?: string | null
  valid_until?: string | null
  lines?: QuoteLineInput[]
}

export type ApiErrorCode =
  | 'bad_request'
  | 'unauthorized'
  | 'not_found'
  | 'validation_failed'
  | 'invalid_transition'
  | 'quote_locked'
  | 'internal_error'

export interface ApiErrorDetail {
  // Chemin du champ en cause, par exemple « customer_id » ou « lines[2].quantity ».
  field: string
  message: string
}
