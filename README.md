# Éditeur de devis — cas pratique frontend

## Le contexte

Une petite entreprise de rénovation énergétique prépare ses devis dans un tableur. Les erreurs de calcul sont fréquentes, les devis envoyés sont parfois modifiés après coup, et personne ne sait plus quelle version le client a reçue, ni s'il l'a acceptée.

Elle veut un outil web simple pour préparer, envoyer et suivre ses devis. Le backend existe déjà et tourne en local dans ce dépôt. Il manque l'interface : c'est ta mission.

## Ce que l'outil doit permettre

En tant que conseiller de l'entreprise, je veux :

1. **voir mes devis** dans une liste paginée, avec le client, le montant et le statut ;
2. **créer un devis** pour un client, avec une ou plusieurs prestations ;
3. **modifier un brouillon** : client, dates, prestations et quantités ;
4. **envoyer un devis** au client, ce qui le fige ;
5. **noter la réponse du client** : devis accepté ou refusé ;
6. **supprimer un brouillon** créé par erreur.

Les écrans existent déjà avec des données fictives (`src/pages`). À toi de les brancher sur l'API et de les compléter.

Tu as une idée qui rendrait l'outil vraiment utile au quotidien ? Fais-toi plaisir, mais termine d'abord les six points ci-dessus.

## Comment ton travail sera regardé

On lira ton code comme celui d'un ou une collègue qui ouvre une merge request :

- **Fonctionnel** : les parcours marchent, y compris quand l'API est lente ou renvoie une erreur.
- **Lisible** : on comprend vite où est quoi et pourquoi.
- **Testé** : les tests couvrent ce qui compte, pas forcément tout.
- **Réfléchi** : tes choix sont expliqués, et tes compromis assumés.

Le design ne compte pas : garde Chakra UI et les mises en page existantes.

Prévois **3 à 4 heures**. Si tu manques de temps, mieux vaut un périmètre plus petit mais propre, et une note qui explique ce que tu aurais fait ensuite.

## Ce qu'on attend en retour

1. **Ton code**, sur le dépôt Git qu'on t'a partagé.
2. **Un fichier `NOTES.md`** à la racine, court, avec :
   - comment tu as abordé le sujet et les choix qui comptent ;
   - ce que tu n'as pas fait, et pourquoi ;
   - les améliorations que tu proposerais à l'entreprise : le constat, ce qu'elles apporteraient, ce qui bloque aujourd'hui (API, technique, temps) ;
   - les outils d'IA que tu as utilisés, pour quoi faire, et comment tu as relu leur production ;
   - le temps passé.

L'IA est autorisée. Lors du débrief, on te demandera d'expliquer certaines parties de ton code : assure-toi de tout comprendre.

Si une idée demande de faire évoluer l'API, tu peux modifier le code de `server/` ou simuler la donnée côté frontend. Précise-le dans `NOTES.md`.

## Installation

Il te faut Node.js 24 ou plus (voir `.tool-versions`) et Yarn 1.

```bash
yarn install
yarn dev
```

Ouvre ensuite http://localhost:5173. L'API tourne en parallèle sur http://localhost:3001.

| Commande | Effet |
| --- | --- |
| `yarn dev` | API + application |
| `yarn api` | API seule |
| `yarn start` | application seule |
| `yarn api:reset` | remet les données de l'API à zéro |
| `yarn test` | tests (Jest, Testing Library, MSW) |
| `yarn typecheck` | vérification TypeScript (application et API) |
| `yarn build` | build de production |

## L'API

Le code est dans `server/`, sans aucune dépendance. Les données de départ sont générées par `server/seed.ts` : 52 clients, 30 produits et 143 devis, toujours les mêmes. Tes modifications sont enregistrées dans `server/.data/db.json` et survivent aux redémarrages ; `yarn api:reset` repart de zéro.

Pour rester proche d'un vrai réseau, chaque réponse prend entre 150 et 600 ms. Tu peux régler ce délai avec `API_LATENCY` : `API_LATENCY=0 yarn api` pour le couper, `API_LATENCY=3000 yarn api` pour voir tes états de chargement.

Chaque requête doit porter l'en-tête `Authorization: Bearer local-dev-token`. Le client fourni l'ajoute déjà, à partir de `.env`.

Les types de toutes les requêtes et réponses sont dans `src/api/types.ts`.

### Le cycle de vie d'un devis

```
draft ──send──▶ sent ──accept──▶ accepted
                     └─decline─▶ declined
```

- Un devis naît **brouillon** (`draft`). C'est le seul statut où il peut être modifié ou supprimé.
- **L'envoi** (`send`) le fige. Il faut au moins une prestation. Si les dates manquent, l'API les remplit : émission aujourd'hui, validité de 30 jours.
- Une fois **envoyé** (`sent`), on enregistre la réponse du client : **accepté** (`accepted`) ou **refusé** (`declined`).

### Les montants

