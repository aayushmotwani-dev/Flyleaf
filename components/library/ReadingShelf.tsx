"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { getCover } from "@/lib/covers";
import { play } from "@/lib/sound";
import { READER, readerLink, readerModule, type ReadingBook } from "@/lib/reader";
import Icon from "@/components/ui/Icon";
import CoverArt from "./CoverArt";

const SHOWN = 10;

function ReadingCard({ book }: { book: ReadingBook & { url?: string } }) {
  const soundOn = useAppStore((s) => s.soundOn);
  const [isOpening, setIsOpening] = useState(false);
  const cloth = getCover(book);
  // Spine and back continue the left edge of the cover picture
  const edge = book.url ? `url(${book.url}) 0 50% / 1200% 100%` : cloth.background;
  const percent = Math.round(book.progress * 100);
  const status = book.finishedAt ? "Finished" : percent ? `${percent} % read` : "Not started";

  const open = (e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // a new tab or window
    e.preventDefault();
    if (isOpening) return;
    setIsOpening(true);
    play("book", soundOn);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => { location.href = readerLink(book.id); setIsOpening(false); }, calm ? 0 : 520);
  };

  return (
    <div className="shelf-cell">
      <a href={readerLink(book.id)} onClick={open} aria-label={`Read ${book.title}`} className="book-link book-scene relative z-10 mx-auto block w-[82%] max-w-[12rem] pb-[1px] outline-offset-8">
        <span aria-hidden="true" className="absolute -bottom-1.5 left-[2%] right-[-6%] h-4 rounded-[50%] bg-black/45 blur-md" />
        <span className="book block" data-open={isOpening} style={{ "--thick": "24px" } as React.CSSProperties}>
          <span className="book-back cloth" style={{ background: edge }} />
          <span className="book-first" />
          <span className="book-pages" />
          <span className="book-spine cloth flex items-center justify-center overflow-hidden" style={{ background: edge }}>
            <span className="foil truncate font-serif text-[11px] [writing-mode:vertical-rl]">{book.title}</span>
          </span>
          {book.url ? (
            // eslint-disable-next-line @next/next/no-img-element -- a picture from this device, nothing to optimise
            <img src={book.url} alt="" className="book-front h-full w-full object-cover" />
          ) : (
            <span className="book-front cloth overflow-hidden" style={{ background: cloth.background }}>
              <span className="@container absolute inset-0 block">
                <span className="absolute inset-x-0 top-0 line-clamp-4 break-words pl-[14%] pr-[8%] pt-[11%] font-serif text-[clamp(1rem,12.5cqw,1.6rem)] font-medium leading-[1.08] text-[#fbf3e2] [text-shadow:0_1px_2px_rgba(0,0,0,0.5)]">{book.title}</span>
                <CoverArt pattern={cloth.pattern} className="foil absolute bottom-[5%] left-[14%] w-[78%]" />
              </span>
            </span>
          )}
        </span>
      </a>
      <div className="relative z-10 mt-3 h-[3.9rem]">
        <div className="rounded-md border border-black/25 bg-[#f4ecdb] px-2.5 py-1.5 text-[#241d15] shadow-[0_2px_3px_rgba(0,0,0,0.4),inset_0_0_0_1px_rgba(255,255,255,0.6)]">
          <p className="truncate text-[0.8rem] font-semibold">{book.id.startsWith("own-") ? "Your manuscript" : book.author || "Unknown author"}</p>
          <p className="truncate text-[0.72rem] text-[#5b4f3f]">{status}</p>
          <span aria-hidden="true" className="mt-1 block h-[3px] overflow-hidden rounded-full bg-[#241d15]/15">
            <span className="block h-full rounded-full bg-[#a8330f]" style={{ width: `${book.finishedAt ? 100 : percent}%` }} />
          </span>
        </div>
      </div>
    </div>
  );
}

