# Task 8-b: Calendar & Reminders View for LexAI

## Summary
Built a comprehensive Calendar & Reminders view for the LexAI AI Legal Assistant dashboard.

## Files Modified
1. **`/home/z/my-project/src/lib/store.ts`** - Added `"calendar"` to the `DashboardView` type union
2. **`/home/z/my-project/src/components/dashboard/sidebar.tsx`** - Added `CalendarDays` icon import and Calendar nav item in the Legal Tools section (after Translation)
3. **`/home/z/my-project/src/components/dashboard/dashboard-shell.tsx`** - Added `CalendarView` import and `"calendar"` case in renderView

## Files Created
1. **`/home/z/my-project/src/app/api/calendar/route.ts`** - Calendar API route with:
   - GET: Returns calendar events (document expiry dates from DB, mock court dates, mock custom reminders) and all user documents for the reminder dialog
   - POST: Creates a custom reminder stored as HistoryItem with action="reminder"
   - DELETE: Removes a reminder by ID

2. **`/home/z/my-project/src/components/dashboard/views/calendar.tsx`** - Full Calendar view component with:
   - **Calendar Header**: Month/Year with gradient-text, prev/next navigation, Today button, Add Reminder button
   - **Calendar Grid**: 7-column, 5-6 row month grid with day headers, colored dots for events (red=expiry, amber=deadline, emerald=court, primary=custom), today highlight, selected day ring, smooth month transitions
   - **Event List Panel**: Right-side panel showing events for selected day with color-coded borders, event details, type badges, and delete buttons
   - **Add Reminder Dialog**: Full dialog with title, date picker, time input, type selector (Contract Expiry, Deadline, Court Date, Custom), description textarea, related document selector
   - **Upcoming Reminders Panel**: Next 5 upcoming events with countdown badges, urgency-based color coding (overdue=red, today=red+pulse, week=amber, month=primary, later=muted), click-to-navigate
   - **Quick Stats Row**: 4 stat cards for deadlines, expiring contracts, court dates, and custom reminders with animate-scale-in

## Design
- Brown color theme throughout (gradient-bg, gradient-text, primary brown)
- Uses existing CSS utilities: card-hover, card-glow, glass-card, glass-input, glass-strong, animate-scale-in, badge-pulse, dot-pulse, gradient-border
- shadcn/ui components: Card, Button, Badge, Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, Input, Textarea, Label, Select
- Framer Motion for animations (AnimatePresence, motion.div)
- Responsive design (stacks on mobile, grid on desktop)
- Toast notifications via sonner

## Lint Status
✅ Passed - `bun run lint` completed with no errors
