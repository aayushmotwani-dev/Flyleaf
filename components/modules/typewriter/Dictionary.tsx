"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { readerModule, type DictEntry } from "@/lib/reader";
import Icon from "@/components/ui/Icon";

/** The offline dictionary of the reader, next to the page. A click on a similar word puts it into the text. */
export default function Dictionary({ word, onReplace, onClose }: { word: string; onReplace: ((word: string) => void) | null; onClose: () => void }) {
  const [query, setQuery] = useState(word);
  const [entry, setEntry] = useState<DictEntry | null>(null);
  const [searched, setSearched] = useState("");

  useEffect(() => {
    if (!query.trim()) return;
    let current = true;
    const timer = setTimeout(async () => {
      const found = await readerModule("dictionary").then((d) => d.lookup(query)).catch(() => null);
      if (current) { setEntry(found); setSearched(query); }
    }, 200);
    return () => { current = false; clearTimeout(timer); };
  }, [query]);

  const canReplace = onReplace && query === word;
  return (
    <motion.aside
      initial={{ x: 80, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 80, opacity: 0, transition: { duration: 0.18 } }}
      transition={{ type: "spring", damping: 28, stiffness: 300 }}
      aria-label="Dictionary"
      className="flex h-full w-80 max-w-[88vw] shrink-0 flex-col border-l border-border-color bg-sidebar max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:z-[60] max-md:shadow-2xl print:hidden"
    >
      <div className="flex items-center justify-between py-2.5 pl-5 pr-2">
        <h2 className="font-serif text-xl font-medium">Dictionary</h2>
        <button onClick={onClose} className="icon-btn h-11 w-11" aria-label="Close Dictionary"><Icon name="close" /></button>
      </div>
      <div className="px-5 pb-3">
        <input type="search" aria-label="Word" placeholder="Type a word" value={query} onChange={(e) => setQuery(e.target.value)} className="field h-10 rounded-full px-4" />
      </div>
      <div className="scroll-slim flex-1 overflow-y-auto px-5 pb-8 text-[0.92rem]" aria-live="polite">
        {!query.trim() ? <p className="text-muted">English words, looked up on this device.</p>
          : searched !== query ? null
          : !entry?.found ? <p className="text-muted">“{searched.trim()}” is not in the dictionary.</p>
          : (
            <>
              <p className="font-serif text-2xl">{entry.word}</p>
              {entry.ipa && <p className="text-muted">/{entry.ipa}/</p>}
              {entry.inflected && <p className="mt-1 text-muted">{entry.short ?? `Form of “${entry.lemma}”`}</p>}
              {entry.groups.map((group) => (
                <section key={group.label} className="mt-5">
                  <h3 className="text-[0.8rem] font-semibold text-accent">{group.label}</h3>
                  <ol className="mt-1.5 space-y-3">
                    {group.senses.slice(0, 4).map((sense, i) => (
                      <li key={i}>
                        <p>{sense.definition}</p>
                        {sense.examples[0] && <p className="mt-0.5 text-muted">“{sense.examples[0]}”</p>}
                        {sense.synonyms.length > 0 && (
                          <p className="mt-1.5 flex flex-wrap gap-1.5">
                            {sense.synonyms.slice(0, 6).map((s) => (
                              <button key={s} onClick={() => (canReplace ? onReplace(s) : setQuery(s))} title={canReplace ? `Put “${s}” into the text` : `Look up “${s}”`} className="chip">{s}</button>
                            ))}
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
            </>
          )}
      </div>
    </motion.aside>
  );
}
