import { useEffect, useMemo, useState } from 'react'
import {
  Combobox,
  Portal,
  Spinner,
  createListCollection,
} from '@chakra-ui/react'
import { useQuery } from '@tanstack/react-query'

interface SearchSelectProps<T extends { id: number }> {
  // Clé de cache react-query, complétée par le texte recherché.
  queryKey: string
  search: (text: string) => Promise<T[]>
  getLabel: (item: T) => string
  value: T | null
  onChange: (item: T | null) => void
  placeholder?: string
  invalid?: boolean
}

const useDebounced = (value: string, delay = 250) => {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

// Liste déroulante avec recherche côté serveur. Affiche les 20 premiers
// résultats ; affiner la recherche pour trouver les autres.
export const SearchSelect = <T extends { id: number }>({
  queryKey,
  search,
  getLabel,
  value,
  onChange,
  placeholder,
  invalid,
}: SearchSelectProps<T>) => {
  const [text, setText] = useState('')
  const debouncedText = useDebounced(text)

  const { data: results = [], isFetching } = useQuery({
    queryKey: [queryKey, 'search', debouncedText],
    queryFn: () => search(debouncedText),
    staleTime: 60_000,
  })

  const collection = useMemo(() => {
    // La valeur choisie reste dans la liste même si la recherche ne la renvoie plus.
    const items =
      value && !results.some((item) => item.id === value.id)
        ? [value, ...results]
        : results
    return createListCollection({
      items,
      itemToString: getLabel,
      itemToValue: (item) => String(item.id),
    })
  }, [results, value, getLabel])

  return (
    <Combobox.Root
      collection={collection}
      value={value ? [String(value.id)] : []}
      defaultInputValue={value ? getLabel(value) : ''}
      onInputValueChange={(details) => {
        // Seule la saisie de l'utilisateur relance une recherche, pas le
        // libellé recopié dans le champ après un choix.
        if (details.reason === 'input-change') setText(details.inputValue)
        if (details.reason === 'clear-trigger') setText('')
      }}
      onValueChange={(details) => onChange(details.items[0] ?? null)}
      placeholder={placeholder}
      invalid={invalid}
      openOnClick
      width="full"
    >
      <Combobox.Control>
        <Combobox.Input />
        <Combobox.IndicatorGroup>
          {isFetching && <Spinner size="xs" />}
          <Combobox.ClearTrigger />
          <Combobox.Trigger />
        </Combobox.IndicatorGroup>
      </Combobox.Control>
      <Portal>
        <Combobox.Positioner>
          <Combobox.Content>
            {!isFetching && <Combobox.Empty>Aucun résultat</Combobox.Empty>}
            {collection.items.map((item) => (
              <Combobox.Item key={item.id} item={item}>
                {getLabel(item)}
                <Combobox.ItemIndicator />
              </Combobox.Item>
            ))}
          </Combobox.Content>
        </Combobox.Positioner>
      </Portal>
    </Combobox.Root>
  )
}
