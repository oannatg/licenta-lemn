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