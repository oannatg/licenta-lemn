# 04 — Întrebări deschise

Lucruri pe care încă nu le-am clarificat. Fiecare are nevoie de un răspuns
înainte de a putea continua etapa următoare. Le marcăm `[ ]` dacă sunt
deschise, `[x]` dacă închise (cu link la `03-decisions/`).

## Despre date

- [x] **Ce înseamnă „BLR” din numele fișierelor?** **REZOLVAT 2026-05-15**:
  `BLR` = platforma **„Balanța Lemnului în România"** (parteneriat cu MMAP).
  Fișierele cu prefix BLR sunt **dataset-uri deja prelucrate** pentru logica
  acelei platforme — NU exporturi brute SUMAL. Implicații: scopul acestui
  proiect NU este reproducerea logicii BLR; se preferă datele raw SUMAL
  oriunde sunt disponibile, iar pentru etape unde există doar BLR
  (platformă/depozit transformări) se folosesc cu caveat documentat.
  Detalii: [decizia 2026-05-15](03-decisions/2026-05-15-blr-pp-clarifications-and-raw-first-principle.md).

- [x] **Ce înseamnă „PP” în `expediat pp - depozit 2024.csv` și
  `EXPEDIAT DIN APV CU NATURA PP-DEPOZT 2023-2024.csv`?**
  **REZOLVAT 2026-05-15**: `PP` = **Platformă Primară**.
  Motivație: în alte flow-uri există explicit fișiere `platforma BLR`,
  dar în flow-urile de expediere nu apare cuvântul „platformă" deși
  logistic acolo trece lemnul post-sortare primară. Semantic, „expediat
  pp → depozit" = Platformă Primară → Depozit. Datele și sortimentele
  (8 distincte vs. 2 în BLR-procesate) confirmă fluxul intermediar.
  Confidence: MEDIUM-HIGH — eticheta literală „Platformă Primară" nu
  apare ca valoare în nicio coloană, inferența rămâne semantică.
  Detalii: [decizia 2026-05-15](03-decisions/2026-05-15-blr-pp-clarifications-and-raw-first-principle.md).

- [ ] **Relația dintre `EXPEDIAT DIN APV ... PP-DEPOZT` și
  `expediat APV - depozit ... categorie proprietar`** (rămâne deschis)
  Cu PP = Platformă Primară clarificat, întrebarea devine:
  - `EXPEDIAT DIN APV ... PP-DEPOZT` = lemne care trec APV → PP → DEPOZIT
    (cu PP intermediar);
  - `expediat APV - depozit ...` = lemne care merg APV → DEPOZIT direct
    (sărind PP)?
  Sau sunt suprapuneri (același eveniment, două proiecții)?
  Test: compară sumele de volum pe (lună, județ, specie).

- [ ] **`comparatii_output/` și `produse : output/` sunt cu adevărat outputuri
  generate, sau conțin date primite ca atare?**
  Le-am mutat în `outputs/` pe baza numelor. Trebuie confirmat prin
  inspecție: dacă există rânduri „brute” inexistente în `data/raw/`, atunci
  greșit clasificate.

- [x] **Anul exact al datelor.** **REZOLVAT 2026-05-15**: Acoperim doar 2024.
  Fișierele care conțin 2023 sau combinați 2023-2024 sunt filtrate la
  ingestie pe an = 2024.

- [ ] **Granularitate temporală pe etapele 2 și 3.**
  Etapa 1 este lunar. La 2 și 3 nu am verificat. Dacă au alte granularități,
  comparațiile între etape nu se fac trivial.

- [ ] **Există un dicționar de date** (semnificația fiecărei coloane) primit
  de la firmă? Sau trebuie reconstruit prin inspecție?

- [ ] **Unitățile de măsură** sunt explicit `m³` (metru cub) peste tot, sau
  unele coloane sunt în alte unități (tone, bucăți, mc plin vs. mc steril)?

## Despre pipeline

- [ ] **Schema reală a tabelelor staging** trebuie dump-ată
  (`pg_dump -s licenta_lemn`) și pusă în `db/schema/`. DDL-ul din
  `02-pipeline.md` este inferat din `script.py`, nu confirmat.

- [x] **Există deja date în `raw_rows`?** REZOLVAT 2026-05-15: da, 5.6M
  rânduri din rularea veche cu encoding latin1 (diacritice corupte).
  Pipeline-ul nou (staging direct din CSV) NU le folosește, deci nu sunt
  blocante. Decizie pendinte: `TRUNCATE raw_rows` ca să curățăm artefactul,
  sau le lăsăm ca documentare a bug-ului inițial? **De decis la o sesiune
  viitoare** — nu blocant.

