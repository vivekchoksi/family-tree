// Remembered in this browser only.
import { parseEditor, type Editor } from './model/editor'

const NAME = 'family-tree-editor'
const EMAIL = 'family-tree-editor-email'
const VIEW_ONLY = 'family-tree-view-only'
const TIPS_SEEN = 'family-tree-tips-seen'

export const readName = () => localStorage.getItem(NAME) ?? ''
export const readEditor = () => parseEditor(readName(), localStorage.getItem(EMAIL) ?? '')
export function saveEditor({ name, email }: Editor) {
  localStorage.setItem(NAME, name)
  localStorage.setItem(EMAIL, email)
  localStorage.removeItem(VIEW_ONLY)
}

export const readViewOnly = () => localStorage.getItem(VIEW_ONLY) === 'yes'
export const saveViewOnly = () => localStorage.setItem(VIEW_ONLY, 'yes')

export const readTipsSeen = () => localStorage.getItem(TIPS_SEEN) === 'yes'
export const saveTipsSeen = () => localStorage.setItem(TIPS_SEEN, 'yes')
