// Uses the installed desktop app like a person: node test/desktop.mjs <program> [folder for pictures]
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { _electron } from 'playwright-core'
import { makeBook } from './book.mjs'

const program = resolve(process.argv[2]), pictures = resolve(process.argv[3] ?? 'dist/pictures')
mkdirSync(pictures, { recursive: true })
const folder = mkdtempSync(join(tmpdir(), 'flyleaf-')) // its own library, so a real one is never touched
const args = [`--user-data-dir=${folder}`]
const problems = []

async function open() {
  const app = await _electron.launch({ executablePath: program, args, timeout: 60_000 })
  const page = await app.firstWindow()
  page.setDefaultTimeout(30_000)
  page.on('pageerror', e => problems.push(e.stack ?? e.message))
  return { app, page, picture: name => page.screenshot({ path: join(pictures, `${name}.png`) }) }
}
const step = async (name, run) => {
  try { await run(); console.log('ok', name) } catch (e) {
    console.error('FAILED', name, e.message, problems.join('\n'))
    await picture('failed').catch(() => {})
    app.process().kill()
    process.exit(1)
  }
}
const books = page => page.evaluate(async () => (await (await import('/reader/js/db.js')).getAll('books')).map(b => ({ title: b.title, progress: b.progress })))
const toRead = page => page.getByRole('navigation', { name: 'Flyleaf' }).getByRole('link', { name: 'Read' }).click()

let { app, page, picture } = await open()

await step('the desk opens', async () => {
  await page.getByRole('heading', { name: 'Flyleaf' }).first().waitFor()
  await page.getByText('Setting up the desk').waitFor({ state: 'hidden' })
  const drawn = await page.locator('canvas.opacity-100').isVisible({ timeout: 0 })
  console.log(drawn ? 'the typewriter is drawn' : 'no 3D graphics on this computer, the desk works without the typewriter')
  await page.waitForTimeout(1500)
  await picture('1-desk')
})
await step('a new book can be written', async () => {
  await page.getByRole('textbox', { name: 'Title of the next book' }).fill('The Lighthouse')
  await page.getByRole('button', { name: 'New Book' }).click()
  await page.waitForURL('**/workspace/**')
  const menu = page.getByRole('button', { name: 'Open menu' }) // only in a narrow window
  await page.getByText('The Sandbox').first().waitFor()
  if (await menu.isVisible()) await menu.click()
  await page.getByRole('button', { name: 'Typewriter' }).first().click()
  await page.locator('.ProseMirror').click()
  await page.keyboard.type('The lamp turned once every nine seconds, and nobody had asked it to stop.')
  await page.waitForTimeout(1500)
  await picture('2-writing')
})
await step('it opens as a book in the reader', async () => {
  await page.getByRole('button', { name: 'Export' }).click()
  await page.getByRole('menuitem', { name: 'Read as a book' }).click()
  await page.waitForURL('**/reader/index.html#/read/**')
  await page.locator('#reader').waitFor()
  assert.deepEqual((await books(page)).map(b => b.title), ['The Lighthouse'])
})
await step('a file from the computer opens in the running app', async () => {
  const file = join(folder, 'River.epub')
  await makeBook(file)
  if (process.platform === 'darwin') { // the way Finder does it
    execFileSync('open', ['-a', program.split('/Contents/')[0], file], { stdio: 'inherit' })
    await page.waitForTimeout(3000)
    execFileSync('pgrep', ['-fl', 'MacOS/Flyleaf'], { stdio: 'inherit' })
  }
  else spawn(program, [...args, file])
  await page.waitForFunction(async () => (await (await import('/reader/js/db.js')).getAll('books')).some(b => b.title === 'River'), null, { polling: 500 })
  await page.waitForFunction(() => document.title.startsWith('River'))
  await page.waitForTimeout(2500)
  await picture('3-book')
})
await step('pages turn', async () => {
  for (let i = 0; i < 4; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(1300) }
  await picture('4-turned')
  const river = (await books(page)).find(b => b.title === 'River')
  assert.ok(river.progress > 0.05, `progress is ${river.progress}`)
})
await step('the library looks like Quire', async () => {
  await page.mouse.move(400, 20)
  await page.locator('#r-back').click()
  await page.locator('#wordmark .wm-dots').waitFor()
  await page.waitForTimeout(1500)
  await picture('5-library')
})
await step('everything is still there after closing the app', async () => {
  await app.close();
  ({ app, page, picture } = await open())
  await page.getByText('The Lighthouse').first().waitFor()
  await toRead(page)
  await page.locator('#library').waitFor()
  const kept = await books(page)
  assert.deepEqual(kept.map(b => b.title).sort(), ['River', 'The Lighthouse'])
  assert.ok(kept.find(b => b.title === 'River').progress > 0.05)
})
await step('back at the desk the text is still there', async () => {
  await page.getByRole('link', { name: 'Write' }).click()
  await page.getByText('The Lighthouse').first().waitFor()
  const text = await page.evaluate(() => localStorage.getItem('manuscripta-storage'))
  assert.match(text, /The lamp turned once every nine seconds/)
  await picture('6-desk-again')
})
await app.close()
assert.deepEqual(problems, [], 'errors on the page')
console.log(`Flyleaf runs on ${process.platform} ${process.arch}`)
