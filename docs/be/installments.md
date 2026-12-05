# Installments (Cicilan)

Modul cicilan memungkinkan pencatatan utang/angsuran dengan **jadwal termin dinamis**.
Setiap cicilan memiliki daftar termin (`installment_terms`) dengan aturan utama:

> **Invariant:** `SUM(installment_terms.amount) === installments.total_amount`

Pengguna dapat mengubah nominal termin yang masih `unpaid`, menambah/menghapus termin `unpaid`, atau membayar termin dengan nominal berbeda (mis. lebih kecil/besar dari rencana) — sistem akan otomatis menyeimbangkan jadwal termin sekaligus mencatat transaksi `outcome` ke tabel `transactions`.

## Database Schema

**Tabel `installments`**

```sql
CREATE TABLE installments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  total_amount INTEGER NOT NULL CHECK (total_amount > 0),
  start_month TEXT,
  due_day INTEGER CHECK (due_day IS NULL OR (due_day >= 1 AND due_day <= 31)),
  description TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

*(Jika tabel `installments` sudah terlanjur dibuat di D1, cukup tambahkan kolom lewat migrasi: `ALTER TABLE installments ADD COLUMN start_month TEXT;`)*

**Tabel `installment_terms`**

```sql
CREATE TABLE installment_terms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  installment_id INTEGER NOT NULL,
  term_number INTEGER NOT NULL CHECK (term_number >= 1),
  amount INTEGER NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'paid')),
  paid_at TEXT,
  transaction_id INTEGER,
  notes TEXT DEFAULT '',
  FOREIGN KEY (installment_id) REFERENCES installments(id) ON DELETE CASCADE,
  FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL
);

CREATE INDEX idx_installment_terms_installment_id
  ON installment_terms (installment_id, term_number);
