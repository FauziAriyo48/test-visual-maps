# Reusable UI Features

Folder ini berisi component, hook, dan CSS yang dapat disalin satu per satu ke
project Next.js lain.

## Daftar fitur

| Fitur | Folder | Dependency tambahan |
| --- | --- | --- |
| Tombol/link CTA | `button` | Tidak ada |
| Loading screen | `loading-screen` | Tidak ada |
| Header dan dropdown menu | `site-header` | Tidak ada |
| Card informasi | `info-card` | Tidak ada |
| Carousel state | `carousel` | Tidak ada |
| Deteksi klik di luar element | `click-outside` | Tidak ada |
| Peta dunia dengan Leaflet | `world-map` | `leaflet`, `@types/leaflet` |

## Cara memakai satu fitur

1. Copy folder fitur yang diperlukan ke `app/components`, `app/hooks`, atau
   lokasi lain di project baru.
2. Copy file CSS fitur ke project baru dan import dari `app/layout.tsx` atau
   gabungkan isinya ke `app/globals.css`.
3. Baca README di dalam folder fitur untuk props dan contoh penggunaan.
4. Install dependency hanya jika fitur tersebut membutuhkannya.

Contoh copy di PowerShell:

```powershell
Copy-Item -Recurse .\reuse\button D:\project-baru\app\components\button
Copy-Item .\reuse\button\button.css D:\project-baru\app\button.css
```

## Catatan Next.js

- Component yang menggunakan state atau effect sudah memiliki directive
  `"use client"`.
- Page yang menggunakan component client harus tetap mengikuti aturan Client
  Component Next.js.
- CSS global hanya boleh di-import dari entry layout yang sesuai dengan aturan
  project Next.js baru.
- Folder ini tidak memuat `node_modules`, `.next`, atau asset khusus website
  Courtline.

## Fitur map

Install dependency di project baru:

```bash
npm install leaflet
npm install -D @types/leaflet
```

Fitur map juga mengambil data elevasi dari Open-Meteo ketika `onElevation`
diberikan. Jika callback tersebut tidak diberikan, map tetap dapat menampilkan
marker dan route tanpa mengambil elevasi.