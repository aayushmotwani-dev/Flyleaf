// The manuscripts of the writing desk. Both halves of the app use this file: the desk is a
// Next.js app that keeps its books in localStorage, the reader is plain JavaScript.

const KEY = 'manuscripta-storage'
const UNSYNCED = 'manuscripta-unsynced'
const LISTS = ['acts', 'beats', 'characters', 'snippets', 'references', 'neuralNodes', 'neuralEdges']
const TAPE = ['#f59e0b', '#8b5cf6', '#10b981', '#ef4444', '#3b82f6', '#ec4899', '#6366f1', '#14b8a6']

// Checks a list of manuscripts that came from a file. Null if anything in it is not a manuscript.
export function readManuscripts(list) {
  if (!Array.isArray(list)) return null
  const books = []
  for (const raw of list) {
    if (!raw || typeof raw.id !== 'string' || typeof raw.title !== 'string' || typeof raw.manuscript !== 'string') return null
    if (LISTS.some(key => !Array.isArray(raw[key]) || raw[key].some(item => typeof item?.id !== 'string'))) return null
    if (Number.isNaN(new Date(String(raw.lastEdited)).getTime())) return null
    const words = (key, otherwise) => typeof raw[key] === 'string' ? raw[key] : otherwise
    books.push({
      ...raw,
      genre: words('genre', 'Unspecified'),
      synopsis: words('synopsis', ''),
      coverGradient: words('coverGradient', ''),
      activeStructure: raw.activeStructure === '3-act' || raw.activeStructure === '5-act' ? raw.activeStructure : 'custom',
    })
  }
  return books
}

// Adds what is missing. For a book that is already here, the copy that was edited last wins.
export function mergeManuscripts(here, incoming) {
  const own = new Map(here.map(b => [b.id, b]))
  const wanted = incoming.filter(b => !own.has(b.id) || new Date(b.lastEdited) > new Date(own.get(b.id).lastEdited))
  const ids = new Set(wanted.map(b => b.id))
  return { books: [...wanted, ...here.filter(b => !ids.has(b.id))], count: wanted.length }
}

export function newManuscript(title, now = new Date()) {
  return {
    id: crypto.randomUUID(), title, genre: 'Unspecified', synopsis: '', lastEdited: now.toISOString(),
    coverGradient: 'linear-gradient(to bottom right, #4b5563, #000000)', activeStructure: 'custom', manuscript: '',
    ...Object.fromEntries(LISTS.map(key => [key, []])),
  }
}

// ---------------------------------------------------------------- the desk's storage

export function loadManuscripts() {
  try { return readManuscripts(JSON.parse(localStorage.getItem(KEY))?.state?.books) ?? [] } catch { return [] }
}

// Throws when the browser storage is full, so nobody is told that something was saved when it was not.
function save(books, changed, extra = {}) {
  let stored = {}
  try { stored = JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { /* nothing stored yet */ }
  localStorage.setItem(KEY, JSON.stringify({ version: 0, ...stored, state: { ...stored.state, ...extra, books } }))
  // With an account, the desk uploads the books on this list
  const unsynced = localStorage.getItem(UNSYNCED)
  if (unsynced) localStorage.setItem(UNSYNCED, JSON.stringify([...new Set([...JSON.parse(unsynced), ...changed])]))
}

export function restoreManuscripts(incoming) {
  const { books, count } = mergeManuscripts(loadManuscripts(), incoming)
  if (count) save(books, incoming.map(b => b.id))
  return count
}

// Puts a passage into the Sandbox of a manuscript. Without an id it goes into a new one.
export function addPassage(id, { text, source, title }) {
  const now = new Date()
  const books = loadManuscripts()
  const book = books.find(b => b.id === id) ?? newManuscript(title, now)
  const snippet = { id: `snip-${crypto.randomUUID()}`, content: text, color: TAPE[book.snippets.length % TAPE.length], createdAt: now.toISOString(), tag: 'Reading', source }
  const next = { ...book, snippets: [snippet, ...book.snippets], lastEdited: now.toISOString() }
  save([next, ...books.filter(b => b.id !== book.id)], [book.id])
  return next
}

// The iPhone app only finds a page by its file name
export const workspaceLink = id => `/workspace${globalThis.Capacitor?.isNativePlatform?.() ? '/index.html' : ''}?book=${encodeURIComponent(id)}`

// The desk opens a manuscript in the room that was used last
export function openInSandbox(id) {
  save(loadManuscripts(), [], { activeModule: 'sandbox' })
  location.href = workspaceLink(id)
}
