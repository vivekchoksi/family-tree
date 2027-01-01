import { firstName } from '../format'
import { DEFAULT_PERSON, REPO } from '../site'

export function Tips({ onClose }: { onClose: () => void }) {
  return (
    <section
      aria-label="How to use this"
      className="fixed bottom-3 left-3 z-30 w-[calc(100%-1.5rem)] max-w-sm rounded-[10px] border border-neutral-700 bg-white p-4"
    >
      <h2 className="text-lg font-bold">How to use this</h2>
      <ol className="mt-1 list-decimal pl-5">
        <li>Search by name or city to find anyone.</li>
        <li>Tap a person to see their family and details.</li>
        <li>Drag and scroll to move around. Click “Reset view” to go back to {firstName(DEFAULT_PERSON)}’s family.</li>
        <li>
          Feel free to make edits. If you want a new family tree for your family,{' '}
          <a className="text-blue-800 underline" href={REPO} target="_blank" rel="noreferrer">
            clone this project on GitHub
          </a>
          .
        </li>
      </ol>
      <button className="btn-primary mt-3" onClick={onClose}>
        Got it
      </button>
    </section>
  )
}
