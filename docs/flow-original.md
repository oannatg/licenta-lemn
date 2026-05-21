> ⚠️ **ARHIVAT (2026-05-21)** — document istoric, NU sursă curentă.
>
> Aceasta este nota originală a fluxului (2026-05-14), modelul naiv în **3
> etape** (autorizare → platformă → depozit), cu care a început proiectul.
> Analiza ulterioară a datelor a arătat un flux mult mai bogat (~12 etape,
> cu PP, 4 trasee de expediere, 4 contexte de comercializare etc.).
>
> **Superseded de** [`05-semantic-analysis.md`](05-semantic-analysis.md).
> Păstrat intenționat ca **punct de plecare al discovery trail-ului** —
> are valoare academică pentru a arăta cum s-a rafinat înțelegerea. Vezi
> [`10-reconciliation-audit.md`](10-reconciliation-audit.md).
>
> Notă: fișierul `depozit_BLR_2024_sortare_debitare.csv` menționat mai jos
> are de fapt numele `transformat DEPOZIT BLR 2024 SORTARE_DEBITARE.csv`.

# FLOW DATE FORESTIERE

## 1. AUTORIZARE

### Fisier canonical
volum autorizat 2024 cu natura produs.csv

### Reprezinta
Volumul autorizat pentru exploatare.

### Nivel
Pre-exploatare.

### Observatii
- include natura produsului
- include felul taierii
- agregare pe luna/judet/specie/sortiment

---

## 2. PLATFORMA FORESTIERA

### Fisier canonical
transformat platforma BLR 2024 SORTARE corect.csv

### Reprezinta
Sortare primara a lemnului dupa exploatare.

### Input
Lemn brut exploatat.

### Output
- lemn foc
- bustean gater
- lemn constructii rurale

### Observatii
Nu include rezultate industriale complexe.

---

## 3. DEPOZIT / PROCESARE

### Fisier canonical
depozit_BLR_2024_sortare_debitare.csv

### Reprezinta
Procesare industriala.

### Input
Lemn din platforme/depozite.

### Output
- cherestea
- rumegus
- coaja
- laturoaie
- tocatura

### Observatii
Etapa industriala downstream.