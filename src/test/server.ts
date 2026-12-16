// Serveur MSW des tests : intercepte les appels à l'API sans lancer le
// serveur local. Chaque test déclare les réponses dont il a besoin :
//
//   server.use(
//     http.get(apiUrl('/quotes'), () => HttpResponse.json({ data: [], meta })),
//   )
//
// Une requête sans réponse déclarée fait échouer le test.

import { setupServer } from 'msw/node'

export { http, HttpResponse } from 'msw'

export const TEST_API_BASE_URL = 'http://api.test'
export const TEST_API_TOKEN = 'test-token'

export const apiUrl = (path: string) => `${TEST_API_BASE_URL}${path}`

export const server = setupServer()
