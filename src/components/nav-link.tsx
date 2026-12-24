"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type NavLinkProps = {
  href: string;
  label: string;
  icon: React.ReactNode;
};

export function NavLink({ href, label, icon }: NavLinkProps) {
  const pathname = usePathname();
  const active =
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <Link
      href={href}
      className={cn(
        "group flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
        active
          ? "bg-panel-2 text-ink"
          : "text-muted hover:bg-panel-2 hover:text-ink",
      )}
      aria-current={active ? "page" : undefined}
    >
      <span
        className={cn(
          "flex size-5 items-center justify-center",
          active ? "text-accent" : "text-muted group-hover:text-ink",
        )}
      >
        {icon}
      </span>
      <span className="truncate">{label}</span>
    </Link>
  );
}
