type LabelKeyItem = {
  label: string;
  description: string;
};

export function LabelKey({ items }: { items: readonly LabelKeyItem[] }) {
  return (
    <section aria-label="Label key" className="rounded-lg border bg-muted/20 px-3 py-2.5">
      <h2 className="text-xs font-semibold text-foreground">Label key</h2>
      <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-[11px]">
        {items.map((item) => (
          <div key={item.label} className="flex gap-1">
            <dt className="font-medium text-foreground">{item.label}:</dt>
            <dd className="text-muted-foreground">{item.description}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
