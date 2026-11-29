import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, ChevronDown, ClipboardCopy, LockKeyhole, Mail } from "lucide-react";
import { BrandMark } from "@/components/app/BrandMark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ACCESS_CREDENTIALS, authenticate } from "@/lib/auth";

export const Route = createFileRoute("/sign-in")({
  head: () => ({
    meta: [
      { title: "Sign in — HealthNexus AI" },
      { name: "description", content: "Sign in to HealthNexus AI." },
    ],
  }),
  component: SignInPage,
});

function SignInPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!authenticate(email, password)) {
      setError("Invalid email or password.");
      return;
    }
    void navigate({ to: "/", replace: true });
  }

  function fillCredentials() {
    setEmail(ACCESS_CREDENTIALS.email);
    setPassword(ACCESS_CREDENTIALS.password);
    setError("");
  }

  async function copyCredentials() {
    try {
      await navigator.clipboard.writeText(`Email: ${ACCESS_CREDENTIALS.email}\nPassword: ${ACCESS_CREDENTIALS.password}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setError("Clipboard access is unavailable. Select and copy the credentials above.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 sm:p-8">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border bg-card shadow-xl lg:min-h-[600px] lg:grid-cols-[0.92fr_1.08fr]">
        <section className="relative isolate flex min-h-48 items-center justify-center overflow-hidden bg-primary p-7 text-primary-foreground sm:p-10 lg:min-h-full">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 -z-10 h-72 w-72 rounded-full border border-primary-foreground/15" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-36 -left-24 -z-10 h-80 w-80 rounded-full border border-primary-foreground/15" />
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary-foreground p-2">
              <BrandMark className="h-10 w-10" />
            </div>
            <span className="text-xl font-semibold tracking-tight">HealthNexus AI</span>
          </div>
        </section>

        <section className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
          <div className="w-full max-w-md">
            <div className="mb-7">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">Sign in</h1>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-1.5">
                <label htmlFor="email" className="text-sm font-medium text-foreground">Email</label>
                <div className="relative">
                  <Mail aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="username"
                    placeholder="you@organisation.org"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="h-11 pl-9"
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="password" className="text-sm font-medium text-foreground">Password</label>
                <div className="relative">
                  <LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-11 pl-9"
                    required
                  />
                </div>
              </div>

              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

              <Button type="submit" className="h-11 w-full">
                Sign in <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <details className="group mt-4 rounded-lg border bg-muted/40">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
                <span>Account credentials</span>
                <ChevronDown aria-hidden="true" className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <div className="border-t px-4 pb-4 pt-3">
                <dl className="grid grid-cols-[72px_1fr] gap-x-3 gap-y-2 text-xs">
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="select-all font-medium text-foreground">{ACCESS_CREDENTIALS.email}</dd>
                  <dt className="text-muted-foreground">Password</dt>
                  <dd className="select-all font-medium text-foreground">{ACCESS_CREDENTIALS.password}</dd>
                </dl>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={fillCredentials}>
                    <Check className="h-3.5 w-3.5" /> Fill form
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => void copyCredentials()}>
                    {copied ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy creds"}
                  </Button>
                </div>
                {copied && <p role="status" className="mt-2 text-xs text-success">Email and password copied.</p>}
              </div>
            </details>

            <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                { label: "Google / Gmail", mark: "G" },
                { label: "Microsoft", mark: "M" },
                { label: "Apple", mark: "A" },
              ].map((provider) => (
                <Button key={provider.label} type="button" variant="outline" disabled className="h-auto min-h-12 flex-col gap-1 px-2 py-2">
                  <span className="flex items-center gap-1.5 text-xs font-medium">
                    <span aria-hidden="true" className="grid h-4 w-4 place-items-center rounded-sm border text-[10px] font-bold">{provider.mark}</span>
                    {provider.label}
                  </span>
                  <Badge variant="secondary" className="px-1.5 py-0 text-[9px] font-medium">Coming soon</Badge>
                </Button>
              ))}
            </div>

          </div>
        </section>
      </div>
    </main>
  );
}
