import { expect, test } from 'vitest'
import { parseEditor } from './editor'

test('an editor needs both a name and a plausible email', () => {
  expect(parseEditor(' Ada ', ' ada@example.com ')).toEqual({ name: 'Ada', email: 'ada@example.com' })
  expect(parseEditor('', 'ada@example.com')).toBeNull()
  expect(parseEditor('Ada', 'ada')).toBeNull()
  expect(parseEditor('Ada', undefined)).toBeNull()
})
