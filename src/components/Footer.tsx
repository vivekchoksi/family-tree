import { CONTACT } from '../site'

export function Footer() {
  return (
    <footer className="p-4 text-center text-[0.9rem] text-neutral-700">
      Made by Vivek Choksi. Requests:{' '}
      <a className="underline" href={`mailto:${CONTACT}`}>
        {CONTACT}
      </a>
    </footer>
  )
}
