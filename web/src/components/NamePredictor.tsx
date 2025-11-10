"use client";

import { useMemo, useState } from "react";

export type Prediction = {
  input: string;
  firstName: string;
  age: number | null;
  gender: string | null;
  genderProbability: number | null;
  nationality: Array<{ countryId: string; probability: number }>;
};

const DEFAULT_NAMES = ["Latak", "Marcel Schachter", "Noah"];

function toTitleCase(s: string): string {
  return s.replace(/\w\S*/g, (txt) => txt[0].toUpperCase() + txt.slice(1).toLowerCase());
}

function formatPercent(p?: number | null): string {
  if (p == null) return "?";
  return `${Math.round(p * 100)}%`;
}

export default function NamePredictor() {
  const [names, setNames] = useState<string[]>(DEFAULT_NAMES);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<Prediction[] | null>(null);

  const canAdd = useMemo(() => {
    const candidate = newName.trim();
    return candidate.length > 0 && !names.includes(candidate);
  }, [newName, names]);

  async function runPrediction() {
    setLoading(true);
    setError(null);
    setResults(null);
    try {
      const res = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ names }),
      });
      if (!res.ok) throw new Error("Request failed");
      const data = (await res.json()) as { results: Prediction[] };
      setResults(data.results);
    } catch (e: any) {
      setError(e?.message || "Failed to fetch predictions");
    } finally {
      setLoading(false);
    }
  }

  function addName() {
    if (!canAdd) return;
    setNames((prev) => [...prev, newName.trim()]);
    setNewName("");
  }

  function removeName(name: string) {
    setNames((prev) => prev.filter((n) => n !== name));
  }

  return (
    <div className="w-full">
      <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50 mb-6">
        Name-based Prediction
      </h1>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 md:p-6 mb-6 bg-white/70 dark:bg-zinc-900/40">
        <div className="flex flex-col md:flex-row gap-3">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Add a name (e.g., Alice)"
            className="flex-1 h-11 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-4 text-black dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400/50"
          />
          <button
            onClick={addName}
            disabled={!canAdd}
            className="h-11 rounded-xl px-4 bg-black text-white dark:bg-white dark:text-black disabled:opacity-40"
          >
            Add
          </button>
          <button
            onClick={runPrediction}
            disabled={names.length === 0 || loading}
            className="h-11 rounded-xl px-4 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black disabled:opacity-40"
          >
            {loading ? "Predicting?" : "Predict"}
          </button>
        </div>
        {names.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {names.map((n) => (
              <span
                key={n}
                className="inline-flex items-center gap-2 rounded-full bg-zinc-100 dark:bg-zinc-800 text-sm px-3 py-1 text-zinc-800 dark:text-zinc-100"
              >
                {n}
                <button
                  onClick={() => removeName(n)}
                  className="ml-1 rounded-full px-1.5 py-0.5 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                  aria-label={`Remove ${n}`}
                >
                  ?
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-300 bg-red-50 text-red-800 p-4 dark:bg-red-950/30 dark:border-red-900 dark:text-red-200">
          {error}
        </div>
      )}

      {results && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {results.map((r) => (
            <div
              key={r.input}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 bg-white/70 dark:bg-zinc-900/40"
            >
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="text-sm text-zinc-500 dark:text-zinc-400">Input</div>
                  <div className="text-lg font-medium text-zinc-900 dark:text-zinc-100">{r.input}</div>
                </div>
                <div className="text-sm text-zinc-500 dark:text-zinc-400">First name</div>
                <div className="text-lg font-medium text-zinc-900 dark:text-zinc-100 ml-2">{toTitleCase(r.firstName)}</div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3">
                  <div className="text-zinc-500 dark:text-zinc-400">Age</div>
                  <div className="text-zinc-900 dark:text-zinc-100 text-base">{r.age ?? "?"}</div>
                </div>
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3">
                  <div className="text-zinc-500 dark:text-zinc-400">Gender</div>
                  <div className="text-zinc-900 dark:text-zinc-100 text-base">
                    {r.gender ? toTitleCase(r.gender) : "?"}
                  </div>
                  <div className="text-zinc-500 dark:text-zinc-400 text-xs">
                    {r.genderProbability != null ? formatPercent(r.genderProbability) : ""}
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3">
                  <div className="text-zinc-500 dark:text-zinc-400">Top Country</div>
                  <div className="text-zinc-900 dark:text-zinc-100 text-base">
                    {r.nationality[0]?.countryId || "?"}
                  </div>
                  <div className="text-zinc-500 dark:text-zinc-400 text-xs">
                    {r.nationality[0] ? formatPercent(r.nationality[0].probability) : ""}
                  </div>
                </div>
              </div>

              {r.nationality.length > 1 && (
                <div className="mt-3 text-xs text-zinc-600 dark:text-zinc-400">
                  Others: {r.nationality.slice(1).map((c) => `${c.countryId} (${formatPercent(c.probability)})`).join(", ")}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {!results && !error && (
        <div className="text-sm text-zinc-500">
          Click Predict to estimate age, gender, and nationality from names.
        </div>
      )}
    </div>
  );
}
