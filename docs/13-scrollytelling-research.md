# 13 — Research scrollytelling & data storytelling (aplicat)

> **Scop**: înainte de a implementa paginile, fixăm principiile de ritm,
> structură, pacing, tranziții, UX și layout editorial. Aplicate concret la
> structura noastră în 6 părți (vezi `12-frontend-architecture-proposal.md` §C).
>
> Surse: The Pudding (process docs + „democracy"), NYT Snow Fall / The
> Upshot, Reuters Graphics, scrollama.js, ghiduri 2026 (vezi §Surse).

## A. Principii fundamentale (din exemplele bune)

1. **Restraint beats spectacle.** NU fiecare secțiune are nevoie de animație.
   Când efectul de scroll distrage de la poveste, lucrează împotriva ei.
   The Pudding lasă **datele să ducă greutatea**, cu design reținut.
   → Pentru noi: grafice clare > animații spectaculoase. Se aliniază cu
   „explainability > grafice complexe".

2. **Reader controls pace, author controls sequence.** Cititorul derulează
   în ritmul lui, dar autorul decide ORDINEA în care apar lucrurile.
   → Structura noastră în acte e secvența; cititorul alege viteza.

3. **Tone matches subject.** Formatul amplifică ce spune conținutul, nu se
   luptă cu el. Subiect serios (transparență forestieră) → pacing
   deliberat, ton sobru, NU „digital magic" gratuit.

4. **Data IS the narrative**, nu doar o ilustrează. Scrollul prin imaginea
   de ansamblu, cu detalii care „aterizează" la momentul potrivit.

## B. Mecanica „sticky graphic" (pattern-ul central)

Pattern-ul standard (folosit de NYT, Pudding, Reuters):

```
┌────────────────────────────────────────┐
│  [text step 1]   │                      │
│                  │   GRAFIC STICKY      │  ← graficul rămâne fix
│  [text step 2]   │   (se schimbă pe     │     în viewport
│                  │    măsură ce         │
│  [text step 3]   │    step-urile trec)  │  ← se "dezlipește" după
│                  │                      │     ultimul step
└────────────────────────────────────────┘
```

- Fiecare „step" (secțiune de text) declanșează o funcție când intră în
  viewport → schimbă vizualul.
- Implementare: `react-intersection-observer` (echivalentul scrollama.js;
  ambele folosesc `IntersectionObserver` pentru performanță, NU evenimente
  de scroll).
- Graficul e `position: sticky`; textul curge pe lângă el.

## C. Pacing & ritm — recomandări pentru structura noastră

Ideea: alternăm **momente de respirație** (text, un singur număr mare) cu
**momente de densitate** (grafic interactiv). NU bombardăm cu grafice
consecutive.

| Secțiune | Ritm propus | Densitate vizuală |
|---|---|---|
| **Prolog** | Lent, deliberat. Text + 1 număr mare (18.5M m³). | Joasă — construim tensiune |
| **Act 1 (flux)** | Mediu. Graficul balanței se „construiește" pe scroll. | Medie |
| **Act 2 (geografie)** | Mediu. Harta se colorează progresiv. | Medie-înaltă |
| **Act 3 (transformare)** | Mediu. | Medie |
| **Act 4 (anomalii)** ⭐ | **Lent, greu.** Pacing deliberat = gravitatea subiectului. | Înaltă dar explicată pas cu pas |
| **Act 5 (comerț)** | Mediu-rapid. Hărți + bare. | Medie |
| **Epilog** | Lent. Recapitulare, text. | Joasă |

> Actul 4 (anomalii/transparență) merită **pacing-ul cel mai lent** —
> exemplul „dark tones + deliberate pacing create tension" se potrivește cu
> seriozitatea temei (erori de date, contrasensuri).

## D. Tranziții — ce folosim, ce evităm

**Folosim** (purposeful):
- **Triggered build**: graficul/harta se construiește în sincron cu scrollul
  (bare care cresc, județe care se colorează). Se simte intenționat.
- **Highlight/focus**: aceeași vizualizare, dar evidențiem progresiv o parte
  (ex. Suceava pe hartă, apoi top 10).
- **Fade simplu** între grafice diferite în același sticky container.

**Evităm** (per „restraint" + „nu overengineering"):
- Parallax gratuit.
- Animații D3 custom complexe (utilizatorul a exclus explicit).
- Scroll-jacking (preluarea controlului scroll-ului).
- Tranziții care durează mai mult decât atenția cititorului.

## E. Layout editorial

- **Desktop-first** (decis): two-column — text scrollabil (stânga, ~40%),
  grafic sticky (dreapta, ~60%). Pattern editorial clasic.
- **Lățime de lectură confortabilă** pentru text (~60-70 caractere/rând).
- **Tipografie**: ierarhie clară (titlu act → text → caption grafic).
  Serif pentru text narativ (senzație editorială), sans pentru date/cifre.
- **Spațiu alb generos** între acte — fiecare act „respiră".
- **Un singur accent de culoare** pentru date (+ neutru); culori semantice
  doar unde adaugă sens (ex. roșu pentru pierderi/anomalii).
- **Progress indicator** (bară subțire sus) — cititorul știe unde e în poveste.

## F. Accesibilitate & fallback (se aliniază cu raw-first!)

Best practice care **întărește filosofia noastră de transparență**:
- **Versiune statică / „Skip to content"**: povestea trebuie să aibă sens
  chiar dacă animațiile nu rulează. Pentru sensibilitate la mișcare
  (`prefers-reduced-motion`) → dezactivăm animațiile, păstrăm graficele.
- **Text readable de screen-readers**; grafice cu `alt`/descrieri text.
- **Keyboard navigation**: povestea funcționează fără mouse.
- **Tabele ca fallback** pentru fiecare grafic (ca BLR — diagram + tabel) —
  bonus: transparența datelor brute, exact diferențiatorul nostru.

> Fallback-ul static + tabelele nu sunt doar accesibilitate — sunt
> **expresia principiului raw-first**: cine vrea cifrele exacte le are.

## G. Anti-patterns (de evitat explicit)

- Dashboard cu 10 grafice pe un ecran (BI tool) — NU asta vrem.
- Animație de dragul animației.
- Grafice fără text care să le explice „so what".
- Forțarea unui Sankey pe date care nu sunt aciclice (vezi `11` §D).
- Mobile-first care diluează experiența desktop.

## H. Recomandare de implementare (ritm de construcție)

Per `12` §F, dar cu accent editorial:
1. Întâi **scheletul narativ** (text + secțiuni goale + sticky container) —
   să simțim ritmul ÎNAINTE de a rafina graficele.
2. Apoi graficele, unul câte unul, fiecare cu „so what"-ul lui.
3. La final: pacing pass — citim toată povestea și ajustăm respirația.

> Lecție din research: **scheletul de pacing se simte înainte de a avea
> graficele finale**. Construim narațiunea ca pe un articol editorial, nu
> ca pe un dashboard la care adăugăm text.

## I. Exemple de referință (pentru inspirație, NU de copiat)

- **The Pudding — „democracy" (145 ani de discursuri)**: design reținut,
  datele duc greutatea. Model pentru Actul 4.
- **NYT Snow Fall**: primul scrollytelling celebru — dar atenție, e mai
  „spectacol"; noi vrem mai sobru.
- **Reuters Graphics / The Upshot**: rigoare + claritate editorială.
- **Our World in Data**: grafice simple, explicate, accesibile — cel mai
  apropiat de tonul nostru academic.

## Surse

- The Pudding — how to implement scrollytelling (process)
- scrollama.js (IntersectionObserver pattern)
- Ghiduri 2026: Maglr, Shorthand, Flourish, KDnuggets (beyond dashboards)
- NYT Snow Fall, The Upshot, Reuters Graphics (exemple de referință)
