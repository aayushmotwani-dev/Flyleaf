"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useAppStore } from "@/store/useAppStore";
import BookCard from "@/components/library/BookCard";
import Desk from "@/components/library/Desk";
import ReadingShelf from "@/components/library/ReadingShelf";
import Halves from "@/components/ui/Halves";
import Icon from "@/components/ui/Icon";
import SyncStatus from "@/components/ui/SyncStatus";
import { useAuth } from "@/context/AuthContext";
import { useMounted } from "@/lib/hooks/useMounted";
import { readBackup } from "@/lib/backup";
import { readerModule, shareTheme } from "@/lib/reader";
import { saveFile } from "@/lib/text";

export default function LibraryPage() {
  const books = useAppStore((s) => s.books);
  const loadExampleBooks = useAppStore((s) => s.loadExampleBooks);
  const restoreBooks = useAppStore((s) => s.restoreBooks);
  const setNotice = useAppStore((s) => s.setNotice);
  const { user, signOut, isConfigured } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const fileRef = useRef<HTMLInputElement>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState<"edited" | "alphabetical">("edited");
  const [genreFilter, setGenreFilter] = useState<string | null>(null);

  const genres = useMemo(() => Array.from(new Set(books.map((b) => b.genre).filter(Boolean))).sort(), [books]);
  // A genre disappears with its last book. Then show all books again.
  const activeGenre = genreFilter && genres.includes(genreFilter) ? genreFilter : null;

  const filteredBooks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return books
      .filter((b) => b.title.toLowerCase().includes(query))
      .filter((b) => (activeGenre ? b.genre === activeGenre : true))
      .sort((a, b) => sortOption === "edited" ? new Date(b.lastEdited).getTime() - new Date(a.lastEdited).getTime() : a.title.localeCompare(b.title));
  }, [books, searchQuery, activeGenre, sortOption]);

  // One file for both halves: manuscripts, books, highlights and settings
  const backUp = async () => {
    try {
      const file = await (await readerModule("backup")).makeBackup();
      saveFile(file.name, file);
      setNotice({ text: "Backup saved with your manuscripts and your books" });
    } catch { setNotice({ text: "The backup could not be made" }); }
  };

  const restore = async (file: File | undefined) => {
    if (!file) return;
    let count = 0;
    try {
      if (/\.json$/i.test(file.name)) {
        const incoming = readBackup(await file.text()); // a backup from Manuscripta
        if (!incoming) throw new Error();
        count = restoreBooks(incoming);
      } else {
        const result = await (await readerModule("backup")).restoreBackup(file);
        await useAppStore.persist.rehydrate();
        window.dispatchEvent(new Event("reading-changed"));
        count = result.added + result.updated + result.notes + result.manuscripts;
        if (result.skipped) { setNotice({ text: `Restored, but ${result.skipped} ${result.skipped === 1 ? "book is" : "books are"} missing from the backup or damaged` }); return; }
      }
    } catch { setNotice({ text: "This file is not a Flyleaf backup" }); return; }
    setNotice({ text: count ? "Backup restored" : "Everything in this backup is already here" });
  };

  return (
    <div className="min-h-dvh">
      <div className="desk">
        <header className="relative z-20 mx-auto flex max-w-[96rem] items-center justify-between gap-4 px-5 pt-5 sm:px-8">
          <div className="flex items-center gap-4"><Halves /><span className="max-sm:hidden"><SyncStatus /></span></div>
          <div className="flex items-center gap-2">
            <button onClick={() => { const next = resolvedTheme === "dark" ? "light" : "dark"; setTheme(next); shareTheme(next); }} aria-label="Toggle theme" title="Desk lamp" className="key">
              {mounted && <Icon name={resolvedTheme === "dark" ? "sun" : "moon"} size={17} />}
            </button>
            {user ? (
              <>
                <span className="key pointer-events-none text-xs font-semibold uppercase">{user.user_metadata?.full_name?.[0] || user.email?.[0] || "A"}</span>
                <span className="hidden max-w-48 truncate text-sm sm:inline">{user.user_metadata?.full_name || user.email}</span>
                <button onClick={() => signOut()} className="btn btn-quiet">Sign Out</button>
              </>
            ) : isConfigured && (
              <Link href="/login" className="btn">Sign In</Link>
            )}
          </div>
        </header>
        <div className="px-5 pt-6 text-center lg:hidden">
          <h1 className="font-serif text-5xl font-medium leading-none tracking-[-0.04em]">Flyleaf</h1>
          <p className="mt-2 text-muted">Write your book. Read everyone else’s.</p>
        </div>
        <Desk />
      </div>

      <main className="mx-auto max-w-[96rem] px-5 pb-16 pt-9 sm:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="mr-auto font-serif text-3xl font-medium tracking-[-0.02em]">Your books</h2>
          <div className="relative w-full sm:w-64">
            <Icon name="search" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" aria-label="Search manuscripts" placeholder="Search manuscripts..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} suppressHydrationWarning className="field h-10 rounded-full pl-10" />
          </div>
          {mounted && genres.length > 0 && (
            <select aria-label="Genre" value={activeGenre ?? ""} onChange={(e) => setGenreFilter(e.target.value || null)} className="btn min-w-0 flex-1 cursor-pointer sm:flex-none">
              <option value="">All Genres</option>
              {genres.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          )}
          <div className="segment" role="group" aria-label="Sort by">
            <button onClick={() => setSortOption("edited")} aria-pressed={sortOption === "edited"}>Recent</button>
            <button onClick={() => setSortOption("alphabetical")} aria-pressed={sortOption === "alphabetical"}>A-Z</button>
          </div>
        </div>

        {!mounted ? (
          <div className="flex items-center justify-center py-32"><div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" /></div>
        ) : filteredBooks.length > 0 ? (
          <div className="shelves mt-4 overflow-x-clip">
            {filteredBooks.map((book) => <BookCard key={book.id} book={book} />)}
          </div>
        ) : (
          <div className="shelves relative mt-4 overflow-x-clip">
            <div className="shelf-cell col-span-full items-center pb-28 text-center">
              <p className="font-serif text-2xl">{books.length > 0 ? "No manuscripts found" : "No books yet"}</p>
              <p className="mt-2 text-sm text-muted">{books.length > 0 ? "Try another search or genre" : "Create your first manuscript to begin"}</p>
              {books.length === 0 && <button onClick={loadExampleBooks} className="btn mt-6"><Icon name="book" size={16} /> Load example projects</button>}
            </div>
          </div>
        )}

        <ReadingShelf />

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 text-sm text-muted">
          <p>Craft worlds. Tell stories.</p>
          <div className="flex gap-1">
            <button onClick={backUp} disabled={!mounted} className="btn btn-quiet"><Icon name="down" size={16} /> Save a backup</button>
            <button onClick={() => fileRef.current?.click()} className="btn btn-quiet"><Icon name="up" size={16} /> Restore</button>
            <input ref={fileRef} type="file" accept="application/zip,.zip,application/json,.json" aria-label="Backup file" className="hidden" onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
        </footer>
      </main>
    </div>
  );
}
