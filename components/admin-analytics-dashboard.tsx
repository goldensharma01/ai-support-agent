"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type AnalyticsPayload = {
  totalChatsWeek: number;
  aiResolutionRate: number;
  topQuestions: { question: string; count: number }[];
  ticketsByStatus: { status: string; label: string; count: number }[];
  dailyTickets: { date: string; count: number }[];
};

const emptyAnalytics: AnalyticsPayload = {
  totalChatsWeek: 0,
  aiResolutionRate: 0,
  topQuestions: [],
  ticketsByStatus: [],
  dailyTickets: [],
};

function StatCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm">
      <p className="text-xs font-black uppercase tracking-[0.2em] text-indigo-600">
        {label}
      </p>
      <p className="mt-3 text-3xl font-black tracking-tight text-zinc-950">
        {value}
      </p>
      <p className="mt-1 text-sm text-zinc-500">{detail}</p>
    </div>
  );
}

export function AdminAnalyticsDashboard() {
  const [data, setData] = useState<AnalyticsPayload>(emptyAnalytics);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/analytics/admin")
      .then(async (res) => {
        const payload = (await res.json()) as Partial<AnalyticsPayload> & {
          error?: string;
        };
        if (!res.ok) throw new Error(payload.error ?? `HTTP ${res.status}`);
        if (!cancelled) {
          setData({
            totalChatsWeek: payload.totalChatsWeek ?? 0,
            aiResolutionRate: payload.aiResolutionRate ?? 0,
            topQuestions: payload.topQuestions ?? [],
            ticketsByStatus: payload.ticketsByStatus ?? [],
            dailyTickets: payload.dailyTickets ?? [],
          });
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load analytics");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-w-0 rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm shadow-zinc-900/5 sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-600">
            Analytics
          </p>
          <h2 className="mt-2 text-2xl font-black text-zinc-950">
            Support performance
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            Weekly chats, ticket trends, and question demand.
          </p>
        </div>
        {loading ? (
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
            Loading
          </span>
        ) : null}
      </div>

      {error ? (
        <div className="mt-5 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {error}
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <StatCard
          label="Total chats"
          value={String(data.totalChatsWeek)}
          detail="Last 7 days"
        />
        <StatCard
          label="AI resolution"
          value={`${data.aiResolutionRate}%`}
          detail="Chats completed without tickets"
        />
      </div>

      <div className="mt-6 grid min-w-0 gap-5 xl:grid-cols-2">
        <div className="min-w-0 rounded-3xl border border-zinc-200 bg-zinc-50/60 p-3 sm:p-4">
          <h3 className="text-sm font-black text-zinc-950">Tickets by status</h3>
          <div className="mt-4 h-64 min-w-0 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.ticketsByStatus}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="min-w-0 rounded-3xl border border-zinc-200 bg-zinc-50/60 p-3 sm:p-4">
          <h3 className="text-sm font-black text-zinc-950">Daily ticket volume</h3>
          <div className="mt-4 h-64 min-w-0 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.dailyTickets}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#2563eb"
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#2563eb" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-3xl border border-zinc-200 bg-white p-4">
        <h3 className="text-sm font-black text-zinc-950">
          Top 5 most asked questions
        </h3>
        <div className="mt-4 space-y-3">
          {data.topQuestions.length ? (
            data.topQuestions.map((item, index) => (
              <div
                key={item.question}
                className="flex flex-col gap-2 rounded-2xl border border-zinc-100 bg-zinc-50 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="text-sm font-semibold text-zinc-800">
                  <span className="break-words">{index + 1}. {item.question}</span>
                </p>
                <span className="w-fit rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
                  {item.count}
                </span>
              </div>
            ))
          ) : (
            <p className="text-sm text-zinc-500">No repeated ticket questions yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
