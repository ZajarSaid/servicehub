import type { ReactNode } from "react";

// Remount only the scroll container when switching sections.
export default function AdminContent({ children }: { children: ReactNode }) {
  return (
    <main
      id="admin-content"
      tabIndex={-1}
      className="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-7 sm:px-8 lg:px-10 lg:py-10"
    >
      <div className="mx-auto max-w-6xl">{children}</div>
    </main>
  );
}
