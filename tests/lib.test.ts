import assert from "node:assert/strict";
import { test } from "node:test";
import { getParagraphs, splitSentences } from "../lib/analysis.ts";
import { readBackup } from "../lib/backup.ts";
import { buildEpub, splitChapters } from "../lib/epub.ts";
import { countWords, fileName } from "../lib/text.ts";
import { mergeManuscripts } from "../public/reader/js/manuscripts.js";

test("words are counted in HTML and in plain text", () => {
  assert.equal(countWords("<p>One <strong>two</strong></p><p>three</p>"), 3);
  assert.equal(countWords("One two\n\nthree"), 3);
  assert.equal(countWords("<p></p>"), 0);
  assert.equal(countWords(undefined), 0);
});

test("a title or a decimal point does not end a sentence", () => {
  assert.equal(splitSentences("Dr. Vasik waits. It is 3.5 degrees. Why?").length, 3);
  assert.deepEqual(getParagraphs("<p>Tom &lt;3</p><p>Ann</p>"), ["Tom <3", "Ann"]);
});

test("a title becomes a safe file name", () => {
  assert.equal(fileName('Ember: "Bone" / 2'), "Ember Bone  2");
  assert.equal(fileName("???"), "Untitled");
});

const lists = { acts: [], beats: [], characters: [], snippets: [], references: [], neuralNodes: [], neuralEdges: [] };
const book = { id: "a", title: "A", manuscript: "", lastEdited: "2026-12-30T10:00:00.000Z", ...lists };
const file = (books: unknown, app = "Manuscripta") => JSON.stringify({ app, books });

test("a good backup is read and missing texts are filled in", () => {
  assert.equal(readBackup(file([book]))?.[0].genre, "Unspecified");
});

test("anything else is refused", () => {
  assert.equal(readBackup(file([book], "Other")), null);
  assert.equal(readBackup(file([{ ...book, acts: undefined }])), null);
  assert.equal(readBackup(file([{ ...book, beats: [{ title: "no id" }] }])), null);
  assert.equal(readBackup(file([{ ...book, lastEdited: "never" }])), null);
  assert.throws(() => readBackup("not json"));
});

test("the newer copy of a manuscript wins", () => {
  const newer = { ...book, title: "B", lastEdited: "2026-12-31T10:00:00.000Z" };
  assert.deepEqual(mergeManuscripts([book], [newer]), { books: [newer], count: 1 });
  assert.deepEqual(mergeManuscripts([newer], [book]), { books: [newer], count: 0 });
});

test("every Heading 1 starts a chapter", () => {
  const chapters = splitChapters("<p>Before</p><h1>One &amp; <em>two</em></h1><p>a</p><h1></h1><h1>Three</h1><p>b</p>", "My <book>");
  assert.deepEqual(chapters.map((c) => c.title), ["My &lt;book&gt;", "One &amp; two", "Three"]);
  assert.equal(splitChapters("", "Empty").length, 1);
});

test("an e-book starts with its type and lists every chapter", async () => {
  const blob = buildEpub({ id: "a", title: "Rock & Roll", modified: "2026-12-30T10:00:00.000Z", chapters: splitChapters("<h1>One</h1><p>a</p><h1>Two</h1><p>b</p>", "x") });
  const text = new TextDecoder().decode(await blob.arrayBuffer());
  assert.equal(text.slice(30, 58), "mimetypeapplication/epub+zip");
  assert.match(text, /<dc:title>Rock &amp; Roll<\/dc:title>/);
  assert.match(text, /dcterms:modified">2026-12-30T10:00:00Z</);
  assert.equal(text.match(/<itemref /g)?.length, 3);
  assert.match(text, /<a href="chapter-2.xhtml">Two<\/a>/);
});
