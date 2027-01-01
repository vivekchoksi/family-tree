// Remembered in this browser only.
import { parseEditor, type Editor } from './model/editor'

const NAME = 'family-tree-editor'
const EMAIL = 'family-tree-editor-email'
const TIPS_SEEN = 'family-tree-tips-seen'

export const readName = () => localStorage.getItem(NAME) ?? ''
export const readEditor = () => parseEditor(readName(), localStorage.getItem(EMAIL) ?? '')
export function saveEditor({ name, email }: Editor) {
  localStorage.setItem(NAME, name)
  localStorage.setItem(EMAIL, email)
}
export function forgetEditor() {
  localStorage.removeItem(NAME)
  localStorage.removeItem(EMAIL)
}

export const readTipsSeen = () => localStorage.getItem(TIPS_SEEN) === 'yes'
export const saveTipsSeen = () => localStorage.setItem(TIPS_SEEN, 'yes')
