import { createAdminClient } from "@/lib/supabase/admin";
import { uiPageBg } from "@/lib/ui";

type TicketStatus = "open" | "pending" | "resolved" | "closed";

type TicketRow = {
  id: string;
  subject: string;
  status: TicketStatus;
  requester_email: string | null;
  created_at: string;
  updated_at: string;
  metadata: Record<string, unknown> | null;
};

type TicketMessageRow = {
  role: string;
  content: string;
  created_at: string;
};

const steps = [
  { key: "open", label: "Open" },
  { key: "pending", label: "In Progress" },
  { key: "resolved", label: "Resolved" },
] as const;

function cleanSearchParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0]?.trim() ?? "" : value?.trim() ?? "";
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function statusStep(status: TicketStatus) {
  if (status === "resolved" || status === "closed") return 2;
  if (status === "pending") return 1;
  return 0;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

async function findTicket(email: string, ticketId: string) {
  if (!email || !ticketId || !isUuid(ticketId)) {
    return { ticket: null, notes: [], error: null };
  }

  const supabase = createAdminClient();
  const { data: ticket, error } = await supabase
    .from("tickets")
    .select("id, subject, status, requester_email, created_at, updated_at, metadata")
    .eq("id", ticketId)
    .ilike("requester_email", email)
    .maybeSingle();

  if (error) {
    return { ticket: null, notes: [], error: error.message };
  }

  if (!ticket) {
    return { ticket: null, notes: [], error: null };
  }

  const { data: messages } = await supabase
    .from("ticket_messages")
    .select("role, content, created_at")
    .eq("ticket_id", ticket.id)
    .in("role", ["agent", "system"])
    .order("created_at", { ascending: false })
    .limit(5);

  return {
    ticket: ticket as TicketRow,
    notes: (messages ?? []) as TicketMessageRow[],
    error: null,
  };
}

export default async function TicketStatusPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const email = cleanSearchParam(params.email);
  const ticketId = cleanSearchParam(params.ticketId);
  const hasSearch = Boolean(email || ticketId);
  const { ticket, notes, error } = await findTicket(email, ticketId);
  const activeStep = ticket ? statusStep(ticket.status) : 0;

  return (
    <main className={`${uiPageBg} flex flex-1 flex-col items-center px-4 py-6 sm:px-6 sm:py-8 lg:py-10`}>
      <div className="w-full max-w-4xl">
        <section className="overflow-hidden rounded-[1.5rem] border border-indigo-200 bg-white shadow-[0_28px_80px_-42px_rgba(49,46,129,0.50)] ring-1 ring-white sm:rounded-[2rem]">
          <div className="border-b border-indigo-100 bg-gradient-to-br from-white via-slate-50 to-indigo-50 p-5 sm:p-7 lg:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-indigo-600">
              Ticket status
            </p>
            <h1 className="mt-3 max-w-2xl text-2xl font-black tracking-tight text-zinc-950 sm:text-3xl lg:text-4xl">
              Track your support request
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-600">
              Enter the email used for your ticket and the ticket ID shared by SupportAI.
            </p>
          </div>

          <div className="p-5 sm:p-7 lg:p-8">
            <form className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-center">
              <input
                name="email"
                type="email"
                defaultValue={email}
                placeholder="Email address"
                className="h-12 w-full rounded-2xl border border-indigo-100 bg-white px-4 text-sm font-medium text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                required
              />
              <input
                name="ticketId"
                type="text"
                defaultValue={ticketId}
                placeholder="Ticket ID"
                className="h-12 w-full rounded-2xl border border-indigo-100 bg-white px-4 text-sm font-medium text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                required
              />
              <button
                type="submit"
                className="h-12 w-full whitespace-nowrap rounded-2xl bg-indigo-600 px-6 text-sm font-black text-white shadow-lg shadow-indigo-900/20 transition hover:-translate-y-0.5 hover:bg-indigo-700 lg:w-auto"
              >
                Check status
              </button>
            </form>

            {error ? (
              <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {error}
              </div>
            ) : null}

            {hasSearch && !ticket && !error ? (
              <div className="mt-6 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
                No ticket found for this email and ticket ID.
              </div>
            ) : null}

            {ticket ? (
              <section className="mt-8 space-y-6">
                <div className="rounded-[1.4rem] border border-indigo-100 bg-gradient-to-br from-white to-indigo-50/60 p-5 sm:rounded-3xl">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="break-all text-xs font-bold uppercase tracking-[0.22em] text-indigo-600">
                        {ticket.id}
                      </p>
                      <h2 className="mt-2 text-xl font-black text-zinc-950 sm:text-2xl">
                        {ticket.subject}
                      </h2>
                      <p className="mt-2 text-sm text-zinc-600">
                        Created {formatDate(ticket.created_at)}
                      </p>
                    </div>
                    <span className="w-fit rounded-full border border-indigo-100 bg-white px-4 py-2 text-sm font-black capitalize text-indigo-700 shadow-sm">
                      {ticket.status === "pending" ? "In Progress" : ticket.status}
                    </span>
                  </div>
                </div>

                <div className="rounded-[1.4rem] border border-zinc-200 bg-white p-5 sm:rounded-3xl">
                  <div className="grid gap-4 md:grid-cols-3">
                    {steps.map((step, index) => {
                      const complete = index <= activeStep;
                      return (
                        <div key={step.key} className="flex items-center gap-3">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-black ${
                              complete
                                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-900/20"
                                : "bg-zinc-100 text-zinc-400"
                            }`}
                          >
                            {index + 1}
                          </div>
                          <div>
                            <p className="text-sm font-black text-zinc-950">{step.label}</p>
                            <p className="text-xs font-medium text-zinc-500">
                              {complete ? "Completed" : "Pending"}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-[1.4rem] border border-zinc-200 bg-white p-5 sm:rounded-3xl">
                  <h3 className="text-sm font-black uppercase tracking-[0.18em] text-zinc-500">
                    Notes
                  </h3>
                  {notes.length ? (
                    <div className="mt-4 space-y-3">
                      {notes.map((note) => (
                        <div
                          key={`${note.created_at}-${note.content}`}
                          className="rounded-2xl border border-zinc-100 bg-zinc-50 p-4"
                        >
                          <p className="text-sm leading-6 text-zinc-700">{note.content}</p>
                          <p className="mt-2 text-xs font-semibold text-zinc-400">
                            {formatDate(note.created_at)}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-zinc-600">
                      No support notes have been added yet.
                    </p>
                  )}
                </div>
              </section>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}
