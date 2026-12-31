// Uses the iPhone app from the inside. Only the test build of the workflow contains this file (test/phone.sh).
// Every page load goes on with the next part. The results are read from the log of the app.
(async () => {
  const say = (word, text) => console.log(`SMOKE ${word} ${text}`)
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  const until = async (what, test, limit = 30000) => {
    for (const end = Date.now() + limit; Date.now() < end; await sleep(200)) { const found = await test(); if (found) return found }
    throw new Error(`waited too long for ${what}`)
  }
  const picture = async name => { say('PICTURE', name); await sleep(9000) } // the simulator is slow at this
  const $ = selector => document.querySelector(selector)
  const button = name => [...document.querySelectorAll('button, a, [role=menuitem]')].find(b => b.offsetParent && (b.getAttribute('aria-label') || b.textContent).trim().startsWith(name))
  const press = async name => (await until(`the button ${name}`, () => button(name))).click()
  const books = async () => (await import('/reader/js/db.js')).getAll('books')
  const next = part => localStorage.setItem('smoke', part)
  addEventListener('error', e => say('FAILED', `error on ${location.pathname}: ${e.message}`))
  addEventListener('unhandledrejection', e => say('FAILED', `error on ${location.pathname}: ${e.reason?.message ?? e.reason}`))

  const parts = {
    async desk() {
      const input = await until('the title field', () => $('#new-title'))
      await until('the typewriter', () => $('canvas')?.className.includes('opacity-100'))
      const notch = () => parseFloat(getComputedStyle(document.body).paddingTop)
      if (window.Capacitor) await until('the room for the camera', notch)
      const top = $('header').getBoundingClientRect().top
      say(top >= notch() ? 'ok' : 'FAILED', `the desk opens, ${notch()} px kept free for the camera`)
      await sleep(1500); await picture('1-desk')
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'The Lighthouse')
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await sleep(300); next('write'); await press('New Book')
      await until('the writing room', () => location.pathname.startsWith('/workspace')); await parts.write()
    },
    async write() {
      if (!$('.ProseMirror')) { await press('Open menu'); await sleep(500); await press('Typewriter') }
      const page = await until('the page', () => $('.ProseMirror'))
      page.focus(); await sleep(300)
      document.execCommand('insertText', false, 'The lamp turned once every nine seconds, and nobody had asked it to stop.')
      await until('the text in the storage', () => localStorage.getItem('manuscripta-storage').includes('every nine seconds'))
      say('ok', 'a new book can be written'); page.blur(); await sleep(800); await picture('2-writing')
      next('read'); await press('Export'); await press('Read as a book')
    },
    async read() {
      await until('the book', () => document.title.startsWith('The Lighthouse'))
      await sleep(2500); say('ok', 'it opens as a book in the reader'); await picture('3-book')
      next('library'); location.hash = '#/'; await parts.library()
    },
    async library() {
      await until('the library', () => $('#wordmark .wm-dots')?.getBoundingClientRect().height)
      const kept = await books(), style = document.documentElement.dataset.style, wide = document.documentElement.scrollWidth - innerWidth
      say(kept.length === 1 && style === 'quire' && wide <= 1 ? 'ok' : 'FAILED', `the library shows ${kept.length} book in the style ${style}, ${wide} px too wide`)
      await sleep(1500); await picture('4-library')
      next('restarted'); say('DONE', 'first run')
    },
    async restarted() {
      await until('the manuscript', () => document.body.innerText.includes('The Lighthouse'))
      say('ok', 'the manuscript is still there after closing the app')
      next('file'); say('DONE', 'second run') // the workflow now opens a file from outside
    },
    async file() {
      const all = await until('the file from outside', async () => { const all = await books(); return all.length === 2 && all })
      await until('its pages', () => document.title.startsWith('River')); await sleep(2500)
      say('ok', `a file opens in the app, books: ${all.map(b => b.title).sort().join(', ')}`); await picture('5-file')
      next('end'); say('DONE', 'third run')
    },
    end() {},
  }
  const part = localStorage.getItem('smoke') ?? 'desk'
  try { await parts[part]() } catch (e) { say('FAILED', `${part}: ${e.message}`); say('DONE', 'with an error') }
})()
