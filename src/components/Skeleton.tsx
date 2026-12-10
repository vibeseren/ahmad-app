/** Platzhalter, während Termine geladen werden. */
export function DayPickerSkeleton() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Termine werden geladen">
      <div className="flex gap-2 overflow-hidden">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 w-[4.5rem] shrink-0 rounded-2xl bg-stone-200" />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        {Array.from({ length: 9 }, (_, j) => (
          <div key={j} className="h-16 rounded-2xl bg-stone-200" />
        ))}
      </div>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Wird geladen">
      <div className="h-40 rounded-3xl bg-stone-200" />
      <div className="h-24 rounded-3xl bg-stone-200" />
    </div>
  );
}
