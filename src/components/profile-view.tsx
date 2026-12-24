"use client";

import { useState } from "react";
import { Braces, Eye } from "lucide-react";
import { ProfileEditor } from "@/components/profile-editor";
import type { CompletenessReport } from "@/lib/profiles/completeness";
import { PROFILE_SECTIONS, type ProfileType } from "@/lib/schemas/profiles";
import { SECTION_FIELDS } from "@/lib/interview/fields";
import { cn } from "@/lib/utils";

function humanize(key: string): string {
  return key
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function isEmpty(value: unknown): boolean {
  if (value == null) return true;
  if (typeof value === "string") return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.keys(value).length === 0;
  return false;
}

function ReadableValue({
  value,
  depth = 0,
  fieldOrder,
}: {
  value: unknown;
  depth?: number;
  fieldOrder?: string[];
}) {
  if (isEmpty(value)) {
    return <span className="text-sm text-muted">—</span>;
  }

  if (typeof value === "string") {
    return (
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
        {value}
      </p>
    );
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return <span className="font-mono text-xs text-ink">{String(value)}</span>;
  }

  if (Array.isArray(value)) {
    return (
      <ul className="space-y-1.5">
        {value.map((item, index) => (
          <li key={index} className="flex gap-2 text-sm leading-relaxed">
            <span className="mt-2 size-1 shrink-0 rounded-full bg-accent/60" />
            <div className="min-w-0 flex-1">
              <ReadableValue value={item} depth={depth + 1} />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    const ordered =
      depth === 0 && fieldOrder
        ? [
            ...fieldOrder
              .map((key) => entries.find(([entryKey]) => entryKey === key))
              .filter((entry): entry is [string, unknown] => Boolean(entry)),
            ...entries.filter(([key]) => !fieldOrder.includes(key)),
          ]
        : entries;

    return (
      <div className={cn("space-y-3", depth > 0 && "border-l border-line pl-3")}>
        {ordered.map(([key, item]) => (
          <div key={key}>
            <p className="mb-1 text-[11px] uppercase tracking-wider text-muted">
              {humanize(key)}
            </p>
            <ReadableValue value={item} depth={depth + 1} />
          </div>
        ))}
      </div>
    );
  }

  return null;
}

const STRUCTURAL_KEYS = new Set([
  "profile_type",
  "schema_version",
  "metadata",
  "evidence",
  "validation",
]);

export function ProfileView({
  type,
  initialJson,
  status,
  completeness,
}: {
  type: string;
  initialJson: Record<string, unknown>;
  status: string;
  completeness: CompletenessReport;
}) {
  const [mode, setMode] = useState<"readable" | "json">("readable");

  const typeKey = type as ProfileType;
  const canonicalOrder = PROFILE_SECTIONS[typeKey] ?? [];
  const sections = [
    ...canonicalOrder
      .map((key) => [key, initialJson[key]] as const)
      .filter(([, value]) => !isEmpty(value)),
    ...Object.entries(initialJson).filter(
      ([key, value]) =>
        !canonicalOrder.includes(key) &&
        !STRUCTURAL_KEYS.has(key) &&
        !isEmpty(value),
    ),
  ];
  const structural = Object.entries(initialJson).filter(
    ([key, value]) => STRUCTURAL_KEYS.has(key) && !isEmpty(value),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex rounded-md border border-line p-0.5">
          <button
            type="button"
            onClick={() => setMode("readable")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs transition-colors",
              mode === "readable"
                ? "bg-panel-2 text-ink"
                : "text-muted hover:text-ink",
            )}
          >
            <Eye className="size-3.5" />
            Readable
          </button>
          <button
            type="button"
            onClick={() => setMode("json")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs transition-colors",
              mode === "json"
                ? "bg-panel-2 text-ink"
                : "text-muted hover:text-ink",
            )}
          >
            <Braces className="size-3.5" />
            JSON
          </button>
        </div>
        <p className="text-[11px] text-muted">
          {mode === "readable"
            ? "Read-only view. Switch to JSON to edit."
            : "Editing creates a new version."}
        </p>
      </div>

      {mode === "json" ? (
        <ProfileEditor
          type={type}
          initialJson={initialJson}
          status={status}
          completeness={completeness}
        />
      ) : (
        <div className="space-y-4">
          {sections.length === 0 ? (
            <p className="rounded-md border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
              This profile is empty. Switch to JSON to add the first section.
            </p>
          ) : null}

          {sections.map(([key, value]) => (
            <section
              key={key}
              className="rounded-lg border border-line bg-panel-2/40 p-4"
            >
              <h3 className="mb-3 text-sm font-semibold">{humanize(key)}</h3>
              <ReadableValue
                value={value}
                fieldOrder={SECTION_FIELDS[typeKey]?.[key]}
              />
            </section>
          ))}

          {structural.length > 0 ? (
            <details className="rounded-lg border border-line bg-panel-2/40 p-4">
              <summary className="cursor-pointer text-sm font-semibold">
                Metadata, evidence and validation
              </summary>
              <div className="mt-3 space-y-3">
                {structural.map(([key, value]) => (
                  <div key={key}>
                    <p className="mb-1 text-[11px] uppercase tracking-wider text-muted">
                      {humanize(key)}
                    </p>
                    <ReadableValue value={value} />
                  </div>
                ))}
              </div>
            </details>
          ) : null}
        </div>
      )}
    </div>
  );
}
