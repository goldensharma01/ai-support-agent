import Link from "next/link";

type AdminLoginPageProps = {
  searchParams?: Promise<{
    error?: string;
  }>;
};

export default async function AdminLoginPage({ searchParams }: AdminLoginPageProps) {
  const params = await searchParams;
  const hasError = params?.error === "1";

  return (
    <main className="min-h-screen bg-[#f8fafc] bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(99,102,241,0.18),transparent)] px-4 py-8 text-zinc-900 sm:px-6">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center justify-center">
        <div className="grid w-full overflow-hidden rounded-[2rem] border border-zinc-200 bg-white shadow-2xl shadow-zinc-900/[0.08] lg:grid-cols-[1.05fr_0.95fr]">
          <section className="relative hidden min-h-[560px] overflow-hidden bg-zinc-950 p-10 text-white lg:block">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(99,102,241,0.45),transparent_34%),radial-gradient(circle_at_80%_10%,rgba(217,70,239,0.32),transparent_32%),linear-gradient(135deg,#18181b,#312e81_55%,#111827)]" />
            <div className="relative flex h-full flex-col justify-between">
              <Link href="/" className="inline-flex items-center gap-3 text-lg font-bold">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-indigo-700 shadow-lg">
                  AI
                </span>
                SupportAI
              </Link>

              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-100/75">
                  Admin workspace
                </p>
                <h1 className="mt-5 max-w-md text-5xl font-bold tracking-tight">
                  Secure control for support teams.
                </h1>
                <p className="mt-5 max-w-md text-sm leading-7 text-indigo-100/80">
                  Review conversations, manage tickets, monitor analytics, and keep support
                  operations private behind admin access.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 text-sm">
                {["Tickets", "Analytics", "Knowledge"].map((item) => (
                  <div key={item} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                    <p className="font-semibold text-white">{item}</p>
                    <p className="mt-1 text-xs text-indigo-100/70">Protected</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="flex min-h-[560px] items-center justify-center px-6 py-10 sm:px-10">
            <div className="w-full max-w-md">
              <Link href="/" className="mb-10 inline-flex items-center gap-2 text-sm font-semibold text-zinc-600 transition hover:text-zinc-950">
                <span aria-hidden>←</span>
                Back to website
              </Link>

              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-600">
                Admin login
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-zinc-950">
                Sign in to dashboard
              </h2>
              <p className="mt-3 text-sm leading-6 text-zinc-600">
                Enter your admin user ID and password to access the support workspace.
              </p>

              <form action="/api/admin/login" method="post" className="mt-8 space-y-4">
                <div>
                  <label htmlFor="username" className="text-sm font-semibold text-zinc-800">
                    Admin user ID
                  </label>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    required
                    className="mt-2 w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                    placeholder="admin"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="text-sm font-semibold text-zinc-800">
                    Password
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    className="mt-2 w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                    placeholder="Enter password"
                  />
                </div>

                {hasError ? (
                  <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                    Invalid admin user ID or password.
                  </p>
                ) : null}

                <button
                  type="submit"
                  className="w-full rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:-translate-y-0.5 hover:shadow-indigo-500/35"
                >
                  Login to admin
                </button>
              </form>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
