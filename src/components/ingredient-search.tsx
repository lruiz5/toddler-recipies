"use client";

import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import type { Ingredient } from "@/lib/nutrition/types";

interface SearchResult {
  fdcId: number;
  name: string;
  dataType: string;
  brandOwner: string | null;
}

const DATA_TYPE_LABELS: Record<string, string> = {
  Foundation: "Whole food",
  "SR Legacy": "Whole food",
  Branded: "Packaged",
};

export function IngredientSearch({
  onSelect,
}: {
  onSelect: (ingredient: Ingredient) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [importingId, setImportingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  function onQueryChange(value: string) {
    setQuery(value);
    if (value.trim().length < 2) {
      setResults([]);
      setOpen(false);
    }
  }

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/ingredients/search?q=${encodeURIComponent(q)}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();
        setResults(data.results ?? []);
        setOpen(true);
      } catch (err) {
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          setError("Search failed — try again");
        }
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  async function pick(result: SearchResult) {
    setImportingId(result.fdcId);
    setError(null);
    try {
      const res = await fetch("/api/ingredients/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fdcId: result.fdcId }),
      });
      if (!res.ok) throw new Error("Import failed");
      const data = await res.json();
      onSelect(data.ingredient as Ingredient);
      setQuery("");
      setResults([]);
      setOpen(false);
    } catch {
      setError("Couldn't add that ingredient — try again");
    } finally {
      setImportingId(null);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Search ingredients (e.g. sweet potato, whole milk yogurt)…"
          aria-label="Search ingredients"
        />
        {searching && (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        )}
      </div>

      {error && <p className="mt-1 text-sm text-destructive">{error}</p>}

      {open && results.length > 0 && (
        <ul className="absolute z-50 mt-1 max-h-72 w-full overflow-auto rounded-md border bg-popover p-1 shadow-md">
          {results.map((r) => (
            <li key={r.fdcId}>
              <button
                type="button"
                onClick={() => pick(r)}
                disabled={importingId !== null}
                className="flex w-full items-center justify-between gap-2 rounded-sm px-2 py-2 text-left text-sm hover:bg-accent disabled:opacity-50"
              >
                <span className="min-w-0 truncate">{r.name}</span>
                {importingId === r.fdcId ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <Badge variant="secondary" className="shrink-0">
                    {DATA_TYPE_LABELS[r.dataType] ?? r.dataType}
                  </Badge>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && !searching && results.length === 0 && query.trim().length >= 2 && (
        <p className="mt-1 text-sm text-muted-foreground">No matches found.</p>
      )}
    </div>
  );
}
