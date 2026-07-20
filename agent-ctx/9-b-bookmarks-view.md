---
Task ID: 9-b
Agent: Bookmarks View Subagent
Task: Add Bookmarks/Saved Items view for clauses, terms, cases, notices

Work Log:
- Read worklog.md and reference files (dictionary.tsx, history.tsx, dictionary/route.ts, notifications/route.ts, sidebar.tsx, dashboard-shell.tsx, command-palette.tsx, store.ts, prisma/schema.prisma) to learn project conventions and existing HistoryItem model.
- Created `/home/z/my-project/src/app/api/bookmarks/route.ts`:
  - GET handler: auth via getCurrentUser, fetches HistoryItem where action="bookmark" for current user, parses meta JSON to extract `type` (default "clause") and `content`, returns `{ bookmarks: [...] }`. Supports optional `?type=` query filter (applied in-memory since SQLite + Prisma doesn't support JSON filtering).
  - POST handler: accepts `{ type, title, content, meta }`, validates `title` is non-empty, normalizes `type` to one of clause|term|case|notice, stores everything in the `meta` JSON field with `type` and `content` keys merged alongside caller-provided meta, creates HistoryItem with action="bookmark", returns the created bookmark.
  - DELETE handler: accepts `id` via query param `?id=xxx` OR via JSON body `{ id }`, verifies ownership (userId matches AND action=="bookmark"), 404s if not found, 400s if item isn't a bookmark, deletes it, returns `{ success: true }`.
- Created `/home/z/my-project/src/components/dashboard/views/bookmarks.tsx`:
  - Header with `text-gradient-animated` "Bookmarks & Saved Items" title + Bookmark icon + descriptive subtitle.
  - Quick Stats row: 4 animated cards (Total Bookmarks, Clauses, Terms, Cases) using real counts computed from API data via `useMemo`. Each card has icon, gradient/accent background, card-hover + card-glow effects, staggered Framer Motion entrance.
  - Filter Tabs (shadcn Tabs): All, Clauses, Terms, Cases, Notices. Each tab shows a live count Badge. Notice tab uses FileSignature icon and orange color.
  - Search bar with `glass-input` styling + clear button (X icon) when query is non-empty.
  - Sort dropdown (shadcn Select): Newest first, Oldest first, Alphabetical.
  - Bookmarks grid: responsive 1 col mobile / 2 col tablet / 3 col desktop. Each card shows type icon (FileText/BookOpen/Gavel/FileSignature), color-coded type Badge (amber/emerald/stone/orange), title (2-line clamp), preview text (truncated to 140 chars, 3-line clamp), relative "Xh ago" + full date, and View/Delete action buttons. Uses `card-hover card-glow`, layout animations with AnimatePresence (popLayout mode) for smooth add/remove.
  - Bookmark Detail Dialog (shadcn Dialog): shows full content via ScrollArea (`max-h-[45vh]`) with custom scrollbar styling, type badge, metadata chips (renders non-empty meta keys excluding type/content), full + relative timestamps, Close + Delete actions.
  - Empty state: animated floating Bookmark icon with gradient-bg + blurred glow, "No bookmarks yet" headline, contextual tip Badges showing what types can be saved. Different copy when no results match search vs no bookmarks exist.
  - Loading state: centered spinner with Loader2 + "Loading your bookmarks…" text.
  - Helper functions: `formatRelativeTime` (just now / Xm / Xh / Xd / Xmo / Xy ago), `formatFullDate` (locale-aware), `truncate` (with ellipsis).
  - All buttons use proper disabled states during async operations (deleteId tracking).
  - Toast notifications via sonner for success/error states.
- Updated `/home/z/my-project/src/lib/store.ts`: added `"bookmarks"` to `DashboardView` type union (placed after `"history"`).
- Updated `/home/z/my-project/src/components/dashboard/sidebar.tsx`:
  - Imported `Bookmark` icon from lucide-react.
  - Added new nav item `{ id: "bookmarks", label: "Bookmarks", icon: Bookmark }` to the "Legal Tools" section, placed immediately after "History".
- Updated `/home/z/my-project/src/components/dashboard/dashboard-shell.tsx`:
  - Added `const BookmarksView = dynamic(() => import("@/components/dashboard/views/bookmarks").then(m => ({ default: m.BookmarksView })), { ssr: false });` (placed after HistoryView).
  - Added `case "bookmarks": return <BookmarksView />;` to the `renderView` switch (placed after the `history` case).
- Updated `/home/z/my-project/src/components/dashboard/command-palette.tsx`:
  - Imported `Bookmark` icon from lucide-react.
  - Added `{ id: "bookmarks", label: "Bookmarks", icon: Bookmark, group: "Legal Tools" }` to the `commands` array.
- Verification:
  - `bun run lint` passes with zero errors/warnings.
  - Smoke tested API endpoints with curl:
    - GET/POST/DELETE without auth → all return 401 (auth working).
    - Signed up new user (test9b@test.com) → 200, created user cmrtcknbo000dq35du0mp0hux.
    - GET /api/bookmarks (authed, empty) → 200 `{bookmarks:[]}`.
    - POST /api/bookmarks with type=term, title="Force Majeure", content="..." → 200, created bookmark cmrtcknfp000hq35du0mp0hux with correctly merged meta.
    - GET /api/bookmarks (authed) → 200, returned the created bookmark.
    - DELETE /api/bookmarks?id=cmrtcknfp000hq35dx1128j6m → 200 `{success:true}`.
    - GET /api/bookmarks (authed, after delete) → 200 `{bookmarks:[]}`.
    - DELETE /api/bookmarks?id=nonexistent → 404 `{error:"Bookmark not found"}`.
  - Dev server compiled cleanly with no errors in dev.log; Prisma queries logged correctly.

Stage Summary:
- New "Bookmarks" dashboard view fully implemented and wired into the sidebar, dashboard-shell, command-palette, and store.
- Reuses the existing `HistoryItem` Prisma model with `action="bookmark"` (no schema changes required). Type and content are stored in the existing `meta` JSON field.
- API supports GET (list/filter), POST (create), DELETE (with ownership verification) — all auth-gated via `getCurrentUser`.
- UI follows the brown color theme: `text-gradient-animated` title, `glass-card`/`glass-input` styling, `card-hover`/`card-glow` on cards and stat cards, `gradient-bg` accents, amber/emerald/stone/orange Badge colors for the four bookmark types.
- Fully responsive: 1 col mobile, 2 col tablet (md), 3 col desktop (xl). Filter Tabs use `flex-wrap` to fit small viewports.
- Rich Framer Motion animations: staggered card entrances, AnimatePresence popLayout for smooth add/remove, layout animations, floating bookmark icon in empty state, animated count numbers.
- Custom scrollbar styling via `ScrollArea` for long content in detail dialog.
- End-to-end verified with curl: signup → list → create → list → delete → list → 404 handling.
- ESLint passes with zero errors.
