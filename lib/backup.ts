import type { Book } from "@/data/mockData";
import { readManuscripts } from "../public/reader/js/manuscripts.js";

/** Reads a backup that holds only manuscripts (.json). Null if it is something else. */
export function readBackup(text: string): Book[] | null {
  const data = JSON.parse(text) as { app?: unknown; books?: unknown };
  return data?.app === "Manuscripta" ? (readManuscripts(data.books) as Book[] | null) : null;
}
