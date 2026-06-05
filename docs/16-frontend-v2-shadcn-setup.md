# 16 — Frontend v2: fundație nouă pe shadcn (boilerplate)

> **Data**: 2026-06-04.
> **Statut**: setup inițial / **doar boilerplate**. Fundație tehnică nouă în
> `frontend-v2/`, paralelă cu `frontend/` (neatins). NU înlocuiește încă
> nimic și NU conține nicio decizie de produs — așteaptă direcția care
> urmează.

## A. De ce — context

Frontend-ul curent (`frontend/`, vezi [`14-frontend-status.md`](14-frontend-status.md)
+ pivotul [`15-frontend-pivot-2026-06-01.md`](15-frontend-pivot-2026-06-01.md))
nu mai convinge ca direcție. Cererea: **o fundație curată, o direcție nouă**,
nu un refactor peste cea existentă.

Decizie: pornim un proiect nou, **non-distructiv**. `frontend/` rămâne intact
ca referință și discovery trail (charts, `lib/data/`, export JSON — toate
rămân disponibile pentru port). Nimic din munca anterioară nu se pierde;
doar nu mai construim *peste* ea.

## B. Ce s-a făcut

Scaffold shadcn cu preset-ul cerut, template Next.js, în `frontend-v2/`.

Comanda exactă rulată din root-ul repo-ului:

```bash
npx shadcn@latest init --template next --preset b2D2Qo97Q --name frontend-v2 -y
```

Pași de igienă după scaffold:
- **Scos `.git`-ul imbricat** — scaffold-ul shadcn își inițializează propriul
  repo în `frontend-v2/.git`; l-am șters ca să nu fie repo-în-repo în teză.
- **Verificat că `node_modules` e ignorat** corect prin `.gitignore`-ul
  generat în `frontend-v2/` (nu se scurge în istoricul tezei).
- Înainte de a atinge repo-ul, am rulat un **scaffold de probă în `/tmp`**
  ca să confirm că preset-ul se rezolvă și că `--name` creează un subdirector
  (nu împrăștie fișiere în root) — probă curățată după.

## C. Ce a configurat preset-ul `b2D2Qo97Q`

Decodat din `components.json` + `app/globals.css` generate:

| Setare | Valoare | Notă |
|---|---|---|
| `style` | `radix-luma` | variantă de stil shadcn |
| `baseColor` | `olive` | bază neutră caldă (verzui-gri) |
| `--primary` | verde `oklch(0.527 0.154 150)` | accent principal verde/emerald |
| `--chart-1…5` | nuanțe de verde (hue 162–167) | paletă de grafice gata pe verde |
| `--radius` | `0.875rem` | colțuri rotunjite |
| `iconLibrary` | `lucide` | iconuri Lucide |
| dark mode | inclus (`.dark` complet) | prin `next-themes` |
| fonts | Geist + Geist Mono | `--font-sans` / `--font-mono` |
| `cssVariables` | `true` | tema pe variabile CSS, ușor de re-temat |

**Observație utilă**: paleta verde/măslinie a preset-ului se potrivește
natural cu subiectul (date forestiere) — accent și culori de grafice deja pe
verde, fără tuning suplimentar. Tema e pe variabile CSS, deci re-temarea
ulterioară (dacă vrem altă identitate) e trivială.

## D. Stack & versiuni

| Pachet | Versiune | Notă |
|---|---|---|
| `next` | 16.2.6 | **identic** cu `frontend/` → consistență |
| `react` / `react-dom` | 19.2.4 | **identic** cu `frontend/` |
| `tailwindcss` | v4 (`@tailwindcss/postcss`) | la fel ca `frontend/` |
| `radix-ui` | ^1.4.3 | pachet unificat (nu primitive separate) |
| `lucide-react` | ^1.17.0 | iconuri |
| `class-variance-authority`, `clsx`, `tailwind-merge` | — | utilitare shadcn standard |
| `tw-animate-css` | ^1.4.0 | animații |
| `next-themes` | ^0.4.6 | dark mode (la fel ca `frontend/`) |
| `prettier` + `prettier-plugin-tailwindcss` | ^3.8 / ^0.8 | formatare (nou față de `frontend/`) |

Scripturi `package.json`: `dev`, `build`, `start`, `lint`, **`format`**
(prettier), **`typecheck`** (`tsc --noEmit`). Ultimele două sunt în plus față
de `frontend/`.

## E. Structura generată

```
frontend-v2/
├── app/
│   ├── globals.css        # tema (tokens oklch, light + dark)
│   ├── layout.tsx         # root layout + ThemeProvider + fonts Geist
│   ├── page.tsx           # pagina demo "Project ready!"
│   └── favicon.ico
├── components/
│   ├── theme-provider.tsx # next-themes + hotkey "d" pentru dark mode
│   └── ui/button.tsx      # singura componentă shadcn adăugată implicit
├── hooks/                 # gol (.gitkeep)
├── lib/utils.ts           # helper cn()
├── public/
├── components.json        # config shadcn (preset decodat aici)
├── AGENTS.md              # vezi §H — avertisment Next 16
├── eslint.config.mjs · next.config.ts · postcss.config.mjs
├── .prettierrc · .prettierignore · tsconfig.json
└── package.json
```

## F. Verificare

- **Build de producție**: `npm run build` → **exit 0**, compilat în ~1.9s,
  TypeScript trecut, pagini statice generate (`/` + `/_not-found`). Boilerplate
  funcțional end-to-end.
- **Git**: `frontend-v2/` apare ca un singur director untracked; `node_modules`
  ignorat corect; `frontend/` neatins.

## G. Relația cu frontend-ul curent

`frontend-v2/` **nu superseded** încă `frontend/` (docs 14/15). Coexistă în
paralel:
- `frontend/` — implementarea scrollytelling → platformă de analiză, completă
  și funcțională. Rămâne ca atare.
- `frontend-v2/` — fundație nouă, goală, pentru o direcție diferită.

Decizia despre care devine produsul final vine **după** ce stabilim direcția.
Tot ce e reutilizabil din `frontend/` (cele 7 chart components, `lib/data/`
decuplat, export-ul JSON din view-uri) poate fi portat în v2 când e cazul.

## H. Note tehnice de reținut (pentru când scriem cod)

- **`AGENTS.md` avertizează**: acest Next.js (16) are *breaking changes* față
  de versiunile cunoscute — „read the relevant guide in
  `node_modules/next/dist/docs/` before writing any code". De respectat când
  adăugăm pagini/rute.
- **`lang="en"`** în `app/layout.tsx` — de schimbat în `lang="ro"` când
  începem (proiect în română). Lăsat pristine acum, intenționat.
- **Hotkey `d`** = toggle dark mode, built-in din preset (`theme-provider.tsx`).

## I. Ce NU s-a făcut (intenționat)

- Niciun chart, nicio pagină de produs, nicio decizie de identitate/IA.
- Nimic din `frontend/`, ETL, schema DB sau docs 00–15 nu a fost atins.
- Boilerplate-ul shadcn e lăsat **pristine** (nemodificat față de scaffold),
  ca punct de plecare curat.

## J. Următorii pași (după ce revii cu detalii)

1. Stabilim structura informațională (reluăm modulele din doc 15? altă
   direcție? — deschis).
2. `lang="ro"`, brand, layout de bază.
3. Portăm/recreăm chart-urile pe componente shadcn + Recharts.
4. Conectăm la stratul de date (JSON static, ca în `frontend/lib/data/`).
