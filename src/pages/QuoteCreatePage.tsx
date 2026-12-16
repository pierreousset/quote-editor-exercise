import { QuoteForm } from './QuoteForm'

// À faire : créer le devis (POST /quotes) puis ouvrir sa page.
export const QuoteCreatePage = () => (
  <QuoteForm
    title="Nouveau devis"
    submitLabel="Créer le brouillon"
    cancelTo="/"
  />
)
