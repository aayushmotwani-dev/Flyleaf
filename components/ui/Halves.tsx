import { READER } from "@/lib/reader";

/** Write or read: the two halves of the app. */
export default function Halves() {
  return (
    <nav aria-label="Flyleaf" className="segment">
      <span aria-current="page">Write</span>
      <a href={READER}>Read</a>
    </nav>
  );
}
