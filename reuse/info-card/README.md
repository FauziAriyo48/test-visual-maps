# InfoCard

Card generik untuk session, produk, layanan, portfolio, atau informasi lainnya.

## Penggunaan

```tsx
import InfoCard from "@/components/info-card/InfoCard";
import "@/info-card.css";

const services = [
  {
    number: "01",
    title: "Web Design",
    description: "Design interface yang jelas dan mudah digunakan.",
    label: "SERVICE",
  },
];

export default function Services() {
  return (
    <div className="grid grid-cols-3 gap-4">
      {services.map((service) => (
        <InfoCard key={service.number} {...service} />
      ))}
    </div>
  );
}
```

Semua props menerima `ReactNode`, jadi title, description, atau label dapat
berisi text maupun element React.