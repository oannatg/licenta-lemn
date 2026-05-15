# 2026-05-15 (sesiunea 2) — Anomalie stoc: 2 fișiere folosesc format numeric românesc

## Simptom

După rularea pipeline-ului Tier 2, `norm_stoc` avea Σ = **1,584,688,318 m³**
(1.58 miliarde) — improbabil de mare (de ~85× volumul autorizat anual).

Distribuția per lună era foarte constantă (~117M m³/lună la depozit), ceea
ce sugerează snapshot-uri independente (NU cumulative).

Distribuția volumelor avea cap suspect la 100,000 (0 rânduri ≥100k, doar
84 între 99k-100k).

## Cauză root

Cele 2 fișiere de stoc folosesc **format numeric românesc**:
- thousands separator = `.` (punct)
- decimal separator = `,` (virgulă)

Restul de 22 din 24 fișiere canonice folosesc format **US English**:
- thousands separator = `,` (virgulă)
- decimal separator = `.` (punct)

`pd.read_csv(thousands=",")` (folosit uniform) interpretează greșit:
- `'39,00'` (RO = 39.00) → **3900** (US: 39 thousands + 00)
- `'0,09'` (RO = 0.09) → **9** (US: 0 thousands + 09)
- `'5.501.554,21'` (RO = 5,501,554.21) → ??? (multiple thousands incorect)

## Detectare automată

Script de detectare format pe primele 200 rânduri:

| Fișier | Format detectat |
|---|---|
| `stoc apv 2024.csv` | **RO** (ro_dot_thousands=2, ro_dec=98) |
| `stoc depozit 2024 refacut.csv` | **RO** (ro_dot_thousands=10, ro_dec=90) |
| Restul (22 fișiere) | **US** |

## Fix aplicat

`etl/_common.py::read_sumal_csv` acceptă acum parametru `number_format`:
- `"us"` (default) — `thousands=","`
- `"ro"` — `decimal=",", thousands="."`

`etl/load_staging_stoc.py` actualizat să folosească `number_format="ro"`.

## Cifre după fix

| Tabel | Înainte (buggy) | După fix | Reducere |
|---|---|---|---|
| `staging_stoc_apv` | 178,555,364 m³ | 8,218,702 m³ | ÷21.7 |
| `staging_stoc_depozit` | 1,406,132,954 m³ | 80,291,474 m³ | ÷17.5 |
| `norm_stoc` total | 1,584,688,318 m³ | **88,510,177 m³** | — |

### Validare date integrity

Σ stoc_depozit după excluderea rândului `Grand Total` = **80,291,474.46 m³**.
Valoarea din rândul `Grand Total` (excluded) în fișier = **80,291,470.57 m³**.
Diferență = ~4 m³ (rounding) → confirmă că Σ_other = Grand Total ⇒ date
internal consistent.

### Plauzibilitate semantică

- **stoc depozit medie lunară** = 80.29M / 12 ≈ **6.7M m³** — plauzibil
  pentru stocuri industriale forestiere naționale.
- **stoc apv medie lunară** = 8.22M / 12 ≈ **685k m³** — plauzibil pentru
  lemn autorizat dar neexploatat în orice moment.
- Valori negative la depozit (min `-98,117.66 m³`) — probabil ajustări
  retroactive de inventar.
- Max valori per cell (5.5M m³ la IALOMIȚA, lemn de foc, luni 11-12) —
  suspect dar nu imposibil; merită verificat dacă apar erori de
  introducere.

## Implicații pentru proiect

1. **`_common.read_sumal_csv` are acum API multi-format** — corect arhitectural.
   Documentat în docstring + acest decision doc.
2. **Inconsistența formatului între fișiere** e un finding semantic real —
   probabil cei 2 fișiere de stoc au fost exportate dintr-un alt tool decât
   restul (Excel cu locale RO vs SQL export cu locale US). Documentat ca
   referință pentru ETL viitor.
3. **Validare**: orice fișier nou trebuie verificat pentru format înainte
   de a fi încărcat. Script `etl/` ar putea avea o funcție utility
   `detect_format()` apelată automatic (TODO opțional).

## Lecție generalizată

Acesta este al treilea bug numeric major în această sesiune:
1. Latin1 vs UTF-16 LE (2026-05-14).
2. Lipsa `thousands=","` pe BLR autorizat (2026-05-14, prima corecție).
3. RO format pe stoc files (2026-05-15, această corecție).

Pattern comun: **datele SUMAL au inconsistențe de formatare** care nu sunt
vizibile la inspecția superficială. Toate sumele care par „prea mari" sau
„prea mici" merită verificate prin comparare cu rândul Grand Total dacă
există.
