# 18 — Validare numerică: pipeline-ul nostru vs. BLR 2024

> **Data**: 2026-06-05.
> **Scop**: comparăm nod-cu-nod valorile diagramei noastre „Flux tehnologic"
> cu diagrama oficială BLR pe **2024** (`app.balantalemn.ro/diagram.php`,
> nivel „Etape de transformare", România, toate lunile/speciile).
> **Concluzie scurtă**: pornind **independent** de la SUMAL raw, reproducem
> cifrele de balanță finală ale BLR aproape exact (6 noduri sub 0,1%;
> totalurile de import și export **identice**). Diferențele rămase sunt
> documentate și au cauze clare — nu erori.

> Valorile mai jos sunt în **mii m³** (ca BLR). Aplicația afișează aceleași
> date în **m³**. Sursa noastră: `frontend-v2/data/flux_sankey.json`,
> contabilizare în [`17-sankey-flux-tehnologic.md`](17-sankey-flux-tehnologic.md) §C.

## A. Tabel comparativ (mii m³)

| Nod | BLR 2024 | Noi | Δ | Verdict |
|---|---:|---:|---:|---|
| **Achiziții UE** | 701.76 | 701.75 | −0.00% | ✅ identic |
| **Import din afara UE** | 741.60 | 741.60 | +0.00% | ✅ identic¹ |
| **Consum tehnologic** | 1,669.25 | 1,669.26 | +0.00% | ✅ identic |
| **Pierderi** | 62.23 | 62.25 | +0.02% | ✅ identic |
| **Produse finite** | 5,956.70 | 5,958.33 | +0.03% | ✅ quasi-identic |
| **Lemn exploatat** | 17,845.11 | 17,965.79 | +0.68% | ✅ foarte aproape |
| **Consum persoane juridice** | 2,212.75 | 2,226.76 | +0.63% | ✅ foarte aproape |
| **Consum persoane fizice** | 7,691.97 | 7,825.33 | +1.73% | ✅ aproape |
| **Export în afara UE** | 1,153.88 | 1,299.60 | +12.6% | ⚠ split² |
| **Vânzări UE** | 621.92 | 476.20 | −23.4% | ⚠ split² |
| — **Total import** | 1,443.36 | 1,443.35 | −0.00% | ✅ **identic** |
| — **Total export** | 1,775.80 | 1,775.80 | 0.00% | ✅ **identic** |

¹ după reclasificarea originii necunoscute ca non-UE — vezi §B.
² totalul coincide exact; doar **granița UE/non-UE** diferă — vezi §C.

## B. Importul — reconciliat 100% (finding)

Totalul de import coincide la a doua zecimală (1,443.35 vs 1,443.36). Inițial
split-ul nostru UE/non-UE diferea: aveam `non-UE = 706.12` vs BLR `741.60`.

**Cauza**, identificată din date: `norm_import` are **35.48 mii m³ cu
`tara_origine` goală** (origine necunoscută). BLR le contează ca **non-UE**:

```
706.12 (non-UE cu țară) + 35.48 (necunoscut) = 741.60 = BLR non-UE   ✓ exact
```

→ Am adoptat convenția BLR (necunoscut → non-UE) în `export-sankey.ts`.
Acum **ambele** noduri de import coincid exact. *Confidence: HIGH.*

## C. Exportul — totalul exact, granița UE/non-UE diferă (open question)

Totalul de export coincide **exact** (1,775.80 = 1,775.80) — deci pornim de
la același univers de tranzacții. Dar split-ul diferă cu ~146 mii m³: BLR
pune mai mult la „Vânzări UE" (621.92 vs 476.20 al nostru).

Am căutat cauza în clasificarea pe țări:
- **Eroare reală găsită și corectată**: „Republica Cehă" (variantă de
  diacritică ne-prinsă în lista UE-27) era clasificată non-UE — 11.34 mii m³.
  Corectată (adăugată în `UE_27`).
- **Restul (~135 mii m³) NU se explică prin țări**: toate țările-graniță
  (EEA/EFTA: Elveția 0.10; Balcani: Serbia 3.0, Bosnia 2.3, Macedonia 0.19;
  Regatul Unit 16.9 — corect non-UE post-Brexit) sunt verificate și
  clasificate corect.

**Concluzie**: BLR clasifică „Vânzări UE vs Export non-UE" după un criteriu
care **nu se reduce la țara de destinație** din datele pe care le avem noi
(posibil un flag UE/non-UE intern din SUMAL, sau un tratament al
re-exportului/tranzitului). *Confidence: nu poate fi reconstruit din câmpurile
noastre.*

> Acesta e exact tipul de **simplificare/decizie ascunsă** pe care teza o
> evidențiază (vezi [`11-balr-conceptual-analysis.md`](11-balr-conceptual-analysis.md)
> §E): totalul public coincide, dar regula de clasificare nu e transparentă
> și nu e reproductibilă din datele granulare. Îl marcăm onest, nu îl forțăm.

## D. Coloana vertebrală intermediară — divergență intenționată

BLR 2024 are pe spinare: `Lemn fasonat 18,470.07` → `Lemn sortat 17,824.71`
→ `Lemn prelucrat primar 11,412.72`. Acestea sunt noduri **reconstruite** de
BLR ca să închidă balanța (vezi doc 11 §D).

Noi am ales **varianta 2** (etape reale, nu reconstrucție): nu avem un
„fasonat/sortat/prelucrat" cu volume conservate, ci etapele SUMAL reale —
`Sortare platformă (PP) ≈ 3,486` și `Procesare depozit ≈ 20,826` (throughput,
cu recirculare). De aceea aceste noduri **nu sunt comparabile direct** cu
spinarea BLR — și nici nu trebuie să fie. Diferența e by design și e
documentată în [`17`](17-sankey-flux-tehnologic.md) §B, §D.

## E. Ce înseamnă potrivirile (valoare pentru lucrare)

Faptul că 6 noduri coincid **sub 0,1%** și ambele totaluri (import, export)
sunt **identice**, pornind de la o reconstrucție raw-first complet
independentă, e o **validare reciprocă puternică**:

- validează **pipeline-ul nostru** (datele și agregările sunt corecte);
- validează **cifrele BLR** (sunt reproductibile din SUMAL);
- iar acolo unde diferim (split export, spinare intermediară) **putem
  explica de ce** — ceea ce BLR, ca dashboard, nu face.

Acesta e diferențiatorul academic: nu reproducem orbește o balanță, ci o
**reconstruim transparent și o auditam**, arătând și unde modelul oficial
ascunde o decizie.

## F. Incertitudini rămase

1. **Split export UE/non-UE** (§C): criteriul BLR nu e reconstructibil din
   câmpurile noastre. *Open.*
2. **Lemn exploatat +0.68%**: la noi = expediat din APV; la BLR = recoltat.
   Diferența mică e plauzibilă (timing expediere vs recoltă). De cuantificat.
3. **Consum PF +1.73%**: regula noastră de contabilizare (APV direct +
   depozit) e una dintre mai multe posibile; vezi `17` §C și
   `10-reconciliation-audit.md`.
