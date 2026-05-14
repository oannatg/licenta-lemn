import json
import os
import pandas as pd
import psycopg2

# 🔧 CONFIG
FOLDER_PATH = "folder csv"

DB_CONFIG = {
    "host": "localhost",
    "port": 5432,
    "dbname": "licenta_lemn",
    "user": "postgres",
    "password": "pass123"
}

# 🔌 conectare DB
conn = psycopg2.connect(**DB_CONFIG)
cur = conn.cursor()

# 📦 creez batch
cur.execute(
    "INSERT INTO import_batches (description) VALUES (%s) RETURNING id",
    ("Import initial CSV/XLSX",)
)
batch_id = cur.fetchone()[0]
conn.commit()

print(f"Batch creat cu id: {batch_id}")

# 🔄 parcurgere fisiere
for file in os.listdir(FOLDER_PATH):
    if not (file.endswith(".csv") or file.endswith(".xlsx")):
        continue

    file_path = os.path.join(FOLDER_PATH, file)
    print(f"Procesez: {file}")

    # 📄 citire fisier
    try:
        if file.endswith(".csv"):
            with open(file_path, "rb") as f:
                content = f.read()

            # elimină caracterele NUL
            content = content.replace(b'\x00', b'')

            # decodează în text
            text = content.decode("latin1")

            from io import StringIO
            df = pd.read_csv(StringIO(text), sep=None, engine="python")
        else:
            df = pd.read_excel(file_path)
    except Exception as e:
        print(f"Eroare la citire {file}: {e}")
        continue

    # 🧠 fix coloane fara nume
    new_columns = []
    empty_count = 0

    for col in df.columns:
        if str(col).strip() == "" or "Unnamed" in str(col):
            empty_count += 1
            new_columns.append(f"empty_col_{empty_count}")
        else:
            new_columns.append(col)

    df.columns = new_columns

    # 📁 salvare in import_files
    cur.execute(
        "INSERT INTO import_files (batch_id, file_name, file_path) VALUES (%s, %s, %s) RETURNING id",
        (batch_id, file, file_path)
    )
    file_id = cur.fetchone()[0]
    conn.commit()

    # 📥 salvare randuri
    for idx, row in df.iterrows():
        data = row.where(pd.notnull(row), None).to_dict()

        cur.execute(
            "INSERT INTO raw_rows (import_file_id, row_number, raw_data) VALUES (%s, %s, %s)",
            (file_id, idx, json.dumps(data))
        )

    conn.commit()
    print(f"Importat {file}")

cur.close()
conn.close()

print("Gata!")