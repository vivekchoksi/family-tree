import { useEffect, useRef, type ReactNode } from 'react'
import { SITE_TITLE } from '../site'

interface Props {
  menu: { label: string; action: () => void }[]
  onTips: () => void
  /** Goes between the title and the buttons. */
  children: ReactNode
}

export function Header({ menu, onTips, children }: Props) {
  const more = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    const close = (event: Event) => {
      const box = more.current
      if (!box?.open) return
      if (event instanceof KeyboardEvent) {
        if (event.key !== 'Escape') return
        box.querySelector('summary')?.focus()
      } else if (box.contains(event.target as Node)) return
      box.open = false
    }
    addEventListener('pointerdown', close)
    addEventListener('keydown', close)
    return () => {
      removeEventListener('pointerdown', close)
      removeEventListener('keydown', close)
    }
  }, [])

  return (
    <div className="flex flex-wrap items-center gap-3">
      <h1 className="mr-auto text-xl font-bold">{SITE_TITLE}</h1>
      {/* Always one line: the search bar gives up width before anything wraps. */}
      <div className="flex w-full items-center justify-end gap-2 md:w-auto md:min-w-0 md:flex-1 md:gap-3">
        {children}
        <button className="btn shrink-0 max-md:px-2.5" aria-label="How to use this" title="How to use this" onClick={onTips}>
          ?
        </button>
        <details ref={more} className="relative shrink-0">
          <summary className="btn flex list-none max-md:px-2.5 items-center [&::-webkit-details-marker]:hidden">More</summary>
          <ul className="absolute right-0 z-30 mt-1 w-72 max-w-[85vw] overflow-hidden rounded-lg border border-neutral-700 bg-white">
            {menu.map(({ label, action }) => (
              <li key={label}>
                <button
                  className="menu-item"
                  onClick={() => {
                    more.current!.open = false
                    action()
                  }}
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  )
}
