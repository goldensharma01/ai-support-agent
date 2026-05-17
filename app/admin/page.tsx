import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AdminLiveSummary } from "@/components/admin-live-summary";
import { AdminAnalyticsDashboard } from "@/components/admin-analytics-dashboard";
import { AdminShell } from "@/components/admin-shell";
import { AutomationPanel } from "@/components/automation-panel";
import { ConnectionStatus } from "@/components/connection-status";
import { IngestForm } from "@/components/ingest-form";
import { KnowledgeSources } from "@/components/knowledge-sources";
import { OpsDashboard } from "@/components/ops-dashboard";
import { RagChat } from "@/components/rag-chat";
import { TicketsPanel } from "@/components/tickets-panel";

async function requireAdminAccess() {
  const adminToken =
    process.env.ADMIN_ACCESS_TOKEN ||
    process.env.ADMIN_PASSWORD ||
    process.env.INGEST_API_SECRET ||
    (process.env.NODE_ENV === "production" ? "" : "admin123");
  const requestHeaders = await headers();
  const requestCookies = await cookies();
  const suppliedToken =
    requestHeaders.get("x-admin-token") ?? requestCookies.get("admin_access_token")?.value ?? "";

  if (!adminToken || suppliedToken !== adminToken) {
    redirect("/admin/login");
  }
}

export default async function AdminPage() {
  await requireAdminAccess();

  return (
    <AdminShell>
      <section className="scroll-mt-28 space-y-8">
        <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm shadow-zinc-900/5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-600">
                Admin dashboard
              </p>
              <h1 className="mt-3 text-3xl font-bold text-zinc-900 sm:text-4xl">
                All Support Agent — TechStore India
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-600">
                Manage tickets, conversations, ingestion, and analytics from a single workspace.
              </p>
            </div>
            <AdminLiveSummary />
          </div>
        </div>

        <section id="admin-dashboard" className="space-y-8">
          <OpsDashboard />
        </section>
      </section>

      <section id="admin-analytics" className="scroll-mt-28 space-y-8">
        <AdminAnalyticsDashboard />
      </section>

      <section id="admin-tickets" className="scroll-mt-28 space-y-8">
        <TicketsPanel />
      </section>

      <section id="admin-conversations" className="scroll-mt-28 space-y-8">
        <RagChat />
      </section>

      <section id="admin-knowledge" className="scroll-mt-28 space-y-8">
        <IngestForm />
        <KnowledgeSources />
      </section>

      <section id="admin-settings" className="scroll-mt-28 space-y-8">
        <ConnectionStatus />
        <AutomationPanel />
      </section>
    </AdminShell>
  );
}
