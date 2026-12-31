// The optional name shown next to changes in History. Kept in this browser only.
const KEY = 'family-tree-editor'

export const readEditorName = () => localStorage.getItem(KEY) ?? ''
export const saveEditorName = (name: string) => localStorage.setItem(KEY, name.trim())