```

**Catatan relasi:**
- Menghapus `installments` otomatis menghapus semua `installment_terms` terkait (`ON DELETE CASCADE`).
- Transaksi yang sudah tercatat di tabel `transactions` tetap aman saat cicilan dihapus (`ON DELETE SET NULL`).
- Termin yang sudah berstatus `'paid'` bersifat **read-only** agar riwayat pembayaran selalu konsisten dengan `transactions`.

## Endpoints

Semua endpoint memerlukan session auth (sama seperti `/categories` dan `/transactions`).

### 1. `GET /installments`
Mengambil semua cicilan beserta array `terms` masing-masing (diurutkan `term_number ASC`).

**Response `200 OK`:**
```json
[
  {
    "id": 1,
    "name": "Cicilan Laptop",
    "total_amount": 10000000,
    "start_month": "2026-12",
    "due_day": 5,
    "description": "Cicilan 0% 10 bulan",
    "created_at": "2026-12-01 08:00:00",
    "updated_at": "2026-12-05 10:00:00",
    "terms": [
      {
        "id": 101,
        "installment_id": 1,
        "term_number": 1,
        "amount": 1000000,
        "status": "paid",
        "paid_at": "2026-12-05",
        "transaction_id": 45,
        "notes": "Cicilan Laptop - Termin #1"
      },
      {
        "id": 102,
        "installment_id": 1,
        "term_number": 2,
        "amount": 1000000,
        "status": "unpaid",
        "paid_at": null,
        "transaction_id": null,
        "notes": ""
      }
    ]
  }
]
```

---

### 2. `POST /installments`
Membuat cicilan baru beserta seluruh termin awalnya dalam satu transaksi/batch D1.

**Request Body:**
```json
{
  "name": "Cicilan Laptop",
  "total_amount": 10000000,
  "start_month": "2026-12",
  "due_day": 5,
  "description": "Cicilan 0% 10 bulan",
  "terms": [
    { "term_number": 1, "amount": 1000000 },
    { "term_number": 2, "amount": 1000000 }
  ]
}
```

**Validasi:**
- `name`: string wajib, trimmed, `1..100` karakter.
- `total_amount`: integer `> 0`.
- `start_month`: `null` atau string format `YYYY-MM` (mis. `"2026-12"`).
- `due_day`: `null` atau integer `1..31`.
- `terms`: array minimal 1 elemen, tiap `amount` integer `> 0`.
- `SUM(terms.amount) === total_amount` (jika tidak sama, kembalikan `400 Bad Request`).

**Response `201 Created`:** Objek installment lengkap beserta `terms`.

---

### 3. `PUT /installments/:id`
Memperbarui metadata cicilan dan/atau jadwal termin yang masih `unpaid`.

**Request Body:**
```json
{
  "name": "Cicilan Laptop",
  "start_month": "2026-12",
  "due_day": 5,
  "description": "Update jadwal termin 10 & 11",
  "unpaid_terms": [
    { "amount": 1000000 },
    { "amount": 500000 },
    { "amount": 500000 }
  ]
}
```

**Validasi & Proses (`env.DB.batch`):**
1. Cek installment ada (`404` jika tidak).
2. Hitung `paidSum = SUM(amount)` dari termin berstatus `'paid'` milik installment tersebut.
3. Hitung `unpaidSum = SUM(unpaid_terms.amount)`.
4. Validasi: setiap `unpaid_terms[i].amount > 0`, dan `paidSum + unpaidSum === installment.total_amount` (`400` jika tidak sama). Jika sudah lunas (`paidSum === total_amount`), `unpaid_terms` harus kosong `[]`.
5. Update metadata di `installments` (`updated_at = datetime('now')`).
6. Hapus semua termin `status = 'unpaid'` lama, lalu insert `unpaid_terms` baru dengan `term_number` berurutan melanjutkan nomor termin `paid` terakhir (`paidCount + 1`, `paidCount + 2`, ...).

**Response `200 OK`:** Objek installment lengkap beserta `terms` terbaru.

---

### 4. `DELETE /installments/:id`
Menghapus cicilan beserta semua terminnya (`ON DELETE CASCADE`).

**Response `200 OK` / `204 No Content`**. (`404` jika tidak ditemukan).

---

### 5. `POST /installments/:id/terms/:termId/pay`
Membayar satu termin secara atomik (`env.DB.batch`) dan otomatis mencatat transaksi `outcome` di tabel `transactions`.

**Request Body:**
```json
{
  "amount": 500000,
  "date": "2026-12-05",
  "category_id": 3,
  "description": "Cicilan Laptop - Termin #10"
}
```

**Validasi:**
- Installment dan termin ditemukan (`404`), serta `term.installment_id === id`.
- `term.status === 'unpaid'` (`400` jika sudah `paid`).
- `amount` integer `> 0` dan `amount <= remaining_amount` (sisa total `unpaid`).
- `date` format `YYYY-MM-DD`.
- `category_id` merujuk ke kategori valid bertipe `'outcome'` (`400` jika tidak valid).

**Logika Penyesuaian Otomatis (`env.DB.batch`):**
1. Insert transaksi baru ke `transactions` (`date`, `type = 'outcome'`, `nominal = amount`, `category_id`, `description`) → dapatkan `transaction_id`.
2. Update termin target:
   - `status = 'paid'`
   - `amount = payAmount`
   - `paid_at = date`
   - `transaction_id = transaction_id`
   - `notes = description`
3. Penyesuaian selisih (`diff = plannedAmount - payAmount`):
   - **Jika `diff > 0` (bayar kurang, mis. bayar `500.000` dari rencana `1.000.000`):**
     Insert termin baru di urutan terakhir (`term_number = maxTermNumber + 1`, `amount = diff`, `status = 'unpaid'`).
   - **Jika `diff < 0` (bayar lebih, mis. bayar `1.500.000` dari rencana `1.000.000`):**
     Kurangi `Math.abs(diff)` secara berurutan dari termin `unpaid` paling akhir (`term_number DESC`). Jika suatu termin menjadi `0`, hapus termin tersebut; jika bersisa `> 0`, update nominalnya.
   - **Jika `diff === 0` (bayar pas):**
     Tidak ada perubahan pada termin lain.
4. Update `installments.updated_at = datetime('now')`.

**Response `200 OK`:**
```json
{
  "installment": {
    "id": 1,
    "name": "Cicilan Laptop",
    "total_amount": 10000000,
    "terms": []
  },
  "transaction": {
    "id": 46,
    "date": "2026-12-05",
    "type": "outcome",
    "nominal": 500000,
    "category_id": 3,
    "description": "Cicilan Laptop - Termin #10"
  }
}
```

## Format Error
Mengikuti konvensi API lain di proyek ini:
```json
{
  "error": {
    "message": "Total nominal termin harus sama dengan total utang",
    "status": 400
  }
}
```
