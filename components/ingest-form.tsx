"use client";

import { useCallback, useState } from "react";
import { UiPanel } from "@/components/ui-panel";
import { readResponseJson } from "@/lib/read-response-json";
import { uiBtnPrimary, uiInput, uiLabel } from "@/lib/ui";

type IngestResult = {
  sourceId: string;
  title: string;
  chunkCount: number;
};

type FileStatus = "idle" | "selected" | "processed" | "needs_text";

function extractPdfText(buffer: ArrayBuffer) {
  const raw = new TextDecoder("latin1").decode(buffer);
  const pieces: string[] = [];
  const stringMatches = raw.matchAll(/\(([^()]{2,})\)\s*Tj/g);
  for (const match of stringMatches) {
    pieces.push(match[1].replace(/\\([()\\])/g, "$1"));
  }

  const arrayMatches = raw.matchAll(/\[((?:\([^()]*\)\s*)+)\]\s*TJ/g);
  for (const match of arrayMatches) {
    const segment = match[1];
    const nested = segment.matchAll(/\(([^()]*)\)/g);
    const line = [...nested].map((m) => m[1].replace(/\\([()\\])/g, "$1")).join("");
    if (line.trim().length > 1) pieces.push(line);
  }

  if (pieces.length) {
    return pieces
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  }

  return raw
    .replace(/[^\x20-\x7E\n\r\t]+/g, " ")
    .split(/\s{2,}/)
    .filter((part) => /[a-zA-Z]{4,}/.test(part))
    .join("\n")
    .trim();
}

function isPlaceholderContent(value: string) {
  return /Paste the readable text, policy details, product data, or final support answer/i.test(
    value,
  );
}

