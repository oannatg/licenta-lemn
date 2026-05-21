# 01 — Surse de date

> **Reconciliat 2026-05-21**. Versiunea inițială (2026-05-14) presupunea că
> BLR este un județ și că datele provin de la o singură firmă, în 3 etape.
> Ambele s-au dovedit greșite. Vezi
> [`10-reconciliation-audit.md`](10-reconciliation-audit.md) pentru discovery
> trail.

## Origine

Datele provin din **SUMAL** (Sistemul național de urmărire a materialelor
lemnoase din România), acoperind **toate cele 42 de județe** pentru anul
**2024** (unele fișiere conțin și 2023, filtrate la ingestie).

NU sunt datele unei singure firme — sunt evidențe naționale agregate.

### Ce înseamnă „BLR" în numele fișierelor

`BLR` = platforma **„Balanța Lemnului în România"** (parteneriat cu MMAP —
Ministerul Mediului, Apelor și Pădurilor). Fișierele cu prefix BLR sunt
**dataset-uri deja pre-procesate** pentru logica acelei platforme (sortimente
reduse, agregări), NU exporturi brute SUMAL. Vezi
[`03-decisions/2026-05-15-blr-pp-clarifications-and-raw-first-principle.md`](03-decisions/2026-05-15-blr-pp-clarifications-and-raw-first-principle.md).

Acolo unde există alternativă raw SUMAL, o preferăm (principiul „raw-first").

## Probleme tehnice ale fișierelor (toate confirmate)

- **Encoding UTF-16 LE** (nu latin1) — BOM `0xFF 0xFE`, caractere pe 2 bytes.
- **Format numeric mixt**: 22 din 24 fișiere folosesc format US (`1,064.72`),
  iar 2 (ambele de stoc) folosesc format românesc (`1.064,72`). Vezi
  [`03-decisions/2026-05-15-stoc-anomaly-romanian-format.md`](03-decisions/2026-05-15-stoc-anomaly-romanian-format.md).
- **Coloane fără nume** (`Unnamed: N`), uneori coloana de volum.
- **Separator auto-detectat** (`pd.read_csv(sep=None)`).
- **Rânduri „Grand Total"/„Total"** incluse — excluse la ingestie.

## Etapele lanțului forestier (24 fișiere canonice 2024)

Maparea completă fișier → etapă, cu nivel de încredere, este în
[`05-semantic-analysis.md`](05-semantic-analysis.md). Pe scurt:

| Etapă | Fișier canonic 2024 | Tip |
|---|---|---|
| Autorizare | `volum autorizat 2024 cu natura produs.csv` | raw SUMAL |
| Expediere (4 trasee) | `expediat APV - PF-PJ ...`, `expediat APV - depozit ...`, `EXPEDIAT DIN APV ... PP-DEPOZT ...`, `expediat pp - depozit 2024.csv` | raw SUMAL |
| Transformare platformă | `transformat platforma BLR 2024 SORTARE corect.csv` + tocare | BLR-procesate |
| Transformare depozit | `transformat DEPOZIT BLR 2024 SORTARE_DEBITARE.csv` + tocare | BLR-procesate |
| Produs finit | `PRODUS FINIT 2024.csv` | raw SUMAL |
| Procesare rezultat | `rezultat din produs finit 2024.csv` | raw SUMAL |
| Comercializare (4 contexte) | `comercializat APV ...`, `... platforma BLR ...`, `... DEPOZITE BLR ...`, `COMERCIALIZAT CU CERTIFICARE LR ...` | mixt |
| Stoc (2 niveluri) | `stoc apv 2024.csv`, `stoc depozit 2024 refacut.csv` | raw SUMAL (format RO) |
| Pierderi | `PIERDERI 2024.csv` | raw SUMAL |
| Consum propriu | `CONSUM PROPRIU 2024.csv` | raw SUMAL |
| Export (2 surse) | `expediat export 2024.csv`, `expediat pp export.csv` | raw SUMAL |
| Import (2 tipuri) | `VOLUM IMPORT extra din aviz 2024.csv`, `... intra-extra din rulaj 2024.csv` | raw SUMAL |
| Mișcare inter-depozit | `expediat depozit spre depozit (sumal).csv` | raw SUMAL |
| Referință | `coduri_fiscale.xlsx` (386 coduri — listă membership) | reference |

> **Important**: numele canonice exacte (cu spațiile duble din unele
> fișiere) sunt în `reference/canonical-headers.txt`.

## Organizarea pe disc (după cleanup)

`data/raw/folder_csv/` (~1.2 GB, gitignored) este **single source of truth**.

Folderele preliminare (`intrari/`, `stocuri/`, `transformari/`,
`miscare_transport/`, `pierderi/`, `comercial_utilizare/`) și folderul
`outputs/` legacy au fost **șterse** la cleanup-ul din 2026-05-14 (erau
duplicate verificate prin md5). Vezi
[`03-decisions/2026-05-14-initial-structure.md`](03-decisions/2026-05-14-initial-structure.md).

## Volum

`folder_csv/` ≈ 1.2 GB. Niciun fișier raw nu se urcă pe GitHub (gitignored).
