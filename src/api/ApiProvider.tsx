import { createContext, useContext, useState, type ReactNode } from 'react'
import {
  createApiClient,
  type ApiClient,
  type ApiClientOptions,
} from './client'

const ApiContext = createContext<ApiClient | null>(null)

export const ApiProvider = ({
  baseUrl,
  token,
  children,
}: ApiClientOptions & { children: ReactNode }) => {
  // Le client est créé une seule fois pour toute la durée de vie de l'application.
  const [client] = useState(() => createApiClient({ baseUrl, token }))
  return <ApiContext.Provider value={client}>{children}</ApiContext.Provider>
}

export const useApi = () => {
  const client = useContext(ApiContext)
  if (!client) throw new Error('useApi must be used inside <ApiProvider>')
  return client
}
