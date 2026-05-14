# 2026-05-14 — Structură inițială a repository-ului

## Context

Înainte de această dată, proiectul era un folder plat cu ~10 directoare de
date mixate cu cod (`script.py`) și o singură notă (`flow.md`). Numele
folderelor conțineau spații și caracterul `:`, ceea ce a rupt path-urile în
shell și Python.

Nu exista repo git, nu exista venv, nu exista .gitignore. Credentialele DB
erau hardcodate în `script.py`.

## Decizii

### 1. Cod vs. date, separate

Toate datele intră sub `data/`:
- `data/raw/` — fișierele primite, **gitignored**;
- `data/processed/` — output ETL intermediar, **gitignored**;
- `data/reference/` — lookup tables mici (specii, județe etc.), **commit-abil**.

Codul intră sub `etl/`, schema DB sub `db/schema/`, frontend sub `frontend/`.

**De ce**: separarea preview-curentă (cod versionat, date locale) este
standardul de fapt în data engineering. Permite ștergerea/regenerarea datelor
fără să atingem codul, și permite clonarea repo-ului fără a transfera GB-uri.

### 2. Toate datele rămân local; doar codul / schema / docs pe GitHub

GitHub nu primește `data/raw/` (1.2 GB doar `folder csv`).

**De ce**:
- limita GitHub e 100 MB per fișier, 5 GB per repo recomandat;
- datele provin de la o firmă reală — confidențialitate;
- versionarea CSV-urilor mari ar transforma `git clone` într-un download de
  ore (LFS ar muta problema fără să o rezolve).

**Trade-off**: cineva care clonează repo-ul nu poate rula ETL-ul fără să
primească datele separat. Acceptabil pentru o licență. Se poate adăuga
`data/samples/` cu primele 100 rânduri per fișier dacă apare nevoia de
reproducibilitate.

### 3. Folderele cu nume problematice — redenumite

`comercial : utilizare` → `comercial_utilizare`
`miscare : transport`  → `miscare_transport`
`produse : output`     → `produse_output`
`folder csv`           → `folder_csv`

**De ce**: `:` și spațiile rup interpolarea în shell (`cd data/raw/folder
csv` necesită ghilimele), forțează `quote` peste tot în Python, și sunt
incompatibile cu unele tool-uri Linux (transport potențial spre Docker).

### 4. Două foldere mutate la `outputs/`, nu la `data/raw/`

`comparatii_output/` și `produse : output/` au nume + conținut (`*_ONLY.csv`,
`aggregated_differences.csv`) care indică *outputuri generate*, nu surse
brute.

**De ce le separăm**: o sursă raw e ce primești, un output e ce produci. Dacă
le ținem amestecate, regenerarea outputurilor (ștergem `outputs/` și rerulăm)
ar șterge accidental date originale.

**Incert**: clasificarea e bazată pe inspecție rapidă. Trebuie confirmată
manual. Vezi `04-open-questions.md`.

### 5. Credentialele DB → `.env`

`script.py` avea `password="pass123"` în clar. Acum citim din `.env`
(gitignored), cu `.env.example` ca template.

**De ce**: dacă acel commit ar fi ajuns pe GitHub public, parola ar fi fost
în istoric pentru totdeauna (chiar dacă ștearsă într-un commit ulterior).

### 6. Documentația în `docs/`, în Markdown, structurată numeric

`00-overview`, `01-data-sources`, `02-pipeline`, `03-decisions/`,
`04-open-questions`.

**De ce**: lucrarea de licență va fi scrisă de la zero pe baza acestor
documente. Pentru a evita ton academic artificial sau text generat AI în
final, sursele trebuie să fie scurte, declarative, cu motivul explicit
("**De ce**:"), nu prozaice.

Deciziile primesc fișiere proprii datate (stil ADR — Architecture Decision
Record — light) pentru a putea reconstrui ulterior *când* și *de ce* s-a
luat o anumită decizie.

## Ce am respins

- **`src/` ca rădăcină pentru tot codul**: prea generic pentru un proiect cu
  ETL + frontend + DB. Preferăm denumiri semantice: `etl/`, `db/`, `frontend/`.
- **Monorepo cu workspaces**: overengineering pentru o licență.
- **Docker compose acum**: amânat. Vom adăuga doar dacă DB-ul devine greu de
  partajat sau de reprodus.
- **DVC / git-lfs pentru date**: amânat. Riscul „date pe GitHub” se rezolvă
  mai simplu cu `.gitignore`.
