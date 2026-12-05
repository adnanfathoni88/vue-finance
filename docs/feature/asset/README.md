# Fitur Assets — Dokumentasi Project Vue Finance

Dokumen ini menjelaskan cara kerja fitur **Assets** di frontend (`vue-finance`).

## Ringkasan

| Halaman | Route | Komponen | Fungsi |
|---------|-------|----------|--------|
| Assets | `/assets` | `AssetsPage.vue` → `AssetManager.vue` | Ringkasan total aset, daftar aset, tambah/edit/hapus aset |

## Field & Ringkasan

- **Input per aset:** `Name` (`name`) dan `Nominal` (`nominal`, integer `>= 0`).
- **Ringkasan otomatis:**
  - **Total Assets Value:** penjumlahan seluruh `nominal` aset.
  - **Total Items:** jumlah item aset tercatat.

## Integrasi Backend

Kontrak lengkap API backend (Cloudflare Workers + D1) tersedia di [`docs/be/assets.md`](../../be/assets.md):
- `GET /assets`
- `POST /assets`
- `PUT /assets/:id`
- `DELETE /assets/:id`
