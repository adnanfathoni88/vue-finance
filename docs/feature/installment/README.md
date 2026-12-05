# Fitur Cicilan (Installments) — Dokumentasi Project Vue Finance

Dokumen ini menjelaskan cara kerja fitur **Cicilan (Installments)** di frontend (`vue-finance`).

## Ringkasan

| Halaman | Route | Komponen | Fungsi |
|---------|-------|----------|--------|
| Installments | `/installments` | `InstallmentsPage.vue` → `InstallmentManager.vue` | Ringkasan utang, kelola jadwal termin dinamis, bayar cicilan & riwayat pembayaran |

## Konsep Jadwal Termin Dinamis

- Saat membuat cicilan (mis. Total Utang `Rp 10.000.000`, Tenor `10` bulan), frontend otomatis men-generate 10 baris termin (`Termin 1..10`) @ `Rp 1.000.000` melalui `generateEqualTerms()`.
- Nominal termin yang masih `unpaid` dapat diubah, ditambah (`+ Tambah Termin`), dihapus, atau dibagi rata ulang (`Bagi Rata Sisa`).
- Validasi real-time memastikan **`SUM(terms.amount) === total_amount`** sebelum data dapat disimpan.
- Saat membayar termin melalui tombol **Bayar**, pengguna dapat mengubah nominal bayar (mis. bayar `Rp 500.000` dari rencana `Rp 1.000.000`). Preview langsung menampilkan penyesuaian jadwal otomatis (tambah termin baru untuk selisih kurang, atau kurangi termin terakhir untuk selisih lebih).

## Field yang Terhitung Otomatis

Dihitung oleh `src/utils/installmentCalculations.js`:

| Metrik | Sumber |
|--------|--------|
| **Sudah Dibayar** | `SUM(terms.amount)` dengan `status === "paid"` |
| **Sisa Utang** | `SUM(terms.amount)` dengan `status === "unpaid"` |
| **Cicilan Berikutnya** | Nominal termin `unpaid` pertama (atau `0` jika lunas) |
| **Sisa Pembayaran** | Jumlah termin `unpaid` (`N kali tersisa`) |
| **Progress %** | `Math.round((paidAmount / totalAmount) * 100)` |
| **Status** | `paid_off` jika `remainingAmount === 0`, selain itu `active` |

## Integrasi Backend

Kontrak lengkap API backend (Cloudflare Workers + D1) tersedia di [`docs/be/installments.md`](../../be/installments.md):
- `GET /installments`
- `POST /installments`
- `PUT /installments/:id`
- `DELETE /installments/:id`
- `POST /installments/:id/terms/:termId/pay` (atomik: update termin + insert transaksi `outcome`)
