import { useCallback } from 'react'
import { useApi } from '../api/ApiProvider'
import type { Product } from '../api/types'
import { SearchSelect } from './SearchSelect'

const productLabel = (product: Product) => product.name

interface ProductSelectProps {
  value: Product | null
  onChange: (product: Product | null) => void
  invalid?: boolean
}

export const ProductSelect = ({
  value,
  onChange,
  invalid,
}: ProductSelectProps) => {
  const api = useApi()
  const search = useCallback(
    async (text: string) =>
      (await api.listProducts({ search: text, per_page: 20 })).data,
    [api]
  )

  return (
    <SearchSelect
      queryKey="products"
      search={search}
      getLabel={productLabel}
      value={value}
      onChange={onChange}
      placeholder="Rechercher un produit"
      invalid={invalid}
    />
  )
}
