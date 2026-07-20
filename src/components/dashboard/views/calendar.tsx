"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Clock,
  FileText,
  AlertTriangle,
  Gavel,
  Calendar,
  Loader2,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

// ─── Types ───────────────────────────────────────────────────────────

type EventType = "expiry" | "deadline" | "court" | "custom";

interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string | null;
  type: EventType;
  description: string;
  documentId: string | null;
  documentTitle: string | null;
}

interface DocumentOption {
  id: string;
  title: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────

const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

function isToday(year: number, month: number, day: number): boolean {
  const now = new Date();
  return now.getFullYear() === year && now.getMonth() === month && now.getDate() === day;
}

function isSameDay(dateStr: string, year: number, month: number, day: number): boolean {
  const d = new Date(dateStr);
  return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;
}

function formatCountdown(dateStr: string): string {
  const target = new Date(dateStr);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  const diffMs = target.getTime() - now.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return `${Math.abs(diffDays)} day${Math.abs(diffDays) !== 1 ? "s" : ""} overdue`;
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays < 7) return `${diffDays} days`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} week${Math.floor(diffDays / 7) !== 1 ? "s" : ""}`;
  return `${Math.floor(diffDays / 30)} month${Math.floor(diffDays / 30) !== 1 ? "s" : ""}`;
}

function getUrgency(dateStr: string): "overdue" | "today" | "week" | "month" | "later" {
  const target = new Date(dateStr);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return "overdue";
  if (diffDays === 0) return "today";
  if (diffDays <= 7) return "week";
  if (diffDays <= 30) return "month";
  return "later";
}

const typeColors: Record<EventType, string> = {
  expiry: "bg-red-500",
  deadline: "bg-amber-500",
  court: "bg-emerald-500",
  custom: "bg-primary",
};

const typeBorderColors: Record<EventType, string> = {
  expiry: "border-l-red-500",
  deadline: "border-l-amber-500",
  court: "border-l-emerald-500",
  custom: "border-l-primary",
};

const typeIcons: Record<EventType, typeof CalendarDays> = {
  expiry: AlertTriangle,
  deadline: Clock,
  court: Gavel,
  custom: CalendarDays,
};

const typeLabels: Record<EventType, string> = {
  expiry: "Contract Expiry",
  deadline: "Deadline",
  court: "Court Date",
  custom: "Custom",
};

const urgencyStyles: Record<string, string> = {
  overdue: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
  today: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20 badge-pulse",
  week: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  month: "bg-primary/10 text-primary border-primary/20",
  later: "bg-muted text-muted-foreground border-border",
};

// ─── Component ───────────────────────────────────────────────────────

export function CalendarView() {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<number | null>(today.getDate());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [documents, setDocuments] = useState<DocumentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form state
  const [formTitle, setFormTitle] = useState("");
  const [formDate, setFormDate] = useState("");
  const [formTime, setFormTime] = useState("");
  const [formType, setFormType] = useState<EventType>("custom");
  const [formDesc, setFormDesc] = useState("");
  const [formDocId, setFormDocId] = useState<string>("none");

  // Load calendar data
  useEffect(() => {
    loadCalendarData();
  }, [currentYear, currentMonth]);

  const loadCalendarData = async () => {
    try {
      const res = await fetch(
        `/api/calendar?year=${currentYear}&month=${currentMonth + 1}`
      );
      const data = await res.json();
      if (res.ok) {
        setEvents(data.events || []);
        setDocuments(data.documents || []);
      }
    } catch {
      toast.error("Failed to load calendar data");
    } finally {
      setLoading(false);
    }
  };

  // Navigation
  const goToPrevMonth = useCallback(() => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
    setSelectedDay(null);
  }, [currentMonth]);

  const goToNextMonth = useCallback(() => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
    setSelectedDay(null);
  }, [currentMonth]);

  const goToToday = useCallback(() => {
    const now = new Date();
    setCurrentYear(now.getFullYear());
    setCurrentMonth(now.getMonth());
    setSelectedDay(now.getDate());
  }, []);

  // Calendar grid data
  const calendarDays = useMemo(() => {
    const daysInMonth = getDaysInMonth(currentYear, currentMonth);
    const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
    const prevMonthDays = getDaysInMonth(
      currentMonth === 0 ? currentYear - 1 : currentYear,
      currentMonth === 0 ? 11 : currentMonth - 1
    );

    const days: { day: number; currentMonth: boolean }[] = [];

    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
      days.push({ day: prevMonthDays - i, currentMonth: false });
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ day: i, currentMonth: true });
    }

    // Next month days to fill the grid
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      days.push({ day: i, currentMonth: false });
    }

    return days;
  }, [currentYear, currentMonth]);

  // Get events for a specific day
  const getEventsForDay = useCallback(
    (day: number) => {
      return events.filter((e) =>
        isSameDay(e.date, currentYear, currentMonth, day)
      );
    },
    [events, currentYear, currentMonth]
  );

  // Selected day events
  const selectedDayEvents = useMemo(() => {
    if (selectedDay === null) return [];
    return getEventsForDay(selectedDay);
  }, [selectedDay, getEventsForDay]);

  // Upcoming reminders (sorted by date, next 5)
  const upcomingReminders = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return events
      .filter((e) => {
        const d = new Date(e.date);
        d.setHours(0, 0, 0, 0);
        return d >= now;
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(0, 5);
  }, [events]);

  // Quick stats
  const stats = useMemo(() => {
    const now = new Date();
    const next30 = new Date(now);
    next30.setDate(next30.getDate() + 30);
    return {
      deadlines: events.filter(
        (e) => e.type === "deadline" && new Date(e.date) <= next30 && new Date(e.date) >= now
      ).length,
      expiring: events.filter(
        (e) => e.type === "expiry" && new Date(e.date) <= next30 && new Date(e.date) >= now
      ).length,
      courtDates: events.filter(
        (e) => e.type === "court" && new Date(e.date) <= next30 && new Date(e.date) >= now
      ).length,
      customReminders: events.filter(
        (e) => e.type === "custom" && new Date(e.date) <= next30 && new Date(e.date) >= now
      ).length,
    };
  }, [events]);

  // Add reminder
  const handleAddReminder = async () => {
    if (!formTitle.trim() || !formDate || !formType) {
      toast.error("Please fill in title, date, and type");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formTitle,
          date: formDate,
          time: formTime || null,
          type: formType,
          description: formDesc,
          documentId: formDocId === "none" ? null : formDocId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add reminder");

      setEvents((prev) => [
        ...prev,
        {
          id: data.reminder.id,
          title: formTitle,
          date: formDate,
          time: formTime || null,
          type: formType,
          description: formDesc,
          documentId: formDocId === "none" ? null : formDocId,
          documentTitle: null,
        },
      ]);

      // Reset form
      setFormTitle("");
      setFormDate("");
      setFormTime("");
      setFormType("custom");
      setFormDesc("");
      setFormDocId("none");
      setDialogOpen(false);
      toast.success("Reminder added!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add reminder");
    } finally {
      setSaving(false);
    }
  };

  // Delete event
  const handleDeleteEvent = async (eventId: string) => {
    try {
      await fetch(`/api/calendar?id=${encodeURIComponent(eventId)}`, {
        method: "DELETE",
      });
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      toast.success("Reminder deleted");
    } catch {
      toast.error("Failed to delete reminder");
    }
  };

  // Navigate to a date from upcoming reminders
  const navigateToDate = (dateStr: string) => {
    const d = new Date(dateStr);
    setCurrentYear(d.getFullYear());
    setCurrentMonth(d.getMonth());
    setSelectedDay(d.getDate());
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        <div>
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-5 w-96" />
        </div>
        <div className="grid lg:grid-cols-3 gap-6">
          <Skeleton className="h-96 lg:col-span-2 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight gradient-text">
            Calendar & Reminders
          </h1>
          <p className="text-muted-foreground mt-1">
            Track contract expiry dates, deadlines, court dates, and reminders
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gradient-bg text-white card-hover">
              <Plus className="h-4 w-4 mr-2" />
              Add Reminder
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[480px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-primary" />
                Add Reminder
              </DialogTitle>
              <DialogDescription>
                Create a new reminder for an upcoming date
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label>Title *</Label>
                <Input
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g., Review NDA Agreement"
                  className="glass-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date *</Label>
                  <Input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="glass-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Time (optional)</Label>
                  <Input
                    type="time"
                    value={formTime}
                    onChange={(e) => setFormTime(e.target.value)}
                    className="glass-input"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Type *</Label>
                <Select
                  value={formType}
                  onValueChange={(v) => setFormType(v as EventType)}
                >
                  <SelectTrigger className="glass-input">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="expiry">Contract Expiry</SelectItem>
                    <SelectItem value="deadline">Deadline</SelectItem>
                    <SelectItem value="court">Court Date</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Add details about this reminder..."
                  rows={3}
                  className="glass-input"
                />
              </div>
              {documents.length > 0 && (
                <div className="space-y-2">
                  <Label>Related Document</Label>
                  <Select value={formDocId} onValueChange={setFormDocId}>
                    <SelectTrigger className="glass-input">
                      <SelectValue placeholder="Select a document" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {documents.map((doc) => (
                        <SelectItem key={doc.id} value={doc.id}>
                          {doc.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddReminder}
                disabled={saving}
                className="gradient-bg text-white"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                Save Reminder
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* ── Quick Stats Row ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Upcoming Deadlines",
            value: stats.deadlines,
            icon: Clock,
            color: "text-amber-600 dark:text-amber-400",
            bg: "bg-amber-500/10",
          },
          {
            label: "Expiring Contracts",
            value: stats.expiring,
            icon: AlertTriangle,
            color: "text-red-600 dark:text-red-400",
            bg: "bg-red-500/10",
          },
          {
            label: "Court Dates",
            value: stats.courtDates,
            icon: Gavel,
            color: "text-emerald-600 dark:text-emerald-400",
            bg: "bg-emerald-500/10",
          },
          {
            label: "Custom Reminders",
            value: stats.customReminders,
            icon: CalendarDays,
            color: "text-primary",
            bg: "bg-primary/10",
          },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className="card-hover card-glow animate-scale-in">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.bg}`}
                  >
                    <stat.icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* ── Main Content Grid ────────────────────────────────────── */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Calendar Grid */}
        <Card className="lg:col-span-2 glass-card card-hover">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl">
                <span className="gradient-text">
                  {MONTHS[currentMonth]} {currentYear}
                </span>
              </CardTitle>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={goToPrevMonth}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-3 text-xs"
                  onClick={goToToday}
                >
                  Today
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={goToNextMonth}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {/* Day headers */}
            <div className="grid grid-cols-7 gap-1 mb-1">
              {DAYS_OF_WEEK.map((day) => (
                <div
                  key={day}
                  className="text-center text-xs font-semibold text-muted-foreground py-2"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar grid */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${currentYear}-${currentMonth}`}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-7 gap-1"
              >
                {calendarDays.map((item, idx) => {
                  const dayEvents = item.currentMonth
                    ? getEventsForDay(item.day)
                    : [];
                  const isSelected =
                    item.currentMonth && selectedDay === item.day;
                  const isDayToday =
                    item.currentMonth &&
                    isToday(currentYear, currentMonth, item.day);

                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        if (item.currentMonth) setSelectedDay(item.day);
                      }}
                      className={`
                        relative flex flex-col items-center justify-center
                        min-h-[64px] sm:min-h-[72px] rounded-xl
                        transition-all duration-200 text-sm
                        ${
                          !item.currentMonth
                            ? "text-muted-foreground/30 cursor-default"
                            : isSelected
                            ? "ring-2 ring-primary bg-primary/5"
                            : "cursor-pointer hover:bg-accent/50"
                        }
                        ${isDayToday && !isSelected ? "bg-primary/5" : ""}
                      `}
                    >
                      <span
                        className={`
                          flex h-7 w-7 items-center justify-center rounded-full text-sm font-medium
                          ${
                            isDayToday
                              ? "gradient-bg text-white"
                              : isSelected
                              ? "text-primary font-bold"
                              : ""
                          }
                        `}
                      >
                        {item.day}
                      </span>
                      {dayEvents.length > 0 && (
                        <div className="flex gap-0.5 mt-1 flex-wrap justify-center">
                          {dayEvents.slice(0, 3).map((ev) => (
                            <span
                              key={ev.id}
                              className={`h-1.5 w-1.5 rounded-full ${typeColors[ev.type]}`}
                            />
                          ))}
                          {dayEvents.length > 3 && (
                            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </motion.div>
            </AnimatePresence>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-4 mt-4 pt-4 border-t border-border/40">
              {(
                [
                  { type: "expiry" as EventType, label: "Expiry" },
                  { type: "deadline" as EventType, label: "Deadline" },
                  { type: "court" as EventType, label: "Court" },
                  { type: "custom" as EventType, label: "Custom" },
                ] as const
              ).map((item) => (
                <div key={item.type} className="flex items-center gap-1.5">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${typeColors[item.type]}`}
                  />
                  <span className="text-xs text-muted-foreground">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Right Panel: Events for Selected Day + Upcoming */}
        <div className="space-y-6">
          {/* Events for Selected Day */}
          <Card className="glass-card card-hover">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                {selectedDay !== null
                  ? `${MONTHS[currentMonth]} ${selectedDay}, ${currentYear}`
                  : "Select a Day"}
              </CardTitle>
              <CardDescription>
                {selectedDay !== null
                  ? `${selectedDayEvents.length} event${selectedDayEvents.length !== 1 ? "s" : ""}`
                  : "Click a day on the calendar"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selectedDay === null ? (
                <div className="py-8 text-center">
                  <Calendar className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">
                    Click on a day to see events
                  </p>
                </div>
              ) : selectedDayEvents.length === 0 ? (
                <div className="py-8 text-center">
                  <CalendarDays className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">No events</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">
                    Click &quot;Add Reminder&quot; to create one
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto scrollbar-thin">
                  <AnimatePresence>
                    {selectedDayEvents.map((event, i) => {
                      const Icon = typeIcons[event.type];
                      return (
                        <motion.div
                          key={event.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 10 }}
                          transition={{ delay: i * 0.05 }}
                          className={`p-3 rounded-xl border border-l-4 ${typeBorderColors[event.type]} bg-card card-hover`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2 min-w-0">
                              <Icon
                                className={`h-4 w-4 mt-0.5 shrink-0 ${
                                  event.type === "expiry"
                                    ? "text-red-500"
                                    : event.type === "deadline"
                                    ? "text-amber-500"
                                    : event.type === "court"
                                    ? "text-emerald-500"
                                    : "text-primary"
                                }`}
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-medium truncate">
                                  {event.title}
                                </p>
                                {event.time && (
                                  <p className="text-xs text-muted-foreground mt-0.5">
                                    {event.time}
                                  </p>
                                )}
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                              onClick={() => handleDeleteEvent(event.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                          {event.description && (
                            <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                              {event.description}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <Badge
                              variant="secondary"
                              className={`text-[10px] ${
                                event.type === "expiry"
                                  ? "bg-red-500/10 text-red-600 dark:text-red-400"
                                  : event.type === "deadline"
                                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                  : event.type === "court"
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : ""
                              }`}
                            >
                              {typeLabels[event.type]}
                            </Badge>
                            {event.documentTitle && (
                              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                <FileText className="h-2.5 w-2.5" />
                                {event.documentTitle}
                              </span>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Reminders */}
          <Card className="glass-card card-hover">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                Upcoming Reminders
              </CardTitle>
              <CardDescription>Next 5 upcoming events</CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingReminders.length === 0 ? (
                <div className="py-6 text-center">
                  <CalendarDays className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">
                    No upcoming reminders
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <AnimatePresence>
                    {upcomingReminders.map((event, i) => {
                      const urgency = getUrgency(event.date);
                      const Icon = typeIcons[event.type];
                      return (
                        <motion.button
                          key={event.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.05 }}
                          onClick={() => navigateToDate(event.date)}
                          className={`w-full text-left p-3 rounded-xl border transition-all duration-200 card-hover ${urgencyStyles[urgency]}`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <Icon className="h-3.5 w-3.5 shrink-0" />
                            <span className="text-sm font-medium truncate flex-1">
                              {event.title}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs opacity-80">
                              {new Date(event.date).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                              })}
                            </span>
                            <Badge
                              variant="secondary"
                              className={`text-[10px] ${urgencyStyles[urgency]}`}
                            >
                              {formatCountdown(event.date)}
                            </Badge>
                          </div>
                        </motion.button>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