- [ ] **Strategia de normalizare**: tabel tipat per etapă (3 tabele) sau un
  singur tabel `fapt_volum` cu coloană `etapa` (1 tabel + 1 enum)?
  Trade-off: simplu vs. flexibil pentru comparații.

## Despre frontend (mai târziu)

- [ ] **Cui se adresează vizualizarea?** Comisia (academic) sau utilizator
  intern al firmei (practic)? Schimbă tot tonul UI-ului.

- [ ] **Biblioteca de grafice**: Recharts (simplu, declarative) vs. D3
  (flexibil, complex). De decis la momentul implementării.

## Despre flux & semantică (adăugate 2026-05-14)

- [ ] **Flow-ul conceptual e încă ipoteză operațională, nu adevăr SUMAL**
  (adăugat 2026-05-15). Diagrama din `05-semantic-analysis.md` cu APV →
  PP → Depozit etc. e bazată pe inferență din numele fișierelor. Validarea
  incrementală a relațiilor (în special platforma ↔ depozit, suprapunere
  APV→DEPOZIT direct vs. APV→PP→DEPOZIT) se face prin queries pe date,
  nu prin schema DB. Nu hardcodăm aceste presupuneri în normalizarea
  tabelelor. Vezi
  [decizia 2026-05-15-architectural-principles](03-decisions/2026-05-15-architectural-principles.md).


- [x] **Diferența numerică 308,656 m³ (1.7%) între `BLR autorizat 2024` și
  `volum autorizat 2024 cu natura produs`**: **NU mai investigăm**.
  Cauza e o consecință a transformărilor BLR (vezi clarificarea 2026-05-15
  că BLR e dataset pre-procesat). Pentru canonical-ul AUTORIZARE folosim
  `volum autorizat 2024 cu natura produs.csv` (raw SUMAL), iar `BLR
  autorizat 2024.csv` rămâne doar cross-check anual cu toleranță ±1.7%
  acceptată.

- [ ] **Relația platformă BLR ↔ depozit BLR**: lemnul trece *prin* platformă
  spre depozit (serial), sau platforma e o destinație *alternativă*
  (paralelă)? Diferă numerotarea etapelor de mai jos în consecință.

- [ ] **Diferența `transformat platforma BLR 2024 SORTARE corect.csv` (95k rânduri,
  „corect") vs. `sortat platforma BLR 2023 - 2024 SORTARE.csv` (308k, combined)**:
  totalul 2024 din al doilea = totalul din primul? Dacă nu, „corect" indică
  o corecție de date (preferăm „corect").

- [ ] **`PRODUS FINIT 2024.csv` vs. `rezultat din produs finit 2024.csv`**
  (parțial clarificat 2026-05-15): NU sunt aceleași evenimente din
  perspective diferite. Sunt obiecte semantice distincte:
  - `PRODUS FINIT` (35,210 rânduri) = inventar per firmă (COD FISCAL),
    o coloană sortiment, mix de primare și byproducts.
  - `rezultat din produs finit` (5,294 rânduri) = jurnal operațiuni de
    procesare cu DOUĂ perechi sortiment/subsortiment (probabil primar
    + byproduct/biomasă), fără COD FISCAL, luni în engleză (export
    diferit?).
  **Rămas de confirmat**:
  - Interpretarea perechii sortiment/sortiment ca primar+byproduct
    (alternativă: re-clasificare după proces).
  - Motivul lipsei COD FISCAL în `rezultat` (intenționat sau export
    incomplet?).
  Detalii: [decizia 2026-05-15-architectural-principles](03-decisions/2026-05-15-architectural-principles.md)
  și [05-semantic-analysis](05-semantic-analysis.md) (secțiunea Etapa 5).

- [ ] **`COMERCIALIZAT CU CERTIFICARE LR 2024.csv` overlap cu celelalte
  „comercializat *.csv"**: certificarea LR e un *flag adițional* (sumă =
  comercializat total) sau o *categorie separată* (sumă = total +
  certificat)?

- [ ] **`expediat depozit spre depozit (sumal).csv` — fără an în nume**:
  acoperă doar 2024 sau combinat? De filtrat pe `Year of Data Emitere`.

- [ ] **Coloana `Month of Creat La` vs. `Month of Data Autorizarii` vs.
  `Month of Data Emitere` vs. `Month of Data Rulaj`**: care e momentul
  *real* al evenimentului (relevant pentru grafice lunare)?

## Despre setup local

- [ ] **Versiunea Python**: 3.9.6 (system) este în EOL. Trecem la 3.11+ via
  pyenv sau brew? Acum funcționează, dar dacă vreo dependență nouă cere
  3.10+, va deveni blocant.

- [ ] **PostgreSQL versiune și configurare locală** nu sunt încă
  documentate. Adăugăm `db/README.md` cu pași de bootstrap.