- Les montants circulent en chaînes de caractères (`"1234.50"`), pour éviter les erreurs d'arrondi.
- Une prestation copie le libellé, le prix et la TVA du produit au moment où elle est ajoutée.
- Le serveur calcule tout : pour chaque prestation, `total_excl_tax` (HT, arrondi au centime), `total_tax` (TVA, arrondie au centime) et `total_incl_tax` (TTC). Les `totals` du devis sont la somme des prestations.
- Les quantités peuvent avoir deux décimales (des m², par exemple).

### Les routes

| Méthode | Route | Rôle |
| --- | --- | --- |
| `GET` | `/quotes` | liste paginée des devis (résumés, sans les prestations) |
| `POST` | `/quotes` | création d'un brouillon |
| `GET` | `/quotes/{id}` | un devis complet |
| `PATCH` | `/quotes/{id}` | modification d'un brouillon |
| `DELETE` | `/quotes/{id}` | suppression d'un brouillon |
| `POST` | `/quotes/{id}/send` | envoi au client |
| `POST` | `/quotes/{id}/accept` | le client accepte |
| `POST` | `/quotes/{id}/decline` | le client refuse |
| `GET` | `/customers` | clients (`search`) |
| `GET` | `/customers/{id}` | un client |
| `GET` | `/products` | catalogue (`search`, `category`) |

**Listes** : `page` et `per_page` (20 par défaut, 100 maximum). Réponse : `{ "data": [...], "meta": { "page", "per_page", "total_items", "total_pages" } }`.

**Filtrer et trier les devis** (`GET /quotes`) :

- `status=draft,sent` : un ou plusieurs statuts ;
- `customer_id=12` : les devis d'un client ;
- `search=kervella` : par numéro ou nom du client ;
- `sort=-total` : `number`, `status`, `customer`, `issued_on`, `valid_until`, `total` ou `created_at`, précédé de `-` pour un ordre décroissant. Par défaut `-created_at`, les plus récents d'abord.

**Créer ou modifier un devis** : le corps contient les champs à changer. `lines` remplace toute la liste des prestations :

```json
{
  "customer_id": 12,
  "issued_on": "2026-03-02",
  "lines": [
    { "id": 41, "quantity": 3 },
    { "product_id": 5, "quantity": 12.5 }
  ]
}
```

Une prestation avec `id` est conservée (et sa quantité mise à jour si besoin). Une prestation sans `id` est ajoutée. Une prestation absente de la liste est supprimée.

**Erreurs** : le corps a toujours la même forme. En cas de validation (`422`), `details` indique chaque champ en cause :

```json
{
  "error": {
    "code": "validation_failed",
    "message": "Some fields are invalid",
    "details": [{ "field": "lines[1].quantity", "message": "Must be greater than 0, at most 10000, with up to 2 decimals" }]
  }
}
```

| Code HTTP | `code` | Quand |
| --- | --- | --- |
| `400` | `bad_request` | paramètre ou JSON invalide |
| `401` | `unauthorized` | jeton manquant ou faux |
| `404` | `not_found` | ressource inconnue |
| `409` | `quote_locked` | modification ou suppression d'un devis qui n'est plus un brouillon |
| `409` | `invalid_transition` | changement de statut impossible (accepter un brouillon…) |
| `422` | `validation_failed` | champs invalides |

## Le code de départ

Vite, React 19 et TypeScript. Sont installés : Chakra UI v3, `@tanstack/react-query`, `react-hook-form`, `zod`, `big.js` et `dayjs`, ainsi que Jest, Testing Library et MSW pour les tests. Rien ne t'oblige à les utiliser. Si tu ajoutes une dépendance, dis pourquoi dans `NOTES.md`.

```
src/
  api/          client typé de l'API, types, provider (useApi)
  components/   badge de statut, sélecteurs de client et de produit, notifications
  fixtures/     données fictives des écrans de départ
  lib/          formatage des montants, dates, quantités
  pages/        les écrans : liste, détail, création, modification
  test/         configuration des tests, serveur MSW, rendu avec providers
```

Le client API s'utilise avec le hook `useApi` :

```tsx
import { useQuery } from '@tanstack/react-query'
import { useApi } from '../api/ApiProvider'

const api = useApi()
const { data } = useQuery({
  queryKey: ['quotes', page],
  queryFn: () => api.listQuotes({ page }),
})
```

En cas d'erreur, il lève une `ApiError` qui expose `status`, `code` et `details`.

`CustomerSelect` et `ProductSelect` (`src/components`) sont déjà branchés sur la recherche de l'API : il reste à les relier à ton formulaire.

Pour les tests, MSW simule l'API : pas besoin de lancer le serveur. `src/api/client.spec.ts` montre comment déclarer une réponse, et `src/pages/QuoteListPage.spec.tsx` comment rendre un écran.

---

Une question sur le sujet ? Écris-nous, on répond vite. Bon courage !
