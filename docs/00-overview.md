# 00 — Overview

## Ce este acest proiect

Pipeline de ingineria datelor pentru industria forestieră românească, plus un
strat de vizualizare. Lucrarea de licență 2026.

Datele acoperă trei etape consecutive în lanțul de exploatare a lemnului:

1. **Autorizare** (pre-exploatare) — volum aprobat pe lună / județ / specie /
   sortiment / natura produsului / felul tăierii.
2. **Platformă forestieră** — sortarea primară a lemnului brut după exploatare
   (lemn de foc, buștean gater, lemn pentru construcții rurale).
3. **Depozit / procesare** — etapa industrială downstream (cherestea, rumeguș,
   coajă, lăturoaie, tocătură).

Fluxul este documentat în [`flow.md`](../flow.md) (versiune scurtă) și extins în
[`01-data-sources.md`](01-data-sources.md).

## Ce face proiectul, concret

- **ETL**: ia CSV/XLSX brute, le încarcă în Postgres într-o zonă de *staging*
  (`raw_rows` ca JSON), apoi le normalizează în tabele tipate (în lucru).
- **Analiză**: comparații cantitative între etape (cât din volumul autorizat
  ajunge sortat? cât se procesează industrial? unde sunt pierderile?).
- **Vizualizare**: aplicație web (Next.js) care prezintă rezultatele
  (neînceput la momentul scrierii acestui document).

## De ce această alegere

- **Postgres + JSON staging** în loc de import direct în tabele tipate:
  fișierele brute au coloane inconsistente, unele lipsă, unele „Unnamed”,
  encoding latin1 și caractere NUL. Staging-ul ca JSON permite ingestie
  rezilientă, validare ulterioară, fără pierdere de date.
- **Python + pandas** în loc de ETL în pur SQL: profilarea și curățarea
  fișierelor brute sunt mai rapid de iterat în pandas.
- **Next.js** pentru frontend: ecosistem familiar, deploy ușor, suport bun
  pentru rendering interactiv (graficele vor folosi Recharts sau D3).

## Stare actuală (2026-05-14)

| Componentă             | Stare                                                       |
|------------------------|-------------------------------------------------------------|
| Ingestie raw → JSON    | Funcțională (`etl/import_raw_csv.py`)                       |
| Normalizare → tabele tipate | În proiectare                                          |
| Schemă DB documentată  | Doar staging (`import_batches`, `import_files`, `raw_rows`) |
| Comparații între etape | Embrionar (vezi `outputs/comparatii_output/` legacy)        |
| Frontend               | Neînceput                                                   |

## Pentru cititor

Documentele din `docs/` sunt scrise pentru a fi citite în ordine numerică.
Decizii punctuale (de ex. „de ce am ales staging JSON”) sunt în
`03-decisions/`, fiecare cu data luării.
