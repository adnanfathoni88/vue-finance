# Design System — Vue Finance

Panduan standar tampilan (UI) dan pola komponen untuk seluruh halaman di proyek `vue-finance` (Tailwind CSS v4, dark mode default).

---

## 1. Color Palette & Surface Hierarchy

Aplikasi menggunakan **dark neutral theme** dengan aksen utama **Indigo** dan warna semantik **Green**, **Red**, serta **Blue**.

| Peran | Tailwind Class | Penggunaan |
|-------|----------------|------------|
| **Page Background** | `bg-neutral-900` | Latar belakang utama halaman (`App.vue`, page wrappers) |
| **Card / Modal Surface** | `bg-neutral-800` | Kartu ringkasan, container tabel, modal dialog, filter input desktop |
| **Input Surface (Modal/Form)** | `bg-neutral-950` | Field `<input>`, `<select>`, `<textarea>` di dalam form & modal |
| **Divider & Table Row Hover** | `border-neutral-700`, `hover:bg-neutral-700/40` | Garis pemisah header, border baris tabel, efek hover baris |
| **Input Border** | `border-neutral-600` (form/modal), `border-neutral-700` (filter bar) | Border kontrol input |
| **Primary Accent** | `indigo-600` / `hover:indigo-700` (page CTA), `indigo-500` / `hover:indigo-600` (modal CTA), `text-indigo-400` (nav active) | Tombol aksi utama, tab aktif, progress bar aktif, link aktif |
| **Positive / Income / Paid** | `text-green-400`, `text-green-600` (icon), `bg-green-500/20 text-green-400` (badge) | Pemasukan, status lunas/paid, indikator valid |
| **Negative / Outcome / Danger** | `text-red-400`, `text-red-600` (icon), `bg-red-500/20 text-red-400` (badge), `bg-red-500 hover:bg-red-600` (delete CTA) | Pengeluaran, status unpaid/sisa utang, tombol hapus, error |
| **Info / View / Edit Icon** | `text-blue-400 hover:text-blue-300` | Tombol ikon detail (`fa-eye`) dan edit (`fa-pen`) |

> **Hindari** mencampur warna di luar palet di atas (mis. `emerald`, `amber`, `teal`, `purple`) agar seluruh menu tetap terlihat seragam.

---

## 2. Typography & Language Convention

- **Bahasa UI:** Seluruh label, judul halaman, header tabel, tombol, status badge, dan empty state menggunakan **Bahasa Inggris** (contoh: `Dashboard`, `All Transactions`, `Category List`, `Installment List`, `Add Installment`, `No installments yet.`).
- **Page Title (`<h1>`):** `text-3xl text-neutral-400 font-bold`
- **Section / Card Title (`<h2>`):** `text-xl font-semibold`
- **KPI Card Label:** `text-md opacity-70`
- **KPI Card Value:** `text-2xl font-bold mt-2 text-neutral-200`
- **Form Label:** `text-neutral-400 text-sm font-semibold`
- **Muted / Helper / Empty State:** `text-neutral-400 text-sm` / `text-neutral-500 text-center mt-4`

---

## 3. Layout & Page Container

`App.vue` membungkus seluruh konten dengan `<main class="p-6 flex justify-center">`.
Setiap halaman menggunakan container yang sama:

```html
<div class="min-h-screen md:w-3/4 w-full bg-neutral-900 text-white py-6">
  <!-- konten halaman -->
</div>
```

---

## 4. Component Patterns

### KPI Summary Cards
Mengikuti pola `Dashboard.vue` — rata tengah, permukaan `bg-neutral-800`, tanpa border luar:

```html
<div class="relative bg-neutral-800 p-4 rounded-xl shadow text-center">
  <div class="absolute right-4 top-4 p-2 rounded-full">
    <font-awesome-icon class="text-green-600" icon="fa-solid fa-arrow-up" />
  </div>
  <h2 class="text-md opacity-70">Total Paid</h2>
  <p class="text-2xl font-bold mt-2 text-neutral-200">1.000.000</p>
</div>
```

### Section Card & Table
Mengikuti pola `Dashboard.vue`, `AllTransaction.vue`, dan `CategoryManager.vue`:

```html
<div class="bg-neutral-800 rounded-xl p-4 shadow">
  <div class="flex justify-between items-center border-b border-neutral-700 mb-4 pb-2">
    <h2 class="text-xl font-semibold">Section Title</h2>
  </div>

  <div class="overflow-x-auto">
    <table class="w-full text-left">
      <thead>
        <tr class="text-neutral-400 text-sm border-b border-neutral-700">
          <th class="p-2">Column</th>
        </tr>
      </thead>
      <tbody>
        <tr class="border-b border-neutral-700 hover:bg-neutral-700/40">
          <td class="p-2">Value</td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
```

### Buttons
- **Primary (Page Header):** `bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded focus:outline-none focus:ring-2 focus:ring-indigo-500`
- **Primary (Modal / Compact):** `px-4 py-1 bg-indigo-500 hover:bg-indigo-600 rounded-md disabled:opacity-50 disabled:cursor-not-allowed`
- **Secondary / Cancel:** `px-4 py-1 bg-neutral-600 hover:bg-neutral-500 rounded-md`
- **Danger:** `px-4 py-1 bg-red-500 hover:bg-red-600 rounded-md disabled:opacity-50 disabled:cursor-not-allowed`
- **Icon Actions (Table):** `text-blue-400 hover:text-blue-300` (view/edit), `text-red-400 hover:text-red-300` (delete)

### Status Badges
```html
<!-- Positive / Income / Paid -->
<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-500/20 text-green-400">
  Paid
</span>

<!-- Active / Neutral Highlight -->
<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-400">
  Active
</span>

<!-- Negative / Outcome / Unpaid -->
<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-500/20 text-red-400">
  Unpaid
</span>
```

### Modals & Form Inputs
```html
<div class="fixed inset-0 flex items-center justify-center bg-black/60 z-50 p-4">
  <div class="bg-neutral-800 text-white p-6 rounded-2xl w-full max-w-md shadow-lg">
    <h2 class="text-xl font-semibold mb-3">Modal Title</h2>
    <hr class="py-2 opacity-50" />

    <!-- Input -->
    <label class="text-neutral-400 text-sm font-semibold">Field Label</label>
    <input
      class="text-neutral-300 bg-neutral-950 rounded p-2 border border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-500"
    />

    <div class="mt-5 flex justify-end gap-2">
      <button class="px-4 py-1 bg-neutral-600 hover:bg-neutral-500 rounded-md">Cancel</button>
      <button class="px-4 py-1 bg-indigo-500 hover:bg-indigo-600 rounded-md">Save</button>
    </div>
  </div>
</div>
```

---

## 5. Data Formatting Rules

- **Nominal / Rupiah:** Format `Number(value).toLocaleString("id-ID", { minimumFractionDigits: 0 })` → `1.000.000` di kartu ringkasan dan sel tabel (prefix `Rp` hanya dipakai pada pesan dialog/konfirmasi atau teks kalimat).
- **Tanggal:** Format `DD/MM/YYYY` untuk tampilan UI, dan `YYYY-MM-DD` untuk `<input type="date">` serta payload API.
