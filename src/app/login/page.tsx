import { BookOpen } from "lucide-react";
import { LoginForm } from "@/components/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next =
    params.next && params.next.startsWith("/") ? params.next : "/";

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-md bg-accent-soft text-accent">
            <BookOpen className="size-5" />
          </span>
          <div>
            <p className="text-sm font-semibold">Ghostwriter Copilot</p>
            <p className="text-xs text-muted">
              Context-driven post generation
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-line bg-panel p-6">
          <h1 className="text-lg font-semibold">Sign in</h1>
          <p className="mt-1 mb-6 text-sm text-muted">
            Single-operator instance. Credentials are configured on the server.
          </p>
          <LoginForm next={next} />
        </div>

        <p className="mt-6 text-center text-xs text-muted">
          Password hash generated with{" "}
          <code className="font-mono">npm run hash-password</code>
        </p>
      </div>
    </main>
  );
}
