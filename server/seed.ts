// Jeu de données de départ, déterministe : chaque `yarn api:reset` redonne
// exactement les mêmes clients, produits et devis.

import { buildLine, totalsOf } from './money.ts'
import type {
  Category,
  Customer,
  Database,
  Product,
  QuoteStatus,
  StoredQuote,
  Unit,
  VatRate,
} from './types.ts'

// Générateur pseudo-aléatoire à graine fixe (mulberry32).
const seededRandom = (seed: number) => {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const FIRST_NAMES = [
  'Ambre',
  'Baptiste',
  'Céline',
  'Damien',
  'Élodie',
  'Florian',
  'Gaëlle',
  'Henri',
  'Isabelle',
  'Jérôme',
  'Karine',
  'Laurent',
  'Mathilde',
  'Noé',
  'Océane',
  'Pascal',
  'Quentin',
  'Romane',
  'Sébastien',
  'Tiphaine',
  'Ulysse',
  'Valérie',
  'William',
  'Yasmine',
]

const LAST_NAMES = [
  'Arnaud',
  'Barbier',
  'Carpentier',
  'Delmas',
  'Evrard',
  'Ferrand',
  'Gauthier',
  'Hamon',
  'Imbert',
  'Joly',
  'Kervella',
  'Le Goff',
  'Marchal',
  'Noël',
  'Olivier',
  'Perrin',
  'Riviere',
  'Schmitt',
  'Tessier',
  'Vidal',
  'Weber',
  'Collet',
  'Brunet',
  'Lemaire',
  'Hubert',
  'Poirier',
  'Renaud',
  'Lacroix',
]

const STREETS = [
  'rue des Écoles',
  'avenue des Acacias',
  'chemin de la Fontaine',
  'rue Émile Zola',
  'boulevard de la Liberté',
  'allée des Cerisiers',
  'rue du Château',
  'impasse des Mésanges',
  'route de la Forêt',
  'rue Jules Ferry',
  'quai des Bateliers',
  'rue de la Poste',
]

const CITIES: [postalCode: string, city: string][] = [
  ['49000', 'Angers'],
  ['86000', 'Poitiers'],
  ['87000', 'Limoges'],
  ['64000', 'Pau'],
  ['72000', 'Le Mans'],
  ['80000', 'Amiens'],
  ['25000', 'Besançon'],
  ['17000', 'La Rochelle'],
  ['56100', 'Lorient'],
  ['38000', 'Grenoble'],
  ['51100', 'Reims'],
  ['14000', 'Caen'],
  ['30000', 'Nîmes'],
  ['74000', 'Annecy'],
  ['45000', 'Orléans'],
]

// [nom, catégorie, unité, prix unitaire HT en centimes, TVA]
const CATALOGUE: [string, Category, Unit, number, VatRate][] = [
  [
    'Isolation des combles perdus, ouate de cellulose',
    'insulation',
    'm2',
    2800,
    '5.5',
  ],
  ['Isolation des rampants sous toiture', 'insulation', 'm2', 5400, '5.5'],
  [
    'Isolation thermique par l’extérieur, enduit',
    'insulation',
    'm2',
    13900,
    '5.5',
  ],
  ['Doublage isolant des murs intérieurs', 'insulation', 'm2', 5900, '5.5'],
  ['Isolation du plancher sur vide sanitaire', 'insulation', 'm2', 4100, '5.5'],
  ['Pompe à chaleur air/eau 8 kW', 'heating', 'unit', 980000, '5.5'],
  ['Pompe à chaleur air/eau 14 kW', 'heating', 'unit', 1290000, '5.5'],
  ['Climatisation réversible mono-split', 'heating', 'unit', 260000, '10'],
  ['Chaudière à granulés automatique', 'heating', 'unit', 1650000, '5.5'],
  ['Insert à bûches haut rendement', 'heating', 'unit', 340000, '5.5'],
  ['Chauffe-eau solaire individuel 300 L', 'heating', 'unit', 520000, '5.5'],
  ['Robinets thermostatiques', 'heating', 'unit', 9500, '5.5'],
  ['Fenêtre bois double vitrage', 'joinery', 'unit', 82000, '5.5'],
  ['Fenêtre de toit motorisée', 'joinery', 'unit', 118000, '5.5'],
  ['Baie coulissante aluminium', 'joinery', 'unit', 265000, '5.5'],
  ['Porte de garage sectionnelle isolée', 'joinery', 'unit', 189000, '10'],
  ['Volets battants bois', 'joinery', 'unit', 61000, '10'],
  ['VMC hygroréglable type B', 'ventilation', 'unit', 112000, '5.5'],
  [
    'Ventilation double flux avec échangeur',
    'ventilation',
    'unit',
    410000,
    '5.5',
  ],
  ['Kit solaire 3 kWc en toiture', 'solar', 'unit', 690000, '20'],
  ['Batterie de stockage 5 kWh', 'solar', 'unit', 450000, '20'],
  ['Borne de recharge 7 kW', 'solar', 'unit', 129000, '20'],
  ['Pose et raccordement plomberie', 'labour', 'hour', 5600, '10'],
  ['Pose et raccordement électrique', 'labour', 'hour', 5900, '10'],
  ['Travaux de menuiserie', 'labour', 'hour', 5000, '10'],
  ['Travaux de plâtrerie et finitions', 'labour', 'hour', 4700, '10'],
  ['Location d’échafaudage', 'services', 'day', 16500, '20'],
  ['Évacuation des déchets de chantier', 'services', 'unit', 29000, '10'],
  ['Diagnostic de performance énergétique', 'services', 'unit', 18000, '20'],
  ['Frais de déplacement', 'services', 'unit', 4000, '20'],
]

const DAY = 24 * 60 * 60 * 1000
const toDate = (time: number) => new Date(time).toISOString().slice(0, 10)

const slug = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z]+/g, '')

