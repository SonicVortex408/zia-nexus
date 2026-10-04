import { useNavigate } from "@tanstack/react-router";
import { Eye, Search, X } from "lucide-react";
import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import { categoryLabels } from "@/lib/catalog";
import { clearRecent, highlight, pushRecent, readRecent, searchCatalog } from "@/lib/search";
import { track } from "@/lib/telemetry";
import { setSearchContext, useSearchContext } from "@/lib/searchContext";
import { suggestFromInterest, useInterestVersion } from "@/lib/interest";
import { useStudyMode } from "@/components/seams/StudyMode";

type Option = { key: string; label: string; meta?: string; kind: "product" | "recent" | "suggested"; productId?: string };

/**
 * Header search combobox. Suggestions overlay the page (absolute), so layout never shifts.
 * If onValueChange is given (on /shop) typing filters the page in place.
 */
export function SearchBox({ value, onValueChange, inputClassName, autoFocus }: { value?: string; onValueChange?: (q: string) => void; inputClassName: string; autoFocus?: boolean }) {
  const navigate = useNavigate();
  const [text, setText] = useState(value ?? "");
  const [debounced, setDebounced] = useState(text);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  useEffect(() => { if (value !== undefined) setText(value); }, [value]);
  useEffect(() => { const t = setTimeout(() => setDebounced(text), 150); return () => clearTimeout(t); }, [text]);

  // zero-click suggestions from what the shopper looked at (adaptive arm only: they are gaze-driven)
  const adaptive = useStudyMode() === "adaptive";
  const interestV = useInterestVersion();
  const ctx = useSearchContext();
  const options: Option[] = useMemo(() => {
    if (!debounced.trim()) {
      const picks: Option[] = adaptive
        ? suggestFromInterest({ n: 3, ctx }).map((s) => ({ key: `s-${s.product.id}`, label: s.product.name, meta: `$${s.product.price} · ${s.reason}`, kind: "suggested", productId: s.product.id }))
        : [];
      return [...picks, ...recent.map((r): Option => ({ key: `r-${r}`, label: r, kind: "recent" }))];
    }
    return searchCatalog(debounced).slice(0, 6).map((p) => ({ key: p.id, label: p.name, meta: `${categoryLabels[p.category]} · $${p.price}`, kind: "product", productId: p.id }));
  }, [debounced, recent, adaptive, interestV, ctx]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setActive(-1), [options]);

  const submit = (q: string) => {
    const query = q.trim();
    if (!query) return;
    setRecent(pushRecent(query));
    setSearchContext(query); // the query becomes the criteria comparisons are judged against
    track({ type: "ui", t: performance.now(), action: "search_submit", aoiId: "header-search", reason: "search submitted", query, resultCount: searchCatalog(query).length });
    setOpen(false);
    void navigate({ to: "/search", search: { q: query } });
  };

  const choose = (o: Option) => {
    if (o.kind === "recent") { setText(o.label); onValueChange?.(o.label); submit(o.label); return; }
    track({ type: "ui", t: performance.now(), action: "search_suggestion_click", aoiId: "header-search", reason: o.kind === "suggested" ? "gaze interest suggestion" : "suggestion chosen", query: debounced.trim(), productId: o.productId, resultCount: options.length });
    setOpen(false);
    void navigate({ to: "/product/$id", params: { id: o.productId! } });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, options.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
    else if (e.key === "Enter") { e.preventDefault(); if (open && active >= 0 && options[active]) choose(options[active]); else submit(text); }
    else if (e.key === "Escape") { setOpen(false); setActive(-1); inputRef.current?.focus(); }
  };

  const showList = open && (options.length > 0 || !!debounced.trim());
  const activeId = active >= 0 && options[active] ? `${listId}-${active}` : undefined;

  return (
    <div className="relative w-full" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false); }}>
      <button type="button" onClick={() => submit(text)} aria-label="Submit search" className="absolute inset-y-0 left-3 z-10 flex items-center text-ink-muted hover:text-ink">
        <Search className="h-4 w-4" />
      </button>
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Search products"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        autoFocus={autoFocus}
        placeholder="Search products..."
        value={text}
        onFocus={() => { setRecent(readRecent()); setOpen(true); }}
        onChange={(e) => { setText(e.target.value); setOpen(true); onValueChange?.(e.target.value); }}
        onKeyDown={onKeyDown}
        className={inputClassName}
      />
      <p className="sr-only" aria-live="polite">{showList ? `${options.length} suggestions available` : ""}</p>
      {showList && (
        <div className="absolute left-0 right-0 top-full z-[60] mt-2 overflow-hidden rounded-2xl bg-surface-elevated shadow-lg ring-1 ring-border">
          <ul id={listId} role="listbox" aria-label="Search suggestions" className="py-2">
            {options.map((o, i) => (
              <Fragment key={o.key}>
              {!debounced.trim() && (i === 0 || options[i - 1].kind !== o.kind) && (
                <li role="presentation" className={`flex items-center justify-between px-4 pb-1 text-[11px] font-semibold uppercase tracking-widest ${o.kind === "suggested" ? "text-brand" : "text-muted-foreground"} ${i === 0 ? "pt-1" : "pt-3"}`}>
                  {o.kind === "suggested" ? <span className="flex items-center gap-1.5"><Eye aria-hidden className="h-3 w-3" />Picked from what you looked at</span> : "Recent searches"}
                  {o.kind === "recent" && (
                    <button type="button" className="inline-flex items-center gap-1 normal-case tracking-normal hover:text-ink" onMouseDown={(e) => e.preventDefault()} onClick={() => { clearRecent(); setRecent([]); inputRef.current?.focus(); }}>
                      <X className="h-3 w-3" />Clear history
                    </button>
                  )}
                </li>
              )}
              <li id={`${listId}-${i}`} role="option" aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()} onClick={() => choose(o)} onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2 text-sm ${i === active ? "bg-muted" : ""}`}>
                <span className="truncate text-ink">
                  {o.kind === "product" ? highlight(o.label, debounced).map(([part, m], k) => m ? <mark key={k} className="bg-brand/15 text-ink">{part}</mark> : <span key={k}>{part}</span>) : o.label}
                </span>
                {o.meta && <span className="shrink-0 text-xs text-muted-foreground">{o.meta}</span>}
              </li>
              </Fragment>
            ))}
            {debounced.trim() && options.length === 0 && <li className="px-4 py-2 text-sm text-muted-foreground">No matches — press Enter to search anyway.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
