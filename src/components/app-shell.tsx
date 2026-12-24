import Link from "next/link";
import {
  Activity,
  BookOpen,
  ClipboardCheck,
  FileText,
  MessageSquare,
  Mic,
  Settings,
  GitBranch,
  Inbox,
  Layers,
  LogOut,
  Sparkles,
  Users,
} from "lucide-react";
import { NavLink } from "@/components/nav-link";
import { FeedbackButton } from "@/components/feedback-button";
import { IdentitySwitcher } from "@/components/identity-switcher";
import { getActiveIdentity, listIdentities } from "@/lib/identity/service";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: <Activity className="size-4" /> },
  { href: "/chat", label: "Copilot", icon: <MessageSquare className="size-4" /> },
  { href: "/profiles", label: "Context profiles", icon: <Layers className="size-4" /> },
  { href: "/sources", label: "Sources", icon: <Inbox className="size-4" /> },
  { href: "/generate", label: "Generate", icon: <Sparkles className="size-4" /> },
  { href: "/runs", label: "Runs", icon: <GitBranch className="size-4" /> },
  { href: "/evaluation", label: "Evaluation", icon: <ClipboardCheck className="size-4" /> },
  { href: "/voice", label: "Voice", icon: <Mic className="size-4" /> },
  { href: "/identities", label: "Identities", icon: <Users className="size-4" /> },
  { href: "/settings", label: "Settings", icon: <Settings className="size-4" /> },
];

export async function AppShell({ children }: { children: React.ReactNode }) {
  let identities: Array<{ id: string; name: string; company: string | null }> = [];
  let activeId = "";
  try {
    const [all, active] = await Promise.all([listIdentities(), getActiveIdentity()]);
    identities = all.map((identity) => ({
      id: identity.id,
      name: identity.name,
      company: identity.company,
    }));
    activeId = active.id;
  } catch {
    // The page can still render; the switcher is optional chrome.
  }
  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-panel px-4 py-5 md:flex">
        <Link href="/" className="mb-8 flex items-center gap-2 px-2">
          <span className="flex size-8 items-center justify-center rounded-md bg-accent-soft text-accent">
            <BookOpen className="size-4" />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold">Ghostwriter</span>
            <span className="block text-[11px] uppercase tracking-wider text-muted">
              Copilot
            </span>
          </span>
        </Link>

        <nav className="flex flex-1 flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} {...item} />
          ))}
        </nav>

        <div className="mt-6 border-t border-line pt-4">
          <a
            href="/api/auth/logout"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted transition-colors hover:bg-panel-2 hover:text-ink"
          >
            <LogOut className="size-4" />
            Sign out
          </a>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-line bg-panel/60 px-6 backdrop-blur">
          <div className="flex items-center gap-2 text-sm text-muted">
            <FileText className="size-4" />
            <span>Source → atoms → brief → draft → gates</span>
          </div>
          <div className="flex items-center gap-2">
            <IdentitySwitcher identities={identities} activeId={activeId} />
            <FeedbackButton />
            <span className="rounded-full border border-line px-3 py-1 text-[11px] uppercase tracking-wider text-muted">
              v0.1
            </span>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-6 py-8">{children}</main>
      </div>
    </div>
  );
}
