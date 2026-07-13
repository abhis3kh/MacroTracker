"use client";

interface AuthFormProps {
  mode: "login" | "signup";
}

export function AuthForm({ mode }: AuthFormProps) {
  const isSignup = mode === "signup";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email"));
    const password = String(data.get("password"));
    const errorEl = form.querySelector("[data-error]") as HTMLElement;

    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const json = await res.json();
    if (!res.ok) {
      errorEl.textContent = json.error ?? "Something went wrong";
      errorEl.hidden = false;
      return;
    }

    window.location.href = json.user.onboardingComplete ? "/today" : "/onboarding";
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-4 animate-fade-in">
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm text-muted">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:border-accent"
          placeholder="you@example.com"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm text-muted">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={isSignup ? "new-password" : "current-password"}
          className="w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:border-accent"
          placeholder={isSignup ? "Min 8 characters" : "Your password"}
        />
      </div>
      <p data-error hidden className="text-sm text-danger" />
      <button
        type="submit"
        className="rounded-xl bg-accent py-3 font-semibold text-on-accent transition hover:bg-accent-dim"
      >
        {isSignup ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}
