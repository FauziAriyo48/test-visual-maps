# useCarousel

Custom hook untuk mengelola index carousel, hero slider, galeri, atau tab.

## Penggunaan

```tsx
"use client";

import { useCarousel } from "@/hooks/useCarousel";

const slides = ["First", "Second", "Third"];

export default function Slider() {
  const carousel = useCarousel(slides.length);

  return (
    <section>
      <p>{slides[carousel.activeIndex]}</p>
      <button type="button" onClick={carousel.previous}>
        Previous
      </button>
      <button type="button" onClick={carousel.next}>
        Next
      </button>
    </section>
  );
}
```

Secara default index akan kembali ke awal ketika mencapai slide terakhir.
Gunakan `useCarousel(length, { wrap: false })` jika carousel tidak boleh
berputar.