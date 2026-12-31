"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import BookInitializer from "@/components/workspace/BookInitializer";
import ModuleRenderer from "@/components/workspace/ModuleRenderer";

// The book is in the query, so this is one fixed file. The installed apps have no server to make a page per book.
function Workspace() {
  const bookId = useSearchParams().get("book") ?? "";
  return (
    <>
      <BookInitializer bookId={bookId} />
      <ModuleRenderer bookId={bookId} />
    </>
  );
}

export default function WorkspacePage() {
  return <Suspense><Workspace /></Suspense>;
}
