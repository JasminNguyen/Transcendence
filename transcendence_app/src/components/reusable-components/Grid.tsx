interface GridProps {
  children: React.ReactNode[];
  gap?: string | number;               // spacing between items
  sm?: number;                         // items per row on small screens
  md?: number;                         // medium
  lg?: number;                         // large
  className?: string;                   // additional container styles
  itemClassName?: string;               // per-item styling
}

export function Grid({
  children,
  gap = "6",
  sm = 2,
  md = 3,
  lg = 4,
  className = "",
  itemClassName = "",
}: GridProps) {
  return (
    <div
      className={`grid gap-${gap} sm:grid-cols-${sm} md:grid-cols-${md} lg:grid-cols-${lg} ${className}`}
    >
      {children.map((child, i) => (
        <div key={i} className={itemClassName}>
          {child}
        </div>
      ))}
    </div>
  );
}