/** The books you read, next to the ones you write. They live in the reader's own storage on this device. */
export default function ReadingShelf() {
  const setNotice = useAppStore((s) => s.setNotice);
  const [books, setBooks] = useState<(ReadingBook & { url?: string })[] | null>(null);
  const [busy, setBusy] = useState("");
  const [dropping, setDropping] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);

  const load = useCallback(async () => {
    const all = await readerModule("db").then((db) => db.getAll("books")).catch(() => []);
    const old = urls.current;
    urls.current = [];
    setBooks(all.sort((a, b) => Math.max(b.openedAt, b.addedAt) - Math.max(a.openedAt, a.addedAt)).map((book, i) => {
      if (!book.cover?.buffer || i >= SHOWN) return book;
      const url = URL.createObjectURL(new Blob([book.cover.buffer], { type: book.cover.type }));
      urls.current.push(url);
      return { ...book, url };
    }));
    setTimeout(() => old.forEach((url) => URL.revokeObjectURL(url)), 1000);
  }, []);

  useEffect(() => {
    const start = setTimeout(load, 0);
    // Also when the browser brings this page back from its memory, or after a restored backup
    const again = (e: Event) => { if (!(e instanceof PageTransitionEvent) || e.persisted) void load(); };
    window.addEventListener("pageshow", again);
    window.addEventListener("reading-changed", again);
    return () => { clearTimeout(start); window.removeEventListener("pageshow", again); window.removeEventListener("reading-changed", again); };
  }, [load]);

  const add = async (files: FileList | null) => {
    const list = [...(files ?? [])];
    if (!list.length || busy) return;
    const added: string[] = [], problems: string[] = [];
    const [{ importFile, requestPersistence }, { isPdf, pdfToEpub }] = await Promise.all([readerModule("importer"), readerModule("pdf2epub")]);
    for (const file of list) {
      setBusy(`Adding ${file.name}`);
      try {
        const epub = (await isPdf(file)) ? (await pdfToEpub(file, { onProgress: (page, total) => setBusy(`${file.name}: page ${page} of ${total}`) })).file : file;
        const { book, status } = await importFile(epub);
        if (status === "added") added.push(book.title); else problems.push(`${book.title} is already here`);
      } catch (error) {
        problems.push(error instanceof Error && error.message ? error.message : `${file.name} could not be added.`);
      }
    }
    setBusy("");
    if (added.length) void requestPersistence();
    await load();
    setNotice({ text: [added.length === 1 ? `Added ${added[0]}` : added.length ? `Added ${added.length} books` : "", ...problems].filter(Boolean).join(". ") });
  };

  const count = books?.length ?? 0;
  return (
    <section
      aria-labelledby="reading"
      className={`mt-14 rounded-2xl outline-2 outline-offset-8 ${dropping ? "outline-dashed outline-accent" : "outline-transparent"}`}
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDropping(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false); }}
      onDrop={(e) => { if (!e.dataTransfer.types.includes("Files")) return; e.preventDefault(); setDropping(false); void add(e.dataTransfer.files); }}
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="reading" className="mr-auto font-serif text-3xl font-medium tracking-[-0.02em]">Your reading</h2>
        {busy && <span role="status" className="max-w-full truncate text-sm text-muted">{busy}</span>}
        <button onClick={() => fileRef.current?.click()} disabled={!!busy} className="btn"><Icon name="plus" size={16} /> Add books</button>
        <a href={READER} className="btn btn-quiet"><Icon name="reading" size={17} /> {count > SHOWN ? `All ${count} books` : "Open the reader"}</a>
        <input ref={fileRef} type="file" multiple aria-label="Books to add" className="hidden" onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
      </div>
      {count > 0 ? (
        <div className="shelves mt-4 overflow-x-clip">{books!.slice(0, SHOWN).map((book) => <ReadingCard key={book.id} book={book} />)}</div>
      ) : (
        <div className="shelves mt-4 overflow-x-clip">
          <div className="shelf-cell col-span-full items-center px-4 pb-28 text-center">
            {books && <>
              <p className="font-serif text-2xl">Nothing to read yet</p>
              <p className="mt-2 max-w-md text-sm text-muted">Drop an EPUB, PDF, Kindle file or comic here, or open one of your own manuscripts with “Read as a book”.</p>
            </>}
          </div>
        </div>
      )}
    </section>
  );
}
