export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-6">
      <div className="h-9 w-48 animate-pulse rounded-full bg-foreground/5" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-2xl bg-background"
          />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-2xl bg-background" />
    </div>
  );
}
