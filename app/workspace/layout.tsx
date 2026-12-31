import Sidebar from "@/components/workspace/Sidebar";

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="workspace flex flex-col lg:flex-row overflow-hidden bg-background">
      <Sidebar />
      <main className="flex-1 min-h-0 min-w-0 overflow-hidden">{children}</main>
    </div>
  );
}
