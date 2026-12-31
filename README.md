# Flyleaf

A desk for writing a book and a shelf for reading other people's, in one app. [Open Flyleaf in the browser](https://flyleaf-aayush.vercel.app) or [install it on Windows, Mac or iPhone](INSTALL.md).

I had built two separate apps: [Manuscripta](https://github.com/aayushmotwani-dev/writing-app) for planning and writing stories, and [Quire](https://github.com/aayushmotwani-dev/Quire-Epub-Reader) for reading e-books. Flyleaf puts both in one place and connects them.

![The writing desk with a 3D typewriter, and the shelf of manuscripts below it](docs/home.webp)

## How the two halves work together

Select a passage in any book and choose "Use in my writing". It lands in the Sandbox of the manuscript you pick, with a link that opens the book at the same place again.

![Choosing a manuscript for a passage from a book](docs/use-in-my-writing.webp)

![The Sandbox, with the passage and its link back to the book as the first card](docs/sandbox.webp)

"Read as a book" turns a manuscript into an EPUB with a cover and chapters and opens it in the reader. Every Heading 1 starts a chapter. Your highlights and your place stay when you make the book again after a change. The same EPUB can be exported and opened in other readers.

![Two manuscripts as books on the reading shelf](docs/shelves.webp)

The reader's dictionary also works in the editor. Look up a selected word, and click a similar word to replace it.

![The dictionary next to the draft](docs/dictionary.webp)

One backup file holds the manuscripts, the books, the highlights and the reading statistics. Light and dark mode are shared.

## Writing

There are seven places to work on a story: Sandbox for loose ideas, Neural Net for a map of characters and events, Blueprint for acts and beats, Typewriter for the text, Editor's Desk for word counts and repeated words, Lookbook for pictures, and Timeline. The text can be exported as plain text, Markdown, PDF or EPUB.

The typewriter on the desk is a 3D model. Its keys, type bars and carriage move when you type a title.

## Reading

The reader opens EPUB, PDF, MOBI, AZW3, FB2, CBZ and CBR files, as long as they have no copy protection. It has highlights in five colours, notes, bookmarks, search, quote cards, reading goals and statistics, twelve typefaces, five page themes and seven app styles. It starts in the look of Quire, black and orange with the name set in dots. A lamp-lit Desk look that matches the writing half is one of the other styles.

![The library with reading goals and the book that was opened last](docs/library.webp)

![A page of the reader with the menu for a selected word](docs/reader.webp)

## Installed apps

The same app runs on Windows, Mac and iPhone, without a browser and offline. GitHub builds the installers, installs each one on a fresh machine and uses it, see [INSTALL.md](INSTALL.md).

![Flyleaf in the iPhone simulator: the desk, the editor, a manuscript as a book and the library](docs/iphone.webp)

## Run it

Requires Node.js 22.18 or newer.

```bash
git clone https://github.com/aayushmotwani-dev/Flyleaf.git
cd Flyleaf
npm install
npm run dev
```

The app runs at http://localhost:3000. The button "Load example projects" fills the shelf.

Everything is stored in the browser. With your own Supabase project you can sign in and keep the manuscripts in the cloud, see [supabase/README.md](supabase/README.md). Books and highlights are never uploaded.

`npm test` checks the word count, backups, merging of manuscripts, chapters and the EPUB file.

## How it is put together

| Part | Where |
| --- | --- |
| Writing desk | Next.js, React and TypeScript in `app`, `components` and `lib` |
| Reader | Plain JavaScript without a build step in `public/reader`, with foliate-js |
| Connection | `public/reader/js/manuscripts.js`, used by both halves |
| Typewriter | Blender scripts in `models`, drawn with three.js |
| Storage | `localStorage` for manuscripts, IndexedDB for books |
| Installed apps | Electron and Capacitor in `native`, built and tested by `.github/workflows/apps.yml` |

The reader is a copy of Quire with changes. Both halves run on the same address, so they can read the same browser storage. There is no server between them.

## Known limits

- The installed apps are not signed, so Windows and macOS warn at the first start. On an iPhone the app has to be installed again every 7 days with a free Apple ID.
- The curling page only works in the installed apps. In the browser pages slide.
- The cloud sync covers manuscripts, not books. I have not tested signing in with this combined version yet.
- The browser limits `localStorage` to about 5 MB. The app tells you when a change could not be saved.
- Tested in Chrome at desktop, tablet and phone size. Edge, Firefox and the engine of Safari passed a shorter test. Not yet tested on a real phone.

## License

[MIT](LICENSE) for my own code and models. The bundled fonts, the dictionary and the reader libraries keep their own licenses, listed in [THIRD_PARTY.md](THIRD_PARTY.md).

---

[Aayush Motwani](https://github.com/aayushmotwani-dev) · [Engineering portfolio](https://aayushmotwani.vercel.app/)