export function IngestForm() {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [sourceType, setSourceType] = useState("manual_text");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileStatus, setFileStatus] = useState<FileStatus>("idle");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<IngestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(async () => {
    if (isPlaceholderContent(text)) {
      setError("PDF text abhi extract nahi hua. Real PDF content paste/edit karo, then ingest.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim() || undefined,
          text,
          sourceType,
          fileName: fileName || undefined,
        }),
      });
      const payload = await readResponseJson<IngestResult & { error?: string }>(res);
      if (!res.ok) {
        setError(
          payload.error ??
            `HTTP ${res.status}. If this is a new Supabase project, run the knowledge migrations first.`,
        );
        return;
      }
      setResult({
        sourceId: payload.sourceId,
        title: payload.title,
        chunkCount: payload.chunkCount,
      });
      setText("");
      setFileName("");
      setSelectedFile(null);
      setSourceType("manual_text");
      setFileStatus("idle");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }, [fileName, sourceType, text, title]);

  const handleFileSelect = useCallback(
    (file: File | null) => {
      if (!file) return;
      setSelectedFile(file);
      setFileName(file.name);
      setFileStatus("selected");
      setError(null);
      setResult(null);
      if (!title.trim()) setTitle(file.name.replace(/\.[^.]+$/, ""));

      if (file.type.startsWith("image/")) {
        setSourceType("image_upload");
        return;
      }

      if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
        setSourceType("pdf_upload");
        return;
      }

      setSourceType("file_upload");
    },
    [title],
  );

  const processSelectedFile = useCallback(async () => {
    if (!selectedFile) return;
    setError(null);

    const isImage = selectedFile.type.startsWith("image/");
    const isPdf =
      selectedFile.type === "application/pdf" ||
      selectedFile.name.toLowerCase().endsWith(".pdf");

    if (isPdf) {
      const extracted = extractPdfText(await selectedFile.arrayBuffer());
      if (extracted.length > 80) {
        setText(extracted);
        setFileStatus("processed");
        return;
      }
      setText((current) =>
        current ||
        `PDF file: ${selectedFile.name}\n\nPaste the readable text, policy details, product data, or final support answer from this file here. Then click "Ingest to knowledge base".`,
      );
      setFileStatus("needs_text");
      return;
    }

    if (isImage) {
      setText((current) =>
        current ||
        `Image file: ${selectedFile.name}\n\nPaste the readable text, policy details, product data, or final support answer from this file here. Then click "Ingest to knowledge base".`,
      );
      setFileStatus("needs_text");
      return;
    }

    const content = await selectedFile.text();
    setText(content);
    setFileStatus("processed");
  }, [selectedFile]);

  const canIngest =
    text.trim().length > 0 && !isPlaceholderContent(text) && !loading;
  const fileKind =
    sourceType === "pdf_upload"
      ? "PDF"
      : sourceType === "image_upload"
        ? "Image"
        : sourceType === "file_upload"
          ? "Text file"
          : "Manual";
  const statusText =
    fileStatus === "processed"
      ? "Processed and ready"
      : fileStatus === "needs_text"
        ? "Paste extracted text below"
        : fileStatus === "selected"
          ? "Selected, not processed"
          : "No file selected";

  return (
    <UiPanel className="!p-0">
      <div className="rounded-t-2xl bg-gradient-to-br from-indigo-950 via-violet-900 to-zinc-950 px-5 py-6 text-white sm:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.28em] text-indigo-100/70">
          Knowledge
        </p>
        <h2 className="mt-3 text-2xl font-black tracking-tight">
          Upload company data
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-indigo-100/75">
          PDF, image, text files, policies, FAQs, aur approved answers yahan save honge. Chat
          assistant isi knowledge se faster answers dega.
        </p>
      </div>

      <div className="space-y-5 p-5 sm:p-8">
        <div className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className={uiLabel}>Step 1 · Choose source</p>
              <h3 className="mt-1 text-lg font-black text-zinc-950">
                PDF, image, or text file
              </h3>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-zinc-600">
                Text files are read automatically. PDF/image files need readable text pasted below
                after processing.
              </p>
            </div>
            <label className="inline-flex w-full cursor-pointer items-center justify-center rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 sm:w-auto">
              Choose file
              <input
                className="sr-only"
                type="file"
                accept=".txt,.md,.json,.csv,.pdf,image/*"
                onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto]">
            <div className="rounded-2xl border border-zinc-200 bg-white px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-500">
                Selected file
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="font-semibold text-zinc-950">
                  {fileName || "No file chosen"}
                </span>
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                  {fileKind}
                </span>
                <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-600">
                  {statusText}
                </span>
              </div>
            </div>
            <button
              type="button"
              disabled={!selectedFile}
              onClick={() => void processSelectedFile()}
              className="w-full rounded-2xl bg-zinc-950 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40 md:w-auto"
            >
              Process selected file
            </button>
          </div>

          {fileStatus === "needs_text" ? (
            <p className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
              PDF/image selected. Paste the extracted text or final answer content in Step 3, then
              ingest it into the knowledge base.
            </p>
          ) : null}
        </div>

        <div>
          <label className={uiLabel}>Step 2 · Title</label>
          <input
            className={`${uiInput} mt-2`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Refund policy"
          />
        </div>

        <div>
          <label className={uiLabel}>Step 3 · Knowledge content</label>
          <textarea
            className={`${uiInput} mt-2 min-h-[220px] resize-y rounded-2xl`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste FAQ, policy, PDF text, image text, or admin-approved answer..."
          />
        </div>

        <div className="flex flex-col gap-3 rounded-3xl border border-zinc-200 bg-zinc-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-zinc-950">
              Step 4 · Save to knowledge base
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              After ingest, users can receive answers from this content.
            </p>
          </div>
          <button
            type="button"
            onClick={submit}
            disabled={!canIngest}
            className={`${uiBtnPrimary} w-full rounded-2xl px-5 py-3 sm:w-auto`}
          >
            {loading ? "Ingesting..." : "Ingest to knowledge base"}
          </button>
        </div>
      </div>

      {error ? (
        <div className="mx-6 mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:mx-8">
          <p className="font-semibold">{error}</p>
          {error.includes("Knowledge base tables are missing") ? (
            <p className="mt-2 leading-6">
              Supabase SQL Editor me migrations run karo:{" "}
              <span className="font-mono text-xs">00001</span>,{" "}
              <span className="font-mono text-xs">00002</span>, and{" "}
              <span className="font-mono text-xs">00003</span>.
            </p>
          ) : null}
        </div>
      ) : null}
      {result ? (
        <p className="mx-6 mb-6 rounded-2xl border border-emerald-200/80 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-900 sm:mx-8">
          Saved <span className="font-mono text-xs">{result.chunkCount}</span> chunks for{" "}
          <span className="font-semibold">{result.title}</span> (
          <span className="font-mono text-xs">{result.sourceId}</span>).
        </p>
      ) : null}
    </UiPanel>
  );
}
