// Données fictives affichées par les écrans de départ.
// Elles ont la même forme que les réponses de l'API : à remplacer par de
// vrais appels.

import type { Customer, Quote, QuoteSummary } from '../api/types'

const customers: Customer[] = [
  {
    id: 7,
    first_name: 'Gaëlle',
    last_name: 'Kervella',
    email: 'gaelle.kervella@example.com',
    phone: '06 41 22 87 15',
    street: '18 quai des Bateliers',
    postal_code: '56100',
    city: 'Lorient',
  },
  {
    id: 12,
    first_name: 'Pascal',
    last_name: 'Imbert',
    email: 'pascal.imbert@example.com',
    phone: '06 73 10 54 92',
    street: '5 chemin de la Fontaine',
    postal_code: '38000',
    city: 'Grenoble',
  },
]

export const FIXTURE_QUOTES: Quote[] = [
  {
    id: 41,
    number: 'D-2026-0041',
    status: 'draft',
    customer: customers[0],
    issued_on: null,
    valid_until: null,
    lines: [
      {
        id: 301,
        product_id: 1,
        label: 'Isolation des combles perdus, ouate de cellulose',
        unit: 'm2',
        quantity: 64.5,
        unit_price_excl_tax: '28.00',
        vat_rate: '5.5',
        total_excl_tax: '1806.00',
        total_tax: '99.33',
        total_incl_tax: '1905.33',
      },
      {
        id: 302,
        product_id: 30,
        label: 'Frais de déplacement',
        unit: 'unit',
        quantity: 1,
        unit_price_excl_tax: '40.00',
        vat_rate: '20',
        total_excl_tax: '40.00',
        total_tax: '8.00',
        total_incl_tax: '48.00',
      },
    ],
    totals: { excl_tax: '1846.00', tax: '107.33', incl_tax: '1953.33' },
    created_at: '2026-11-03T09:12:00.000Z',
    updated_at: '2026-11-03T09:40:00.000Z',
    sent_at: null,
  },
  {
    id: 38,
    number: 'D-2026-0038',
    status: 'sent',
    customer: customers[1],
    issued_on: '2026-10-21',
    valid_until: '2026-11-20',
    lines: [
      {
        id: 288,
        product_id: 6,
        label: 'Pompe à chaleur air/eau 8 kW',
        unit: 'unit',
        quantity: 1,
        unit_price_excl_tax: '9800.00',
        vat_rate: '5.5',
        total_excl_tax: '9800.00',
        total_tax: '539.00',
        total_incl_tax: '10339.00',
      },
      {
        id: 289,
        product_id: 23,
        label: 'Pose et raccordement plomberie',
        unit: 'hour',
        quantity: 12,
        unit_price_excl_tax: '56.00',
        vat_rate: '10',
        total_excl_tax: '672.00',
        total_tax: '67.20',
        total_incl_tax: '739.20',
      },
    ],
    totals: { excl_tax: '10472.00', tax: '606.20', incl_tax: '11078.20' },
    created_at: '2026-10-20T14:02:00.000Z',
    updated_at: '2026-10-21T08:30:00.000Z',
    sent_at: '2026-10-21T08:30:00.000Z',
  },
  {
    id: 35,
    number: 'D-2026-0035',
    status: 'accepted',
    customer: customers[0],
    issued_on: '2026-10-02',
    valid_until: '2026-11-01',
    lines: [
      {
        id: 270,
        product_id: 13,
        label: 'Fenêtre bois double vitrage',
        unit: 'unit',
        quantity: 4,
        unit_price_excl_tax: '820.00',
        vat_rate: '5.5',
        total_excl_tax: '3280.00',
        total_tax: '180.40',
        total_incl_tax: '3460.40',
      },
    ],
    totals: { excl_tax: '3280.00', tax: '180.40', incl_tax: '3460.40' },
    created_at: '2026-10-01T10:00:00.000Z',
    updated_at: '2026-10-09T16:45:00.000Z',
    sent_at: '2026-10-02T09:00:00.000Z',
  },
]

export const FIXTURE_SUMMARIES: QuoteSummary[] = FIXTURE_QUOTES.map(
  ({ lines, customer, ...quote }) => ({
    ...quote,
    customer: {
      id: customer.id,
      first_name: customer.first_name,
      last_name: customer.last_name,
      city: customer.city,
    },
    line_count: lines.length,
  })
)
