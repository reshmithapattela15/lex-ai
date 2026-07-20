"use client";

import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Upload,
  MessageSquare,
  FileText,
  ShieldAlert,
  GitCompare,
  Search,
  FileSignature,
  History,
  Bookmark,
  Settings,
  User,
  TrendingUp,
  Scale,
  Gavel,
  Loader2,
  BookOpen,
  Languages,
  CreditCard,
  FileStack,
  HelpCircle,
  GitBranch,
  ShieldCheck,
  FileSearch,
  Rocket,
  BarChart3,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { useAppStore, type DashboardView } from "@/lib/store";

const commands: {
  id: DashboardView;
  label: string;
  icon: typeof Scale;
  group: string;
}[] = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard, group: "Navigation" },
  { id: "upload", label: "Upload Documents", icon: Upload, group: "Navigation" },
  { id: "chat", label: "AI Chat", icon: MessageSquare, group: "Navigation" },
  { id: "review", label: "Contract Review", icon: FileText, group: "Navigation" },
  { id: "risk", label: "Risk Detection", icon: ShieldAlert, group: "Navigation" },
  { id: "compare", label: "Compare Contracts", icon: GitCompare, group: "Navigation" },
  { id: "versions", label: "Doc Versions", icon: GitBranch, group: "Navigation" },
  { id: "cases", label: "Case Law Search", icon: Search, group: "Legal Tools" },
  { id: "dictionary", label: "Legal Dictionary", icon: BookOpen, group: "Legal Tools" },
  { id: "notices", label: "Legal Notices", icon: FileSignature, group: "Legal Tools" },
  { id: "translate", label: "Translation", icon: Languages, group: "Legal Tools" },
  { id: "templates", label: "Templates", icon: FileStack, group: "Legal Tools" },
  { id: "summarizer", label: "AI Summarizer", icon: FileSearch, group: "Legal Tools" },
  { id: "compliance", label: "Compliance Check", icon: ShieldCheck, group: "Legal Tools" },
  { id: "insights", label: "AI Insights", icon: TrendingUp, group: "Insights" },
  { id: "analytics", label: "Analytics Dashboard", icon: BarChart3, group: "Insights" },
  { id: "history", label: "History", icon: History, group: "Account" },
  { id: "bookmarks", label: "Bookmarks", icon: Bookmark, group: "Legal Tools" },
  { id: "onboarding", label: "Getting Started Wizard", icon: Rocket, group: "Account" },
  { id: "settings", label: "Settings", icon: Settings, group: "Account" },
  { id: "billing", label: "Billing", icon: CreditCard, group: "Account" },
  { id: "help", label: "Help Center", icon: HelpCircle, group: "Account" },
  { id: "profile", label: "Profile", icon: User, group: "Account" },
];

interface SearchResults {
  documents: any[];
  cases: any[];
  chats: any[];
  notices: any[];
}

