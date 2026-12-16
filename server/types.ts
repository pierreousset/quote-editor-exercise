// Modèle de données de l'API locale.
// Les montants sont des chaînes décimales ("1234.50") ; les dates, des
// chaînes "YYYY-MM-DD" ; les horodatages, des chaînes ISO 8601.

export type Unit = 'unit' | 'm2' | 'hour' | 'day'
export type VatRate = '5.5' | '10' | '20'
export type Category =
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
  category: Category
  unit: Unit
  unit_price_excl_tax: string
  vat_rate: VatRate
}

// Une ligne copie le libellé, l'unité, le prix et la TVA du produit au
// moment où elle est créée : changer le catalogue ne modifie pas un devis.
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

export interface Totals {
  excl_tax: string
  tax: string
  incl_tax: string
}

export interface StoredQuote {
  id: number
  number: string
  status: QuoteStatus
  customer_id: number
  issued_on: string | null
  valid_until: string | null
  lines: QuoteLine[]
  totals: Totals
  created_at: string
  updated_at: string
  sent_at: string | null
}

export interface Database {
  customers: Customer[]
  products: Product[]
  quotes: StoredQuote[]
  nextQuoteId: number
  nextLineId: number
}
