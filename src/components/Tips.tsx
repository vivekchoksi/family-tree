export function Tips({ onClose }: { onClose: () => void }) {
  return (
    <section
      aria-label="Tips"
      className="absolute bottom-3 left-3 z-10 w-[calc(100%-5rem)] max-w-xs rounded-lg border border-stone-300 bg-white p-4 shadow-xl"
    >
      <h2 className="font-semibold">Three quick tips</h2>
      <ol className="mt-1 list-decimal pl-5 text-sm text-stone-700">
        <li>Search by name or city to find anyone.</li>
        <li>Tap a card to see that person’s family and details.</li>
        <li>Drag to move around. “Reset view” takes you back to the main tree.</li>
      </ol>
      <button className="btn-primary mt-3" onClick={onClose}>
        Got it
      </button>
    </section>
  )
}
