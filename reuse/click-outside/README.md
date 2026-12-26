# useClickOutside

Hook untuk menutup dropdown, modal, popover, atau panel saat user mengklik di
luar element.

## Penggunaan

```tsx
"use client";

import { useCallback, useRef, useState } from "react";
import { useClickOutside } from "@/hooks/useClickOutside";

export default function Dropdown() {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useClickOutside(wrapperRef, open, close);

  return (
    <div ref={wrapperRef}>
      <button type="button" onClick={() => setOpen((value) => !value)}>
        Toggle
      </button>
      {open && <div>Dropdown content</div>}
    </div>
  );
}
```

Callback sebaiknya dibungkus `useCallback` agar effect tidak dipasang ulang pada
setiap render.