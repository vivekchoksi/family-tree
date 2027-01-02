import { CONTACT } from '../site'

export function Footer() {
  return (
    <footer className="shrink-0 border-t border-slate-200 px-3 py-2 text-center text-[0.9rem] text-slate-600">
      Made by Vivek Choksi. Requests:{' '}
      <a className="underline" href={`mailto:${CONTACT}`}>
        {CONTACT}
      </a>
    </footer>
  )
}
