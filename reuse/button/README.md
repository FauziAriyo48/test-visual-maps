# SiteButton

Button/link CTA dengan ikon di sisi kanan. File ini tidak membutuhkan library
tambahan selain Next.js dan React.

## File

- `SiteButton.tsx` — component.
- `button.css` — style component.

## Penggunaan

```tsx
import SiteButton from "@/components/button/SiteButton";
import "@/button.css";

export default function Page() {
  return (
    <main style={{ "--reuse-accent": "#f5d35d" } as React.CSSProperties}>
      <SiteButton href="/about">ABOUT US</SiteButton>
      <SiteButton href="/contact" icon="→">
        CONTACT
      </SiteButton>
      <SiteButton onClick={() => alert("Saved")}>SAVE</SiteButton>
    </main>
  );
}
```

`href` membuat component merender `next/link`. Tanpa `href`, component merender
element `button` dan menerima props button seperti `onClick`, `disabled`, dan
`aria-label`.