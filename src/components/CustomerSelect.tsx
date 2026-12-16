import { useCallback } from 'react'
import { useApi } from '../api/ApiProvider'
import type { Customer } from '../api/types'
import { SearchSelect } from './SearchSelect'

const customerLabel = (
  customer: Pick<Customer, 'first_name' | 'last_name' | 'city'>
) => `${customer.first_name} ${customer.last_name} — ${customer.city}`

interface CustomerSelectProps {
  value: Customer | null
  onChange: (customer: Customer | null) => void
  invalid?: boolean
}

export const CustomerSelect = ({
  value,
  onChange,
  invalid,
}: CustomerSelectProps) => {
  const api = useApi()
  const search = useCallback(
    async (text: string) =>
      (await api.listCustomers({ search: text, per_page: 20 })).data,
    [api]
  )

  return (
    <SearchSelect
      queryKey="customers"
      search={search}
      getLabel={customerLabel}
      value={value}
      onChange={onChange}
      placeholder="Rechercher un client"
      invalid={invalid}
    />
  )
}
