import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ApiProvider } from '../api/ApiProvider'
import { TEST_API_BASE_URL, TEST_API_TOKEN } from './server'

interface Options {
  // URL de départ, par exemple « /quotes/41 ».
  route?: string
}

// Rend un composant avec tous les providers de l'application.
// Pour tester une page avec ses paramètres d'URL, rendre <App /> avec la
// route voulue.
export const renderWithProviders = (
  ui: ReactElement,
  { route = '/' }: Options = {}
) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return render(
    <ChakraProvider value={defaultSystem}>
      <ApiProvider baseUrl={TEST_API_BASE_URL} token={TEST_API_TOKEN}>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
        </QueryClientProvider>
      </ApiProvider>
    </ChakraProvider>
  )
}
