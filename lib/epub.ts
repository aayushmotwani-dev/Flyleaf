import { ZipStore } from "../public/reader/js/zipstore.js";

export interface Chapter { title: string; html: string }

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const plain = (html: string) => html.replace(/<br\s*\/?>/g, " ").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim(); // still escaped

/** Every Heading 1 starts a chapter. What stands before the first one is a chapter without a heading. */
export function splitChapters(html: string, title: string): Chapter[] {
  const parts = html.split(/(?=<h1[\s>])/).filter((part) => plain(part));
  return (parts.length ? parts : ["<p></p>"]).map((part) => ({
    title: plain(part.match(/^<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "") || escape(title),
    html: part,
  }));
}

const page = (title: string, body: string, type = "") => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${title}</title><link rel="stylesheet" type="text/css" href="style.css"/></head>
<body${type}>${body}</body>
</html>`;

const STYLE = `h1 { margin: 2.5em 0 1.6em; text-align: center; font-weight: 500; line-height: 1.2; }
h2 { margin: 2em 0 0.8em; font-weight: 600; }
p { margin: 0; text-indent: 1.4em; }
h1 + p, h2 + p, hr + p, blockquote p { text-indent: 0; }
blockquote { margin: 1em 1.6em; font-style: italic; }
hr { width: 4em; margin: 1.8em auto; border: 0; border-top: 1px solid; }
.title { margin-top: 30%; text-align: center; text-indent: 0; }
.cover { margin: 0; text-align: center; text-indent: 0; }
.cover img { max-width: 100%; max-height: 100%; }`;

/** Packs a manuscript as an EPUB 3 book. The chapters must already be valid XHTML. */
export function buildEpub({ id, title, language = "en", synopsis = "", genre = "", modified, chapters, cover }: {
  id: string; title: string; language?: string; synopsis?: string; genre?: string; modified: string; chapters: Chapter[]; cover?: ArrayBuffer;
}): Blob {
  const zip = new ZipStore();
  const name = (i: number) => `chapter-${i + 1}.xhtml`;
  zip.add("mimetype", "application/epub+zip"); // the format wants this file first
  zip.add("META-INF/container.xml", `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`);
  zip.add("OEBPS/book.opf", `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="${escape(language)}">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="id">urn:flyleaf:${escape(id)}</dc:identifier><dc:title>${escape(title)}</dc:title><dc:language>${escape(language)}</dc:language>
${genre ? `<dc:subject>${escape(genre)}</dc:subject>` : ""}${synopsis ? `<dc:description>${escape(synopsis)}</dc:description>` : ""}
<meta property="dcterms:modified">${modified.replace(/\.\d+Z$/, "Z")}</meta>
</metadata>
<manifest>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="style" href="style.css" media-type="text/css"/>
${cover ? `<item id="cover-image" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/><item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>` : ""}
<item id="title" href="title.xhtml" media-type="application/xhtml+xml"/>
${chapters.map((_, i) => `<item id="c${i + 1}" href="${name(i)}" media-type="application/xhtml+xml"/>`).join("\n")}
</manifest>
<spine>${cover ? `<itemref idref="cover"/>` : ""}<itemref idref="title"/>${chapters.map((_, i) => `<itemref idref="c${i + 1}"/>`).join("")}</spine>
</package>`);
  zip.add("OEBPS/nav.xhtml", page(escape(title), `<nav epub:type="toc"><ol>${chapters.map((c, i) => `<li><a href="${name(i)}">${c.title}</a></li>`).join("")}</ol></nav>`));
  zip.add("OEBPS/style.css", STYLE);
  if (cover) {
    zip.add("OEBPS/cover.jpg", cover);
    zip.add("OEBPS/cover.xhtml", page(escape(title), `<p class="cover"><img src="cover.jpg" alt="${escape(title)}"/></p>`));
  }
  zip.add("OEBPS/title.xhtml", page(escape(title), `<h1 class="title">${escape(title)}</h1>`));
  chapters.forEach((c, i) => zip.add(`OEBPS/${name(i)}`, page(c.title, c.html)));
  return zip.finish("application/epub+zip");
}
