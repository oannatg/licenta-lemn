# 04 — Întrebări deschise

Lucruri pe care încă nu le-am clarificat. Fiecare are nevoie de un răspuns
înainte de a putea continua etapa următoare. Le marcăm `[ ]` dacă sunt
deschise, `[x]` dacă închise (cu link la `03-decisions/`).

## Despre date

- [x] **Ce înseamnă „BLR” din numele fișierelor?** Răspuns parțial confirmat:
  `BLR` ≠ județ și ≠ firmă (toate fișierele „BLR” conțin toate 42 de
  județe). Ipoteză HIGH: `BLR` = **„Balanța Lemnului Rotund”**, o
  metodologie națională de raportare cu 3 restricții (fond forestier
  doar, 2 sortimente, rollup anual). Vezi
  [decizia 2026-05-14](03-decisions/2026-05-14-autorizare-canonical-and-blr-meaning.md).
  **Rămas de confirmat**: acronimul oficial (cu coordonator sau cu SUMAL),
  și dacă în context operațional (platformă/depozit) „BLR” tot e
  metodologie sau simplu prefix.

- [ ] **Ce înseamnă „PP” în `expediat pp - depozit 2024.csv` și
  `EXPEDIAT DIN APV CU NATURA PP-DEPOZT 2023-2024.csv`?** (BLOCANT pt. săpt. 1)
  Ipoteze: Persoană Particulară / Proprietate Privată / Punct Postare.
  Test: enumerează valorile distincte din `Nume Proprietate Tip` în file.

- [ ] **Relația dintre `EXPEDIAT DIN APV ... PP-DEPOZT` și
  `expediat APV - depozit ... categorie proprietar`** (BLOCANT pt. săpt. 1)
  Sunt seturi disjuncte (de unit) sau două proiecții ale aceluiași set?
  Test: compară sumele de volum pe (lună, județ, specie).

- [ ] **`comparatii_output/` și `produse : output/` sunt cu adevărat outputuri
  generate, sau conțin date primite ca atare?**
  Le-am mutat în `outputs/` pe baza numelor. Trebuie confirmat prin
  inspecție: dacă există rânduri „brute” inexistente în `data/raw/`, atunci
  greșit clasificate.

- [ ] **Anul exact al datelor.**
  `flow.md` zice 2024. `BLR autorizat 2023.csv` indică și 2023. Acoperim
  ambii ani sau doar 2024?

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

- [ ] **Există deja date în `raw_rows`?** Dacă da, scriptul trebuie făcut
  idempotent înainte de o nouă rulare, altfel duplică tot.

- [ ] **Strategia de normalizare**: tabel tipat per etapă (3 tabele) sau un
  singur tabel `fapt_volum` cu coloană `etapa` (1 tabel + 1 enum)?
  Trade-off: simplu vs. flexibil pentru comparații.

## Despre frontend (mai târziu)

- [ ] **Cui se adresează vizualizarea?** Comisia (academic) sau utilizator
  intern al firmei (practic)? Schimbă tot tonul UI-ului.

- [ ] **Biblioteca de grafice**: Recharts (simplu, declarative) vs. D3
  (flexibil, complex). De decis la momentul implementării.

## Despre flux & semantică (adăugate 2026-05-14)

- [ ] **Diferența numerică 308,656 m³ (1.7%) între `BLR autorizat 2024` și
  `volum autorizat 2024 cu natura produs`**: distribuită uniform peste toate
  cele 12 categorii NATURA PRODUS (raport per categorie 0.96–0.99). NU e
  explicată de o categorie absentă. Ipoteze: (a) versionare temporală — BLR
  exportat înainte ca toate autorizările 2024 să fie finalizate; (b) reguli
  de agregare cu rotunjire sau filtru prag; (c) filtrări neidentificate.
  De clarificat dacă contează pentru lucrare.

- [ ] **Relația platformă BLR ↔ depozit BLR**: lemnul trece *prin* platformă
  spre depozit (serial), sau platforma e o destinație *alternativă*
  (paralelă)? Diferă numerotarea etapelor de mai jos în consecință.

- [ ] **Diferența `transformat platforma BLR 2024 SORTARE corect.csv` (95k rânduri,
  „corect") vs. `sortat platforma BLR 2023 - 2024 SORTARE.csv` (308k, combined)**:
  totalul 2024 din al doilea = totalul din primul? Dacă nu, „corect" indică
  o corecție de date (preferăm „corect").

- [ ] **`PRODUS FINIT 2024.csv` (perspectivă firmă/COD FISCAL) vs.
  `rezultat din produs finit 2024.csv` (perspectivă operațională)**:
  reprezintă același eveniment din unghiuri diferite, sau procese
  diferite? Test: Σ volum per (luna, sortiment) trebuie să fie egală.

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
