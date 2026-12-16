// Stockage en mémoire, sauvegardé dans server/.data/db.json après chaque
// écriture pour que les données survivent à un redémarrage.
// `yarn api:reset` supprime ce fichier et repart du jeu de données initial.

import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createSeed } from './seed.ts'
import type { Database } from './types.ts'

const DB_FILE = join(
  dirname(fileURLToPath(import.meta.url)),
  '.data',
  'db.json'
)

export const loadDatabase = (): Database => {
  if (existsSync(DB_FILE)) {
    return JSON.parse(readFileSync(DB_FILE, 'utf8')) as Database
  }
  const db = createSeed()
  saveDatabase(db)
  return db
}

export const saveDatabase = (db: Database) => {
  mkdirSync(dirname(DB_FILE), { recursive: true })
  writeFileSync(DB_FILE, JSON.stringify(db, null, 2))
}

export const resetDatabase = () => {
  rmSync(DB_FILE, { force: true })
}

if (process.argv.includes('--reset')) {
  resetDatabase()
  console.log('Données locales réinitialisées.')
}
