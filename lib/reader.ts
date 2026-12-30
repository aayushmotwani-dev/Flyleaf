// The reading half is plain JavaScript in public/reader and is not part of the build. Its modules are
// loaded when they are needed, from the same address the reader uses.
import type { Book } from "@/data/mockData";
import { getParagraphs } from "./analysis.ts";
import { getCover } from "./covers.ts";
import { buildEpub, splitChapters } from "./epub.ts";
import { fileName } from "./text.ts";

export interface ReadingBook {
  id: string; title: string; author: string; progress: number; addedAt: number; openedAt: number;
  finishedAt?: number; chapter?: string; cover: { buffer: ArrayBuffer; type: string } | null;
}
export interface DictEntry {
  word: string; lemma: string; found: boolean; inflected?: boolean; ipa?: string | null; short?: string;
  groups: { label: string; senses: { definition: string; examples: string[]; synonyms: string[] }[] }[];
}
interface Modules {
  db: { getAll(store: "books"): Promise<ReadingBook[]> };
  importer: { importFile(file: File): Promise<{ book: ReadingBook; status: "added" | "existing" }>; importOwn(file: File, id: string): Promise<string>; requestPersistence(): Promise<boolean> };
  pdf2epub: { isPdf(file: File): Promise<boolean>; pdfToEpub(file: File, options: { onProgress: (page: number, total: number) => void }): Promise<{ file: File; scanned: boolean }> };
  dictionary: { lookup(word: string): Promise<DictEntry | null>; lookupable(text: string): string | null };
  backup: { makeBackup(): Promise<File>; restoreBackup(file: File): Promise<{ added: number; updated: number; notes: number; manuscripts: number; skipped: number }> };
}

export const READER = "/reader/index.html";
export const readerLink = (id: string, cfi?: string) => `${READER}#/read/${id}${cfi ? `?at=${encodeURIComponent(cfi)}` : ""}`;

export const readerModule = <K extends keyof Modules>(name: K): Promise<Modules[K]> =>
  import(/* webpackIgnore: true */ /* turbopackIgnore: true */ `/reader/js/${name}.js`);

/** Light or dark for both halves of the app. */
export function shareTheme(theme: "light" | "dark") {
  try {
    const key = "quire.settings.v1", saved = localStorage.getItem(key);
    if (saved) localStorage.setItem(key, JSON.stringify({ ...JSON.parse(saved), appearance: theme }));
  } catch { /* the reader then keeps its own */ }
}

/** The cover as a picture: cloth, foil pattern and title, like the book on the shelf. */
async function drawCover(book: Book, foil: Element | null): Promise<ArrayBuffer | undefined> {
  const canvas = document.createElement("canvas");
  canvas.width = 600; canvas.height = 900;
  const ctx = canvas.getContext("2d")!;
  const [light, dark] = getCover(book).background.match(/#[0-9a-f]{6}/gi) ?? ["#3f4859", "#252b37"];
  const cloth = ctx.createLinearGradient(80, 0, 520, 900);
  cloth.addColorStop(0, light); cloth.addColorStop(1, dark ?? light);
  ctx.fillStyle = cloth; ctx.fillRect(0, 0, 600, 900);
  const shade = ctx.createLinearGradient(0, 315, 0, 630); // the same shade as .cloth::before
  shade.addColorStop(0, "rgba(0,0,0,.36)"); shade.addColorStop(1, "rgba(0,0,0,.08)");
  ctx.fillStyle = shade; ctx.fillRect(0, 0, 600, 900);
  ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.fillRect(34, 0, 5, 900);

  if (foil) {
    const svg = foil.cloneNode(true) as SVGElement;
    svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svg.setAttribute("width", "468"); svg.setAttribute("height", "482");
    svg.removeAttribute("class"); svg.style.color = "#e3c27e";
    const picture = new Image();
    picture.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
    try { await picture.decode(); ctx.drawImage(picture, 84, 372); } catch { /* the cover then has no pattern */ }
  }
  const serif = getComputedStyle(document.body).getPropertyValue("--font-display") || "Georgia, serif";
  ctx.fillStyle = "#fbf3e2"; ctx.textBaseline = "top";
  let size = 76, lines: string[] = [];
  for (; size > 34; size -= 4) {
    ctx.font = `500 ${size}px ${serif}`;
    lines = [""];
    for (const word of book.title.split(/\s+/)) {
      const next = `${lines[lines.length - 1]} ${word}`.trim();
      if (ctx.measureText(next).width > 460) lines.push(word); else lines[lines.length - 1] = next;
    }
    lines = lines.filter(Boolean);
    if (lines.length * size * 1.08 < 270 && lines.every((l) => ctx.measureText(l).width <= 460)) break;
  }
  lines.forEach((line, i) => ctx.fillText(line, 84, 78 + i * size * 1.08));
  return new Promise((done) => canvas.toBlob((blob) => done(blob?.arrayBuffer()), "image/jpeg", 0.9));
}

/** The manuscript as an EPUB file. Runs in the browser, because it cleans the HTML with DOMParser. */
export async function toEpub(book: Book, html = book.manuscript): Promise<File> {
  const doc = new DOMParser().parseFromString(
    /<[a-z][^>]*>/i.test(html) ? html : getParagraphs(html).map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`).join(""), "text/html");
  doc.querySelectorAll("script, style, iframe, object, embed, form").forEach((el) => el.remove());
  doc.querySelectorAll("*").forEach((el) => [...el.attributes].forEach((a) => { if (!["href", "style", "src", "alt"].includes(a.name) || /^\s*javascript:/i.test(a.value)) el.removeAttribute(a.name); }));
  const xhtml = [...doc.body.children].map((el) => new XMLSerializer().serializeToString(el).replace(/ xmlns="[^"]*"/, "")).join("\n");
  const foil = document.querySelector(`[data-foil="${CSS.escape(book.id)}"]`);
  const epub = buildEpub({
    id: book.id, title: book.title, synopsis: book.synopsis, genre: book.genre === "Unspecified" ? "" : book.genre,
    modified: new Date(book.lastEdited).toISOString(), chapters: splitChapters(xhtml, book.title), cover: await drawCover(book, foil),
  });
  return new File([epub], `${fileName(book.title)}.epub`, { type: "application/epub+zip" });
}

/** Puts the manuscript on the reading shelf and returns the address of the book. */
export async function readAsBook(book: Book, html?: string): Promise<string> {
  const { importOwn } = await readerModule("importer");
  return readerLink(await importOwn(await toEpub(book, html), `own-${book.id}`));
}