export const createSeed = (): Database => {
  const random = seededRandom(2026)
  const pick = <T>(items: readonly T[]) =>
    items[Math.floor(random() * items.length)]
  const between = (min: number, max: number) =>
    min + Math.floor(random() * (max - min + 1))

  const usedNames = new Set<string>()
  const customers: Customer[] = []
  while (customers.length < 52) {
    const first_name = pick(FIRST_NAMES)
    const last_name = pick(LAST_NAMES)
    const key = `${first_name} ${last_name}`
    if (usedNames.has(key)) continue
    usedNames.add(key)
    const [postal_code, city] = pick(CITIES)
    customers.push({
      id: customers.length + 1,
      first_name,
      last_name,
      email: `${slug(first_name)}.${slug(last_name)}@example.com`,
      phone: `06 ${Array.from({ length: 4 }, () => String(between(10, 99))).join(' ')}`,
      street: `${between(1, 140)} ${pick(STREETS)}`,
      postal_code,
      city,
    })
  }

  const products: Product[] = CATALOGUE.map(
    ([name, category, unit, priceCents, vat_rate], index) => ({
      id: index + 1,
      name,
      category,
      unit,
      unit_price_excl_tax: (priceCents / 100).toFixed(2),
      vat_rate,
    })
  )

  const quantityFor = (product: Product) => {
    if (product.unit === 'm2') return between(1500, 12000) / 100
    if (product.unit === 'hour') return between(2, 30)
    if (product.unit === 'day') return between(1, 10)
    // Une maison n'a qu'une chaudière, mais plusieurs fenêtres.
    if (product.category === 'joinery') return between(1, 8)
    if (product.name.startsWith('Robinets')) return between(3, 10)
    return 1
  }

  let nextLineId = 1
  const firstDay = new Date('2025-10-01T09:00:00Z').getTime()
  const quotes: StoredQuote[] = []
  const COUNT = 143

  for (let index = 0; index < COUNT; index++) {
    // Devis créés à intervalles réguliers, du plus ancien au plus récent.
    const createdAt =
      firstDay +
      Math.round((index / COUNT) * 430 * DAY) +
      between(0, 8) * 3600 * 1000
    const roll = random()
    const status: QuoteStatus =
      roll < 0.38
        ? 'draft'
        : roll < 0.62
          ? 'sent'
          : roll < 0.9
            ? 'accepted'
            : 'declined'
    const isDraft = status === 'draft'
    const lineCount = isDraft && random() < 0.1 ? 0 : between(1, 6)
    const lines = Array.from({ length: lineCount }, () => {
      const product = pick(products)
      return buildLine(nextLineId++, product, quantityFor(product))
    })
    const issuedOn =
      isDraft && random() < 0.3 ? null : createdAt + between(0, 3) * DAY
    const sentAt = isDraft
      ? null
      : (issuedOn ?? createdAt) + between(0, 2) * DAY
    const updatedAt = sentAt ?? createdAt + between(0, 5) * DAY
    const year = new Date(createdAt).getUTCFullYear()

    quotes.push({
      id: index + 1,
      number: `D-${year}-${String(index + 1).padStart(4, '0')}`,
      status,
      customer_id: pick(customers).id,
      issued_on: issuedOn === null ? null : toDate(issuedOn),
      valid_until: issuedOn === null ? null : toDate(issuedOn + 30 * DAY),
      lines,
      totals: totalsOf(lines),
      created_at: new Date(createdAt).toISOString(),
      updated_at: new Date(updatedAt).toISOString(),
      sent_at: sentAt === null ? null : new Date(sentAt).toISOString(),
    })
  }

  return {
    customers,
    products,
    quotes,
    nextQuoteId: quotes.length + 1,
    nextLineId,
  }
}
