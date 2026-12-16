# src/mocks

Mock API layer for `VITE_USE_MOCKS=true` mode.

## Files

| File | Purpose |
|---|---|
| `mockData.ts` | All fake data (user, store, products, orders, transactions, analytics, etc.) |
| `mockApi.ts` | Drop-in replacement for the real `api` object from `src/lib/api.ts` |
| `README.md` | This file |

## Switching on/off

Mock mode is restricted to the development server (`vite dev`/`vite preview`).
It is never active under vitest (tests stub the API client themselves) and
never active in production builds, so a local `VITE_USE_MOCKS=true` cannot
ship a frontend that calls fake data instead of the backend.

**On** — add to `packages/frontend/.env.local`:
```
VITE_USE_MOCKS=true
```

**Off** — set it to `false` (or remove the variable entirely):
```
VITE_USE_MOCKS=false
```

Restart the Vite dev server after changing this value.

## Deleting mock mode

1. Delete this entire `src/mocks/` folder.
2. In `src/lib/api.ts`, remove the two lines under the comment
   `// Mock-mode switch` (they re-export from `./mocks/mockApi.ts`
   when `VITE_USE_MOCKS=true`).
3. Remove `VITE_USE_MOCKS` from `.env.local` and `.env.example`.

## Fake-data cast

Names are drawn from underrated romance and slice-of-life anime:

| Character | Show |
|---|---|
| Takashi Natsume | Natsume's Book of Friends |
| Seishu Handa | Barakamon |
| Ginko (Mushishi) | Mushishi |
| Ohana Matsumae | Hanasaku Iroha |
| Meiko "Menma" Honma | Ano Hi Mita Hana |
| Ayase Chihaya | Chihayafuru |
| Holo | Spice and Wolf |
| Itaru Tanaka | Tanaka-kun is Always Listless |
| Reina Kousaka | Hibike! Euphonium |
| Chiaki Kogure / Takeru Sogabe | Tsuredure Children |
| Tomoyo / Kyou / Kanade | Clannad |
| Nagi Sanzenin | Hayate the Combat Butler |
