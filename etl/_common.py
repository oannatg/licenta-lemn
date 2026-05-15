"""Helpers comune pentru toate scripturile ETL.

Conține:
- conexiunea DB (citește .env);
- parsing luna (engleză + română + numeric);
- citirea robustă a unui CSV SUMAL (UTF-16 LE + thousands).
"""
from __future__ import annotations

import os
from pathlib import Path
from typing import Any

import pandas as pd
import psycopg2
from dotenv import load_dotenv


REPO_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(REPO_ROOT / ".env")

DB_CONFIG = {
    "host": os.environ["PG_HOST"],
    "port": int(os.environ["PG_PORT"]),
    "dbname": os.environ["PG_DBNAME"],
    "user": os.environ["PG_USER"],
    "password": os.environ["PG_PASSWORD"],
}

DATA_RAW_DIR = REPO_ROOT / os.environ.get("DATA_RAW_DIR", "data/raw")
FOLDER_CSV = DATA_RAW_DIR / "folder_csv"

# Luna engleză + română → 1..12
MONTH_MAP = {
    # English
    "january": 1, "february": 2, "march": 3, "april": 4, "may": 5,
    "june": 6, "july": 7, "august": 8, "september": 9, "october": 10,
    "november": 11, "december": 12,
    # Romanian
    "ianuarie": 1, "februarie": 2, "martie": 3, "aprilie": 4, "mai": 5,
    "iunie": 6, "iulie": 7, "septembrie": 9, "octombrie": 10,
    "noiembrie": 11, "decembrie": 12,
    # Romanian short cases
    "ian": 1, "feb": 2, "mar": 3, "apr": 4,
    "iun": 6, "iul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12,
}


def parse_month(value: Any) -> int | None:
    """Acceptă: int 1-12, string engleză sau română. Întoarce None pt invalid."""
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return None
    if isinstance(value, (int, float)):
        v = int(value)
        return v if 1 <= v <= 12 else None
    s = str(value).strip().lower()
    if not s:
        return None
    if s.isdigit():
        v = int(s)
        return v if 1 <= v <= 12 else None
    return MONTH_MAP.get(s)


def read_sumal_csv(path: Path, number_format: str = "us") -> pd.DataFrame:
    """Citește un CSV SUMAL: UTF-16 LE + sep auto + format numeric configurabil.

    Format numeric:
    - "us" (default, 22 din 24 fișiere canonice):
      thousands=',' decimal='.'  → '1,064.72' = 1064.72
    - "ro" (doar pt stoc apv + stoc depozit refacut):
      thousands='.' decimal=','  → '1.064,72' = 1064.72, '39,00' = 39.00

    Bug istoric (2026-05-15 sesiunea 2): fără opțiunea "ro", stoc.depozit
    ajungea la Σ 1.58 miliarde m³ (interpretare greșită a virgulei ca
    thousands în loc de decimal).
    """
    if number_format == "ro":
        return pd.read_csv(
            path, encoding="utf-16", sep=None, engine="python",
            decimal=",", thousands=".",
        )
    return pd.read_csv(
        path, encoding="utf-16", sep=None, engine="python", thousands=",",
    )


def db_connect():
    return psycopg2.connect(**DB_CONFIG)


def drop_total_rows(df: pd.DataFrame, judet_col: str) -> pd.DataFrame:
    """Elimină rândurile 'Grand Total' / 'Total' și rândurile cu județ blank."""
    df = df[~df[judet_col].isin(["Grand Total", "Total"])].copy()
    df = df.dropna(subset=[judet_col])
    return df
