// Calculs en centimes entiers pour éviter les erreurs d'arrondi.
// Règle d'arrondi : HT de la ligne arrondi au centime, puis TVA de la ligne
// arrondie au centime. Les totaux du devis sont la somme des lignes.

import type { Product, QuoteLine, Totals } from './types.ts'

export const toCents = (amount: string) => Math.round(Number(amount) * 100)
export const fromCents = (cents: number) => (cents / 100).toFixed(2)

export const buildLine = (
  id: number,
  source: Pick<
    Product,
    'id' | 'name' | 'unit' | 'unit_price_excl_tax' | 'vat_rate'
  >,
  quantity: number
): QuoteLine => {
  const exclTax = Math.round(toCents(source.unit_price_excl_tax) * quantity)
  const tax = Math.round((exclTax * Number(source.vat_rate)) / 100)
  return {
    id,
    product_id: source.id,
    label: source.name,
    unit: source.unit,
    quantity,
    unit_price_excl_tax: source.unit_price_excl_tax,
    vat_rate: source.vat_rate,
    total_excl_tax: fromCents(exclTax),
    total_tax: fromCents(tax),
    total_incl_tax: fromCents(exclTax + tax),
  }
}

// Recalcule une ligne existante avec une nouvelle quantité, en gardant le
// prix et la TVA qu'elle avait copiés à sa création.
export const withQuantity = (line: QuoteLine, quantity: number): QuoteLine =>
  buildLine(
    line.id,
    {
      id: line.product_id,
      name: line.label,
      unit: line.unit,
      unit_price_excl_tax: line.unit_price_excl_tax,
      vat_rate: line.vat_rate,
    },
    quantity
  )

export const totalsOf = (lines: QuoteLine[]): Totals => {
  const sum = (pick: (line: QuoteLine) => string) =>
    lines.reduce((total, line) => total + toCents(pick(line)), 0)
  return {
    excl_tax: fromCents(sum((line) => line.total_excl_tax)),
    tax: fromCents(sum((line) => line.total_tax)),
    incl_tax: fromCents(sum((line) => line.total_incl_tax)),
  }
}
