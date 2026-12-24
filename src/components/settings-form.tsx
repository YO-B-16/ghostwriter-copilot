"use client";

import { useState } from "react";
import { Check, Loader2, PlugZap, Save } from "lucide-react";
import type { PublicSettings } from "@/lib/settings/service";
import { cn } from "@/lib/utils";

const PRESETS = [
  {
    id: "deepseek",
    label: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    strong: "deepseek-v4-pro",
    cheap: "deepseek-flash",
    thinking: true,
  },
  {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    strong: "gpt-4.1",
    cheap: "gpt-4.1-mini",
    thinking: false,
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    strong: "openai/gpt-4.1",
    cheap: "openai/gpt-4.1-mini",
    thinking: false,
  },
  {
    id: "ollama",
    label: "Local (Ollama)",
    baseUrl: "http://localhost:11434/v1",
    strong: "llama3.1",
    cheap: "llama3.1",
    thinking: false,
  },
] as const;

export function SettingsForm({ initial }: { initial: PublicSettings }) {
  const [settings, setSettings] = useState(initial);
  const [apiKey, setApiKey] = useState("");
  const [clearKey, setClearKey] = useState(false);
  const [pending, setPending] = useState<"save" | "test" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<string | null>(null);

  function applyPreset(preset: (typeof PRESETS)[number]) {
    setSettings((current) => ({
      ...current,
      baseUrl: preset.baseUrl,
      modelStrong: preset.strong,
      modelCheap: preset.cheap,
      supportsThinking: preset.thinking,
    }));
    setMessage(`Preset applied: ${preset.label}. Save to keep it.`);
  }

  async function save() {
    setPending("save");
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          baseUrl: settings.baseUrl,
          apiKey: apiKey.trim() || undefined,
          clearKey,
          modelStrong: settings.modelStrong,
          modelCheap: settings.modelCheap,
          supportsThinking: settings.supportsThinking,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(payload?.error ?? "Could not save settings.");
        return;
      }
      setSettings(payload);
      setApiKey("");
      setClearKey(false);
      setMessage("Settings saved. New generations use them immediately.");
    } catch {
      setError("Network error while saving.");
    } finally {
      setPending(null);
    }
  }

  async function test() {
    setPending("test");
    setError(null);
    setTestResult(null);
    try {
      const response = await fetch("/api/settings/test", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          baseUrl: settings.baseUrl,
          apiKey: apiKey.trim() || undefined,
          modelStrong: settings.modelStrong,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(payload?.detail ?? payload?.error ?? "Connection test failed.");
        return;
      }
      setTestResult(
        `Connected to ${payload.model} in ${payload.latencyMs} ms. Reply: "${payload.text}".`,
      );
    } catch {
      setError("Network error while testing.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset)}
            className="rounded-md border border-line px-3 py-2 text-sm text-muted transition-colors hover:border-accent/40 hover:text-ink"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block md:col-span-2">
          <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted">
            Base URL (OpenAI-compatible)
          </span>
          <input
            value={settings.baseUrl}
            onChange={(event) =>
              setSettings({ ...settings, baseUrl: event.target.value })
            }
            className="h-11 w-full rounded-md border border-line bg-panel-2 px-3 font-mono text-sm outline-none focus:border-accent/60"
          />
        </label>

        <label className="block md:col-span-2">
          <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted">
            API key
          </span>
          <input
            type="password"
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            placeholder={
              settings.hasKey
                ? `Stored (${settings.keySource}) — leave blank to keep`
                : "sk-…"
            }
            className="h-11 w-full rounded-md border border-line bg-panel-2 px-3 font-mono text-sm outline-none focus:border-accent/60"
          />
          {settings.keySource === "database" ? (
            <label className="mt-2 flex items-center gap-2 text-[11px] text-muted">
              <input
                type="checkbox"
                checked={clearKey}
                onChange={(event) => setClearKey(event.target.checked)}
                className="accent-[var(--color-accent)]"
              />
              Remove the stored key and fall back to the environment
            </label>
          ) : null}
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted">
            Strong model (brief, draft, judge)
          </span>
          <input
            value={settings.modelStrong}
            onChange={(event) =>
              setSettings({ ...settings, modelStrong: event.target.value })
            }
            className="h-11 w-full rounded-md border border-line bg-panel-2 px-3 font-mono text-sm outline-none focus:border-accent/60"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted">
            Cheap model (extraction)
          </span>
          <input
            value={settings.modelCheap}
            onChange={(event) =>
              setSettings({ ...settings, modelCheap: event.target.value })
            }
            className="h-11 w-full rounded-md border border-line bg-panel-2 px-3 font-mono text-sm outline-none focus:border-accent/60"
          />
        </label>

        <label className="flex items-center gap-2 md:col-span-2">
          <input
            type="checkbox"
            checked={settings.supportsThinking}
            onChange={(event) =>
              setSettings({
                ...settings,
                supportsThinking: event.target.checked,
              })
            }
            className="accent-[var(--color-accent)]"
          />
          <span className="text-sm">
            Provider supports a <code className="font-mono text-xs">thinking</code>{" "}
            field (DeepSeek V4)
          </span>
        </label>
      </div>

      {error ? (
        <p className="rounded-md border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="flex items-center gap-2 rounded-md border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-ok">
          <Check className="size-4" />
          {message}
        </p>
      ) : null}
      {testResult ? (
        <p className="rounded-md border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-ok">
          {testResult}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void save()}
          disabled={pending !== null}
          className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-[#0b0d11] hover:opacity-90 disabled:opacity-60"
        >
          {pending === "save" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Save settings
        </button>
        <button
          type="button"
          onClick={() => void test()}
          disabled={pending !== null}
          className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-2 text-sm text-ink hover:bg-panel-2 disabled:opacity-60"
        >
          {pending === "test" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <PlugZap className="size-4" />
          )}
          Test connection
        </button>
        <span
          className={cn(
            "ml-auto self-center text-[11px]",
            settings.hasKey ? "text-ok" : "text-warn",
          )}
        >
          {settings.hasKey
            ? `Key source: ${settings.keySource}`
            : "No API key configured"}
        </span>
      </div>

      <div className="rounded-md border border-line bg-panel-2/50 p-4 text-xs leading-relaxed text-muted">
        <p>
          Keys are encrypted with AES-256-GCM using a key derived from{" "}
          <code className="font-mono">AUTH_SECRET</code>. Rotating that secret
          invalidates stored keys; re-enter them here afterwards.
        </p>
        <p className="mt-2">
          Local models must expose an OpenAI-compatible endpoint reachable{" "}
          <em>from the server</em>. Inside Docker, use{" "}
          <code className="font-mono">http://host.docker.internal:11434/v1</code>{" "}
          instead of <code className="font-mono">localhost</code>.
        </p>
        <p className="mt-2">
          Cost estimates use the built-in price table for known models. Unknown
          models show $0 rather than asking you to invent a price.
        </p>
      </div>
    </div>
  );
}