export function CommandPalette() {
  const { commandOpen, setCommandOpen, setDashboardView, setSelectedDocumentId } = useAppStore();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!query.trim() || query.trim().length < 2) {
      setResults(null);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setResults(data.results);
      } catch {
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const groups = commands.reduce((acc, cmd) => {
    if (!acc[cmd.group]) acc[cmd.group] = [];
    acc[cmd.group].push(cmd);
    return acc;
  }, {} as Record<string, typeof commands>);

  const hasResults =
    results &&
    (results.documents.length > 0 ||
      results.cases.length > 0 ||
      results.chats.length > 0 ||
      results.notices.length > 0);

  return (
    <CommandDialog open={commandOpen} onOpenChange={setCommandOpen} shouldFilter={false}>
      <CommandInput
        placeholder="Search documents, cases, chats, notices... or navigate"
        value={query}
        onValueChange={setQuery}
      />
      <div className="flex items-center justify-between px-3 py-1 text-xs text-muted-foreground border-b border-border/40">
        <span>
          {searching ? "Searching..." : hasResults ? "Search results" : "Type to search across all your data"}
        </span>
        {query && <span className="font-mono">"{query}"</span>}
      </div>
      <CommandList>
        {query.trim() && !hasResults && !searching && !commands.some((c) => c.label.toLowerCase().includes(query.toLowerCase())) && (
          <CommandEmpty>No results found for "{query}"</CommandEmpty>
        )}
        {searching && (
          <div className="flex items-center justify-center py-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            Searching across your documents, cases, chats...
          </div>
        )}

        {/* Search Results */}
        {hasResults && (
          <>
            {results!.documents.length > 0 && (
              <CommandGroup heading="Documents">
                {results!.documents.map((doc) => (
                  <CommandItem
                    key={doc.id}
                    onSelect={() => {
                      setSelectedDocumentId(doc.id);
                      setDashboardView("review");
                      setCommandOpen(false);
                    }}
                    className="cursor-pointer"
                  >
                    <FileText className="h-4 w-4 mr-2 text-amber-500" />
                    <span className="flex-1">{doc.title}</span>
                    {doc.docType && (
                      <Badge variant="secondary" className="text-xs">
                        {doc.docType}
                      </Badge>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {results!.cases.length > 0 && (
              <CommandGroup heading="Case Law">
                {results!.cases.map((caseLaw) => (
                  <CommandItem
                    key={caseLaw.id}
                    onSelect={() => {
                      setDashboardView("cases");
                      setCommandOpen(false);
                    }}
                    className="cursor-pointer"
                  >
                    <Gavel className="h-4 w-4 mr-2 text-stone-500" />
                    <span className="flex-1 truncate">{caseLaw.title}</span>
                    <span className="text-xs text-muted-foreground">{caseLaw.court}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {results!.chats.length > 0 && (
              <CommandGroup heading="Chats">
                {results!.chats.map((chat) => (
                  <CommandItem
                    key={chat.id}
                    onSelect={() => {
                      setDashboardView("chat");
                      setCommandOpen(false);
                    }}
                    className="cursor-pointer"
                  >
                    <MessageSquare className="h-4 w-4 mr-2 text-teal-500" />
                    <span className="flex-1 truncate">{chat.title}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {results!.notices.length > 0 && (
              <CommandGroup heading="Legal Notices">
                {results!.notices.map((notice) => (
                  <CommandItem
                    key={notice.id}
                    onSelect={() => {
                      setDashboardView("notices");
                      setCommandOpen(false);
                    }}
                    className="cursor-pointer"
                  >
                    <FileSignature className="h-4 w-4 mr-2 text-orange-500" />
                    <span className="flex-1 truncate">{notice.subject || notice.recipientName}</span>
                    <Badge variant="secondary" className="text-xs">
                      {notice.type.replace(/_/g, " ")}
                    </Badge>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            <CommandSeparator />
          </>
        )}

        {/* Navigation Commands - filtered by query */}
        {Object.entries(groups).map(([group, items]) => {
          const filteredItems = query.trim()
            ? items.filter((cmd) =>
                cmd.label.toLowerCase().includes(query.toLowerCase())
              )
            : items;
          if (filteredItems.length === 0) return null;
          return (
            <CommandGroup key={group} heading={group}>
              {filteredItems.map((cmd) => (
                <CommandItem
                  key={cmd.id}
                  onSelect={() => {
                    setDashboardView(cmd.id);
                    setCommandOpen(false);
                  }}
                  className="cursor-pointer"
                >
                  <cmd.icon className="h-4 w-4 mr-2 text-muted-foreground" />
                  {cmd.label}
                </CommandItem>
              ))}
            </CommandGroup>
          );
        })}
        {!query.trim() && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Quick Actions">
              <CommandItem
                onSelect={() => {
                  setDashboardView("upload");
                  setCommandOpen(false);
                }}
                className="cursor-pointer"
              >
                <Upload className="h-4 w-4 mr-2 text-muted-foreground" />
                Upload a new document
              </CommandItem>
              <CommandItem
                onSelect={() => {
                  setDashboardView("cases");
                  setCommandOpen(false);
                }}
                className="cursor-pointer"
              >
                <Search className="h-4 w-4 mr-2 text-muted-foreground" />
                Search case law
              </CommandItem>
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
