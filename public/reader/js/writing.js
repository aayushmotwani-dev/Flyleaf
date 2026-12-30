// "Use in my writing": choose the manuscript a passage goes into.

import { el, toast } from './ui.js'
import { loadManuscripts, addPassage, openInSandbox } from './manuscripts.js'

export function useInWriting({ text, cfi, book }) {
  const content = String(text ?? '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim()
  if (!content) return
  const dlg = el('dialog', { class: 'dialog', 'aria-labelledby': 'writing-title' })
  const add = id => {
    dlg.close()
    try {
      const saved = addPassage(id, { text: content, title: `Notes on ${book.title}`, source: { bookId: book.id, cfi, title: book.title } })
      toast(`Added to the Sandbox of “${saved.title}”`, { action: 'Open', onAction: () => openInSandbox(saved.id), duration: 6000 })
    } catch { toast('The browser storage is full, so the passage was not saved.', { duration: 6000 }) }
  }
  const mine = loadManuscripts().sort((a, b) => new Date(b.lastEdited) - new Date(a.lastEdited))
  dlg.append(
    el('h2', { id: 'writing-title', text: 'Use in my writing' }),
    el('p', { text: 'The passage goes into the Sandbox of a manuscript, with a link back to this page.' }),
    el('div', { class: 'writing-list' },
      ...mine.map(b => el('button', { type: 'button', class: 'pop-row', onclick: () => add(b.id) }, el('span', { class: 'pop-label' }, el('span', { text: b.title }), el('small', { text: b.genre })))),
      el('button', { type: 'button', class: 'pop-row', onclick: () => add(null) }, el('span', { class: 'pop-ic', icon: 'plus', 'aria-hidden': 'true' }), el('span', { class: 'pop-label' }, el('span', { text: 'New manuscript' }), el('small', { text: `Notes on ${book.title}` })))),
    el('div', { class: 'dialog-actions' }, el('button', { type: 'button', class: 'btn btn-quiet', text: 'Cancel', onclick: () => dlg.close() })))
  dlg.addEventListener('close', () => dlg.remove())
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close() })
  document.body.append(dlg)
  dlg.showModal()
}
