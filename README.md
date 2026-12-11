# Tabungan Liquid Glass 💧

Aplikasi tabungan modern dengan desain **Liquid Glass** (glassmorphism).

## Fitur

- 💰 Total Tabungan real-time
- ➕ Tambah / Tarik tabungan
- 🎯 Target tabungan + progress bar
- 📜 Riwayat transaksi
- 📊 Halaman statistik
- 🧭 Glassy Sidebar (responsif)
- 💾 Data tersimpan di LocalStorage

## Cara Menjalankan Lokal

```bash
# Cukup buka index.html di browser
# atau
npx serve .
```

## Deploy

### Opsi 1: Vercel (Paling Mudah)

1. Push folder ini ke GitHub repository
2. Buka [vercel.com](https://vercel.com) → **Add New Project**
3. Import repository kamu
4. Klik **Deploy** (biarkan setting default)
5. Selesai! Dapat URL langsung

Atau pakai CLI:

```bash
npm i -g vercel
vercel
```

### Opsi 2: GitHub Pages

1. Push ke repository GitHub
2. Buka **Settings → Pages**
3. Source: **Deploy from a branch**
4. Branch: `main` / `master`, folder: `/ (root)`
5. Save → tunggu 1-2 menit
6. URL: `https://username.github.io/nama-repo`

### Opsi 3: Drag & Drop Vercel

1. Buka [vercel.com/new](https://vercel.com/new)
2. Drag folder `tabungan-liquid-glass` ke halaman tersebut
3. Deploy

## Struktur

```
tabungan-liquid-glass/
├── index.html
├── styles.css
├── app.js
└── README.md
```

---

Dibuat dengan ❤️ · Liquid Glass UI
