import {
  formatDate,
  formatMoney,
  formatQuantity,
  formatVatRate,
} from './format'

// Intl insère des espaces insécables : on les normalise pour comparer.
const plain = (text: string) => text.replace(/\s/g, ' ')

describe('format', () => {
  it('formats amounts as euros', () => {
    expect(plain(formatMoney('1234.5'))).toBe('1 234,50 €')
    expect(plain(formatMoney(0))).toBe('0,00 €')
  })

  it('formats dates in French and shows a dash when empty', () => {
    expect(formatDate('2026-03-09')).toBe('9 mars 2026')
    expect(formatDate(null)).toBe('—')
  })

  it('formats quantities with their unit', () => {
    expect(plain(formatQuantity(42.5, 'm2'))).toBe('42,5 m²')
    expect(plain(formatQuantity(3, 'hour'))).toBe('3 h')
  })

  it('formats VAT rates', () => {
    expect(plain(formatVatRate('5.5'))).toBe('5,5 %')
  })
})
