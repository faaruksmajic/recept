# Recept

Lična mobilna web aplikacija za praćenje kalorija domaće bosanske hrane: slikaj tanjir ili napiši šta si jeo, potvrdi porcije i prati dan prema svom cilju.

## Lokalno

```bash
npm install
DOMACA_STORE=memory AUTH_DEV_BYPASS=1 npm run dev
```

`DOMACA_STORE=memory` koristi bazu u memoriji i lažno prepoznavanje (bez Neona i bez AI poziva). `AUTH_DEV_BYPASS=1` preskače prijavu. Oboje radi samo lokalno.

Provjere: `npm test`, `npm run typecheck`, `npm run lint`, `npm run test:e2e`, `npm run build`.

## Produkcija (Vercel)

Varijable okruženja:

| Varijabla | Opis |
|---|---|
| `APP_PASSWORD` | lozinka za prijavu (najmanje 8 znakova; preporuka: duga nasumična fraza) |
| `AUTH_SECRET` | tajna za potpisivanje sesije (najmanje 32 znaka). Promjena odjavljuje sve uređaje. |
| `DATABASE_URL` | Neon Postgres (Vercel integracija) |
| `ANTHROPIC_API_KEY` | opcionalno; bez njega prepoznavanje slikom je isključeno i dodavanje obroka ide preko liste jela |

Tabele se prave same pri prvom pokretanju, a početna baza jela se upisuje samo u praznu tabelu.

## Provjera prepoznavanja

Sa ključem u `.env.local`: `npm run probe -- <folder sa slikama>` ili `npm run probe -- "grah i dvije kriške hljeba"` ispisuje prepoznato, trajanje i trošak po pozivu.
