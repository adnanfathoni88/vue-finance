# Assets

Modul aset memungkinkan pencatatan daftar aset beserta nilai nominalnya (mis. Tabungan BCA, Reksadana, Emas, Properti).

## Database Schema

**Tabel `assets`**

```sql
CREATE TABLE assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  nominal INTEGER NOT NULL DEFAULT 0 CHECK (nominal >= 0),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX idx_assets_name ON assets (name COLLATE NOCASE);
```

**Catatan:**
- `COLLATE NOCASE` mencegah duplikasi nama aset seperti `"Emas"` dan `"emas"` pada level D1.
- `nominal` disimpan sebagai integer (`>= 0`, tanpa separator ribuan).

## Arsitektur Kode

Mengikuti arsitektur modul lain di repo BE (`categories`, `installments`):

```
HTTP Request
     │
     ▼
assetsController.ts   (src/routes/assetsController.ts)
     │  Validasi request body & param, memanggil service layer,
     │  mengembalikan Response JSON.
     ▼
assetsService.ts      (src/services/assetsService.ts)
     │  Pure D1 query functions (findAll, findById, create, update, remove).
     ▼
D1 database (finance_db)
```

## Endpoints

Semua endpoint memerlukan session auth (`requireAuth`).

### 1. `GET /assets`
Mengambil seluruh daftar aset, diurutkan dari nominal terbesar lalu terbaru (`ORDER BY nominal DESC, id DESC`).

**Response `200 OK`:**
```json
[
  {
    "id": 1,
    "name": "Tabungan BCA",
    "nominal": 25000000,
    "created_at": "2026-12-05 09:00:00",
    "updated_at": "2026-12-05 09:00:00"
  },
  {
    "id": 2,
    "name": "Emas",
    "nominal": 10000000,
    "created_at": "2026-12-05 09:05:00",
    "updated_at": "2026-12-05 09:05:00"
  }
]
```

---

### 2. `POST /assets`
Menambahkan aset baru.

**Request Body:**
```json
{
  "name": "Tabungan BCA",
  "nominal": 25000000
}
```

**Validasi:**
- `name`: string wajib, trimmed, `1..100` karakter.
- `nominal`: integer `>= 0`.
- Jika `name` sudah ada (case-insensitive) → `409 Conflict`.

**Response `201 Created`:**
```json
{
  "id": 1,
  "name": "Tabungan BCA",
  "nominal": 25000000,
  "created_at": "2026-12-05 09:00:00",
  "updated_at": "2026-12-05 09:00:00"
}
```

---

### 3. `PUT /assets/:id`
Memperbarui nama dan/atau nominal aset.

**Request Body:**
```json
{
  "name": "Tabungan BCA",
  "nominal": 30000000
}
```

**Validasi:**
- ID tidak ditemukan → `404 Not Found`.
- `name`: string wajib, trimmed, `1..100` karakter.
- `nominal`: integer `>= 0`.
- Jika `name` bentrok dengan aset lain (case-insensitive) → `409 Conflict`.
- Update `updated_at = datetime('now')`.

**Response `200 OK`:** Objek aset terbaru.

---

### 4. `DELETE /assets/:id`
Menghapus aset berdasarkan `id`.

**Response:** `200 OK` atau `204 No Content`. (`404 Not Found` jika ID tidak ada).

## Format Error
Mengikuti konvensi API lain di proyek ini:
```json
{
  "error": {
    "message": "Asset name already exists",
    "status": 409
  }
}
```
