import { useParams } from 'react-router'
import { FIXTURE_QUOTES } from '../fixtures/quotes'
import { NotFoundPage } from './NotFoundPage'
import { QuoteForm } from './QuoteForm'

// À faire : charger le devis, pré-remplir le formulaire et enregistrer les
// modifications (PATCH /quotes/:id). Seul un brouillon est modifiable.
export const QuoteEditPage = () => {
  const { quoteId } = useParams()
  const quote = FIXTURE_QUOTES.find(
    (candidate) => candidate.id === Number(quoteId)
  )

  if (!quote) return <NotFoundPage />

  return (
    <QuoteForm
      title={`Modifier ${quote.number}`}
      submitLabel="Enregistrer"
      cancelTo={`/quotes/${quote.id}`}
    />
  )
}
