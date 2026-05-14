# 01 — Surse de date

## Origine

Datele provin din evidențele unei firme reale care exploatează și procesează
lemn în județul BLR (Bistrița? Brașov? — **de confirmat în
[`04-open-questions.md`](04-open-questions.md)**). An de referință: 2024,
parțial și 2023.

Formatele primite sunt amestec de CSV și XLSX, cu probleme tehnice tipice:
- encoding `latin1` (nu UTF-8),
- caractere NUL (`\x00`) presărate în fișiere CSV,
- coloane fără nume (`Unnamed: N`) sau cu antet duplicat,
- separator inconsistent (uneori `,`, uneori `;`, detectat automat în
  `pd.read_csv(sep=None, engine="python")`).

## Etapele lanțului forestier

### Etapa 1 — Autorizare (pre-exploatare)

- **Fișier canonic**: `volum autorizat 2024 cu natura produs.csv`
- **Ce reprezintă**: volumul autorizat oficial pentru exploatare.
- **Granularitate**: lună × județ × specie × sortiment × natura produsului ×
  felul tăierii.
- **Observații**: deja agregat. Nu există rânduri per autorizație individuală,
  doar sume.

### Etapa 2 — Platforma forestieră

- **Fișier canonic**: `transformat platforma BLR 2024 SORTARE corect.csv`
- **Ce reprezintă**: sortarea primară a lemnului brut după exploatare.
- **Input**: lemn brut exploatat.
- **Output sortare**:
  - lemn de foc,
  - buștean gater,
  - lemn pentru construcții rurale.
- **Observații**: nu include rezultate industriale complexe (acelea sunt în
  etapa 3).

### Etapa 3 — Depozit / procesare

- **Fișier canonic**: `depozit_BLR_2024_sortare_debitare.csv`
- **Ce reprezintă**: procesarea industrială downstream.
- **Input**: lemn din platforme/depozite.
- **Output procesare**:
  - cherestea,
  - rumeguș,
  - coajă,
  - lăturoaie,
  - tocătură.

## Folderele de date (după restructurare)

Sub `data/raw/` (gitignored):

| Folder              | Conținut (interpretare provizorie)                          |
|---------------------|-------------------------------------------------------------|
| `folder_csv/`       | Master dump cu toate CSV-urile primite (~1.2 GB)            |
| `intrari/`          | Intrări de lemn brut                                        |
| `stocuri/`          | Stocuri pe perioade                                         |
| `transformari/`     | Date despre transformări (probabil etapa 2 → 3)             |
| `pierderi/`         | Pierderi tehnologice                                        |
| `miscare_transport/`| Mișcări / transport între platforme și depozite             |
| `comercial_utilizare/` | Date comerciale / utilizare finală                       |

Sub `outputs/` (gitignored, generat):

| Folder              | Conținut                                                    |
|---------------------|-------------------------------------------------------------|
| `comparatii_output/`| Rezultate ale comparațiilor între surse (`*_ONLY.csv` etc.) |
| `produse_output/`   | Outputuri pe categorii de produse                           |

> **Avertisment**: clasificarea raw vs. output de mai sus este interpretarea
> mea pe baza numelor de folder și a câtorva fișiere inspectate. **Trebuie
> confirmată** prin inspecție atentă a conținutului. Vezi
> [`04-open-questions.md`](04-open-questions.md).

## Volum aproximativ

Total ~2.1 GB. Cel mai mare folder: `folder_csv/` (~1.2 GB). Din acest motiv
**niciun fișier raw nu se urcă pe GitHub** (vezi `.gitignore`).
