import dayjs from 'dayjs'
import 'dayjs/locale/fr'
import type { QuoteStatus, Unit } from '../api/types'

dayjs.locale('fr')

const euros = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
})
const decimals = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })

// "1234.5" → « 1 234,50 € »
export const formatMoney = (amount: string | number) =>
  euros.format(Number(amount))

// "2026-03-09" → « 9 mars 2026 » ; null → « — »
export const formatDate = (date: string | null) =>
  date ? dayjs(date).format('D MMM YYYY') : '—'

export const UNIT_LABELS: Record<Unit, string> = {
  unit: 'u.',
  m2: 'm²',
  hour: 'h',
  day: 'j',
}

// 42.5, 'm2' → « 42,5 m² »
export const formatQuantity = (quantity: number, unit: Unit) =>
  `${decimals.format(quantity)} ${UNIT_LABELS[unit]}`

export const formatVatRate = (rate: string) =>
  `${decimals.format(Number(rate))} %`

export const STATUS_LABELS: Record<QuoteStatus, string> = {
  draft: 'Brouillon',
  sent: 'Envoyé',
  accepted: 'Accepté',
  declined: 'Refusé',
}
