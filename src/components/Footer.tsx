const CONTACT = 'viv.choksi@gmail.com'

export function Footer() {
  return (
    <footer className="border-t border-stone-200 p-2 text-center text-xs text-stone-500">
      Made by Vivek Choksi. Requests:{' '}
      <a className="underline" href={`mailto:${CONTACT}`}>
        {CONTACT}
      </a>
    </footer>
  )
}
