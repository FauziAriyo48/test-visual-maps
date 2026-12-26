# SiteHeader

Header client component dengan brand, tagline, dropdown navigation, penutupan
menu saat klik di luar, dan penutupan menu dengan tombol Escape.

## File

- `SiteHeader.tsx` — component dan type `NavigationItem`.
- `site-header.css` — style header dan menu.

## Penggunaan

```tsx
import SiteHeader from "@/components/site-header/SiteHeader";
import "@/site-header.css";

const links = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Page() {
  return (
    <SiteHeader
      brand="My Website"
      tagline="DIGITAL STUDIO"
      links={links}
    />
  );
}
```

Component ini menggunakan `next/link`, sehingga hanya cocok untuk project
Next.js atau perlu disesuaikan jika dipakai di React biasa.