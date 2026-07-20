"use client";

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
  Settings,
  User,
  TrendingUp,
  Scale,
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
  { id: "cases", label: "Case Law Search", icon: Search, group: "Legal Tools" },
  { id: "notices", label: "Legal Notices", icon: FileSignature, group: "Legal Tools" },
  { id: "insights", label: "AI Insights", icon: TrendingUp, group: "Legal Tools" },
  { id: "history", label: "History", icon: History, group: "Account" },
  { id: "settings", label: "Settings", icon: Settings, group: "Account" },
  { id: "profile", label: "Profile", icon: User, group: "Account" },
];

export function CommandPalette() {
  const { commandOpen, setCommandOpen, setDashboardView } = useAppStore();

  const groups = commands.reduce((acc, cmd) => {
    if (!acc[cmd.group]) acc[cmd.group] = [];
    acc[cmd.group].push(cmd);
    return acc;
  }, {} as Record<string, typeof commands>);

  return (
    <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
      <CommandInput placeholder="Search documents, cases, navigate..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        {Object.entries(groups).map(([group, items]) => (
          <CommandGroup key={group} heading={group}>
            {items.map((cmd) => (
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
        ))}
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
      </CommandList>
    </CommandDialog>
  );
}
