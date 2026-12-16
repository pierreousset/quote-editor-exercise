import { screen } from '@testing-library/react'
import { App } from '../App'
import { renderWithProviders } from '../test/render'

// Ce test vérifie l'écran de départ, qui affiche des données fictives.
// Il devra évoluer quand la liste sera branchée sur l'API.
describe('QuoteListPage', () => {
  it('lists the quotes with a link to create a new one', () => {
    renderWithProviders(<App />, { route: '/' })

    expect(screen.getByRole('heading', { name: 'Devis' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Nouveau devis' })).toHaveAttribute(
      'href',
      '/quotes/new'
    )
    expect(screen.getByRole('link', { name: 'D-2026-0041' })).toHaveAttribute(
      'href',
      '/quotes/41'
    )
    expect(screen.getByText('Brouillon')).toBeInTheDocument()
  })
})
