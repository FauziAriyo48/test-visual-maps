# WorldMap

Interactive world map berbasis Leaflet dengan layer topographic/street, marker
bernomor, tooltip, route polyline, pemilihan marker, GPS lokasi pengguna, dan
optional elevation lookup.

## File

- `WorldMap.tsx` — client component.
- `types.ts` — type `MapStop` dan `ElevationSample`.
- `world-map.css` — Leaflet base style, map layout, dan marker style.

## Dependency

```bash
npm install leaflet
npm install -D @types/leaflet
```

CSS Leaflet sudah di-import dari `world-map.css`. Import file CSS tersebut satu
kali dari `app/layout.tsx` atau stylesheet global project baru.

## Penggunaan dasar

```tsx
"use client";

import { useState } from "react";
import WorldMap, {
  type ElevationSample,
  type MapStop,
} from "@/components/world-map/WorldMap";
import "@/world-map.css";

const stops: MapStop[] = [
  {
    id: "jakarta",
    city: "Jakarta",
    country: "Indonesia",
    latitude: -6.2,
    longitude: 106.8,
    visited: true,
  },
  {
    id: "tokyo",
    city: "Tokyo",
    country: "Japan",
    latitude: 35.6762,
    longitude: 139.6503,
  },
];

export default function MapPage() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [elevation, setElevation] = useState<ElevationSample | null>(null);

  return (
    <main>
      <WorldMap
        stops={stops}
        activeId={activeId}
        onSelect={setActiveId}
        onElevation={setElevation}
        enableGps
      />
      {elevation && <p>{elevation.status}</p>}
    </main>
  );
}
```

`onElevation` bersifat optional. Tanpa callback itu, klik pada map tetap
menampilkan marker titik, tetapi tidak memanggil API elevation.

Gunakan `enableGps` untuk menampilkan tombol `MY LOCATION`. GPS menggunakan
Geolocation API browser, sehingga browser akan meminta izin lokasi. Callback
`onLocation` menerima latitude, longitude, dan akurasi dalam meter:

```tsx
<WorldMap
  stops={stops}
  enableGps
  onLocation={({ latitude, longitude, accuracy }) => {
    console.log(latitude, longitude, accuracy);
  }}
/>
```

Fitur GPS memerlukan `https://` atau `localhost` dan izin lokasi dari pengguna.

## Catatan eksternal

- Tile map diambil dari OpenTopoMap dan OpenStreetMap.
- Elevation menggunakan API Open-Meteo jika `onElevation` diberikan.
- Browser membutuhkan akses network untuk menampilkan tile dan elevation.