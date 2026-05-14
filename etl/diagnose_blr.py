"""Diagnostic: ce înseamnă „BLR" în numele fișierelor?

Comparăm:
  A = BLR autorizat 2024.csv               (~144k rânduri)
  B = volum autorizat 2024 cu natura produs.csv  (~364k rânduri)

Ipoteze de testat:
  H1: BLR = un județ (filtrare după Nume Judet).
      Test: BLR are doar 1 județ distinct și totalul A = totalul B filtrat la acel județ.

  H2: BLR = agregare națională a unui subset (ex. doar Lemn Rotund).
      Test: BLR are toate județele și totalul A ≈ totalul B filtrat la sortimente specifice.

  H3: BLR = o categorie de proprietar / proprietate.
      Test: BLR are valori limitate în Nume Proprietar Categorie sau Nume Proprietate Tip.

  H4: BLR ≠ filtru, ci re-cut/proiecție diferită cu unele coloane lipsă.
      (e.g. fără Month — agregare anuală)
"""

from pathlib import Path

import pandas as pd

REPO_ROOT = Path(__file__).resolve().parent.parent
FOLDER = REPO_ROOT / "data" / "raw" / "folder_csv"
OUTPUTS = REPO_ROOT / "outputs"
OUTPUTS.mkdir(exist_ok=True)


def load(name: str) -> pd.DataFrame:
    # thousands="," critic: numerele sunt în format US English (1,064.72).
    # Fără el, pd.to_numeric face NaN silent pe valorile mari → totaluri eronate.
    return pd.read_csv(
        FOLDER / name, encoding="utf-16", sep=None, engine="python", thousands=","
    )


def main() -> None:
    print("=" * 70)
    print("Loading files...")
    blr = load("BLR autorizat 2024.csv")
    volum = load("volum autorizat 2024 cu natura produs.csv")
    print(f"  BLR   autorizat 2024:        shape={blr.shape}")
    print(f"  volum autorizat 2024 (full): shape={volum.shape}")

    # BLR are coloanele numerice ca string — convertim.
    # Structura sample arată: Unnamed: 6 = sortiment ('Lemn rotund' / 'Lemn de foc'),
    # Unnamed: 7 = volum (string ce conține float).
    blr_sort_col = "Unnamed: 6"
    blr_vol_col = "Unnamed: 7"
    blr[blr_vol_col] = pd.to_numeric(blr[blr_vol_col], errors="coerce")
    volum_vol_col = "volum autorizat"
    volum[volum_vol_col] = pd.to_numeric(volum[volum_vol_col], errors="coerce")

    # Ambele fișiere conțin un rând „Grand Total" — îl excludem pentru
    # analize semantice, dar îl raportăm separat.
    blr_total_row = blr[blr["Nume Judet"] == "Grand Total"][blr_vol_col].sum()
    volum_total_row = volum[volum["Nume Judet"] == "Grand Total"][volum_vol_col].sum()
    print(f"\nRând 'Grand Total' BLR  : {blr_total_row:,.2f} m³")
    print(f"Rând 'Grand Total' volum: {volum_total_row:,.2f} m³")
    blr = blr[blr["Nume Judet"] != "Grand Total"].copy()
    volum = volum[volum["Nume Judet"] != "Grand Total"].copy()
    print(f"După excludere Grand Total — BLR: {len(blr):,} rânduri, volum: {len(volum):,} rânduri")
    print(f"\nColoana volum BLR:   {blr_vol_col!r} (convertit la numeric)")
    print(f"Coloana volum volum: {volum_vol_col!r}")
    print(f"Coloana sortiment BLR: {blr_sort_col!r}")

    print("\n" + "=" * 70)
    print("H1 + H2: distribuția județelor")
    print("=" * 70)
    blr_judets = sorted(blr["Nume Judet"].dropna().unique())
    volum_judets = sorted(volum["Nume Judet"].dropna().unique())
    print(f"BLR are {len(blr_judets)} județe distincte:")
    print(f"  {blr_judets}")
    print(f"\nvolum autorizat are {len(volum_judets)} județe distincte:")
    print(f"  {volum_judets}")
    print(f"\nJudețe în BLR DAR NU în volum: {set(blr_judets) - set(volum_judets)}")
    print(f"Județe în volum DAR NU în BLR: {set(volum_judets) - set(blr_judets)}")

    print("\n" + "=" * 70)
    print("Totaluri volum")
    print("=" * 70)
    blr_total = blr[blr_vol_col].sum()
    volum_total = volum[volum_vol_col].sum()
    print(f"Σ BLR autorizat 2024   = {blr_total:>15,.2f} m³")
    print(f"Σ volum autorizat 2024 = {volum_total:>15,.2f} m³")
    print(f"Raport BLR / volum     = {blr_total / volum_total:.4f}")

    print("\n" + "=" * 70)
    print("H3: distribuția pe Proprietar Categorie")
    print("=" * 70)
    print("BLR — Proprietar Categorie distinct:")
    print(blr["Nume Proprietar Categorie"].value_counts(dropna=False).head(20))
    print("\nvolum — Proprietar Categorie distinct (top 20):")
    print(volum["Nume Proprietar Categorie"].value_counts(dropna=False).head(20))

    print("\n" + "=" * 70)
    print("H3 bis: distribuția pe Proprietate Tip")
    print("=" * 70)
    print("BLR — Proprietate Tip:")
    print(blr["Nume Proprietate Tip"].value_counts(dropna=False).head(20))
    print("\nvolum — Proprietate Tip:")
    print(volum["Nume Proprietate Tip"].value_counts(dropna=False).head(20))

    print("\n" + "=" * 70)
    print("H2: distribuția pe sortiment (în BLR e Unnamed: 6)")
    print("=" * 70)
    print("BLR — sortimente distincte:")
    print(blr[blr_sort_col].value_counts(dropna=False).head(20))
    print("\nvolum — sortimente distincte:")
    print(volum["sortiment"].value_counts(dropna=False).head(20))

    print("\n" + "=" * 70)
    print("Total volum pe județ — comparație")
    print("=" * 70)
    blr_by_judet = (
        blr.groupby("Nume Judet")[blr_vol_col].sum().rename("blr_total").to_frame()
    )
    volum_by_judet = (
        volum.groupby("Nume Judet")[volum_vol_col]
        .sum()
        .rename("volum_total")
        .to_frame()
    )
    merged = blr_by_judet.join(volum_by_judet, how="outer").fillna(0)
    merged["ratio_blr_over_volum"] = merged["blr_total"] / merged["volum_total"].replace(0, pd.NA)
    merged = merged.sort_values("volum_total", ascending=False)
    print(merged.to_string(float_format=lambda x: f"{x:,.2f}" if isinstance(x, float) else str(x)))

    out_file = OUTPUTS / "blr_diagnosis.csv"
    merged.to_csv(out_file, encoding="utf-8")
    print(f"\nSalvat: {out_file}")


if __name__ == "__main__":
    main()
