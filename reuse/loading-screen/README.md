# LoadingScreen

Loading screen fullscreen dengan animasi orb, shadow, dan progress bar.

## File

- `LoadingScreen.tsx` — component.
- `loading-screen.css` — style dan animasi.

## Penggunaan

```tsx
"use client";

import { useEffect, useState } from "react";
import LoadingScreen from "@/components/loading-screen/LoadingScreen";
import "@/loading-screen.css";

export default function Page() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 1250);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <LoadingScreen
        visible={loading}
        kicker="MY WEBSITE"
        title="PREPARING PAGE"
        caption="LOADING CONTENT"
      />
      <main>Page content</main>
    </>
  );
}
```

Set warna dengan CSS variable `--reuse-accent` pada parent jika ingin mengganti
warna default `#f5d35d`.