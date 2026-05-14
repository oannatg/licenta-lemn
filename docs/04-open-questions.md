# 04 — Întrebări deschise

Lucruri pe care încă nu le-am clarificat. Fiecare are nevoie de un răspuns
înainte de a putea continua etapa următoare. Le marcăm `[ ]` dacă sunt
deschise, `[x]` dacă închise (cu link la `03-decisions/`).

## Despre date

- [ ] **Ce înseamnă „BLR” din numele fișierelor?**
  Județul? O abreviere internă a firmei? Afectează cum titulăm graficele și
  cum descriem domeniul.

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

## Despre setup local

- [ ] **Versiunea Python**: 3.9.6 (system) este în EOL. Trecem la 3.11+ via
  pyenv sau brew? Acum funcționează, dar dacă vreo dependență nouă cere
  3.10+, va deveni blocant.

- [ ] **PostgreSQL versiune și configurare locală** nu sunt încă
  documentate. Adăugăm `db/README.md` cu pași de bootstrap.
