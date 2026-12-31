// Makes a small book for the tests: node test/book.mjs <file>
import { writeFile } from 'node:fs/promises'
import { buildEpub } from '../../lib/epub.ts'

export async function makeBook(file) {
  const html = Array.from({ length: 60 }, (_, i) => `<p>Page after page, the river kept its own counsel. Paragraph ${i + 1} of a story that is long enough to turn some pages.</p>`).join('')
  const book = buildEpub({ id: 'river', title: 'River', modified: '2026-01-01T00:00:00Z', chapters: [{ title: 'One', html }, { title: 'Two', html }] })
  await writeFile(file, Buffer.from(await book.arrayBuffer()))
}
if (import.meta.main) await makeBook(process.argv[2])
