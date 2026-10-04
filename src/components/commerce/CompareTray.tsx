import { useRouterState } from "@tanstack/react-router";
import { Columns3, Eye, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CompareTable } from "@/components/commerce/CompareTable";
import { getProduct, productImage, type Product } from "@/lib/catalog";
import { compare, useCompare } from "@/lib/insights";
import { useAssist } from "@/zia/hooks/useAssist.js";
import { assistStore } from "@/zia/lib/assistStore.js";
import { trackUI } from "@/zia/lib/uiEvents.js";

const SHOPPING_ROUTES = [/^\/shop$/, /^\/product\//, /^\/search$/, /^\/category\//, /^\/wishlist$/];
const SUGGESTION_MS = 20000;
const products = (ids: string[]) => ids.map((id) => getProduct(id)).filter(Boolean) as Product[];

/**
 * Bottom-center decision bar: the user's compare list, and the engine's "torn between these?" suggestion
 * (adaptive arm only — the engine never sets it in the static arm). Fixed overlay + data-gaze-ignore.
 */
export function CompareTray() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const ids = useCompare();
  const assist = useAssist() as { kind: string; ids: string[]; reason: string } | null;
  const [open, setOpen] = useState(false);
  const suggestion = assist?.kind === "compare" ? products(assist.ids) : [];

  // a suggestion is a nudge, not a modal: it fades on its own
  useEffect(() => {
    if (!suggestion.length) return;
    const t = setTimeout(() => assistStore.clear(), SUGGESTION_MS);
    return () => clearTimeout(t);
  }, [assist]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!SHOPPING_ROUTES.some((r) => r.test(pathname))) return null;
  const list = products(ids);

  const acceptSuggestion = () => {
    trackUI("assist_accept", { aoiId: "compare", reason: assist?.reason ?? "struggle", productIds: assist?.ids });
    compare.setAll(assist!.ids, "gaze_assist");
    assistStore.clear();
    setOpen(true);
  };
  const dismissSuggestion = () => {
    trackUI("assist_dismiss", { aoiId: "compare", reason: assist?.reason ?? "struggle" });
    assistStore.clear();
  };

  return (
    <>
      <div data-gaze-ignore className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex flex-col items-center gap-2 px-4">
        {suggestion.length >= 2 && (
          <div role="status" className="pointer-events-auto w-full max-w-md rounded-2xl bg-surface-elevated/95 p-4 text-ink shadow-lg ring-1 ring-border backdrop-blur fade-up">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-brand"><Eye aria-hidden className="h-3.5 w-3.5" />You keep coming back to these</p>
            <p className="mt-1 text-sm font-semibold">Torn between them? See them side by side.</p>
            <div className="mt-3 flex items-center gap-2">
              {suggestion.map((p) => <img key={p.id} src={productImage(p)} alt={p.name} title={p.name} className="h-12 w-12 rounded-lg bg-muted object-cover ring-1 ring-border" width={48} height={48} />)}
              <div className="ml-auto flex gap-2">
                <button type="button" onClick={dismissSuggestion} className="min-h-9 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:text-ink">Not now</button>
                <button type="button" onClick={acceptSuggestion} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-primary-foreground hover:bg-ink/85"><Columns3 aria-hidden className="h-3.5 w-3.5" />Compare</button>
              </div>
            </div>
          </div>
        )}
        {list.length > 0 && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-ink py-1.5 pl-2 pr-1.5 text-primary-foreground shadow-lg">
            {list.map((p) => (
              <span key={p.id} className="relative">
                <img src={productImage(p)} alt={p.name} title={p.name} className="h-8 w-8 rounded-full bg-surface object-cover" width={32} height={32} />
                <button type="button" aria-label={`Remove ${p.name} from compare`} onClick={() => compare.toggle(p.id)} className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-surface text-ink ring-1 ring-border"><X className="h-2.5 w-2.5" /></button>
              </span>
            ))}
            <button type="button" disabled={list.length < 2} onClick={() => { trackUI("compare_open", { aoiId: "compare", reason: "tray", productIds: ids }); setOpen(true); }} className="ml-1 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-surface px-4 text-xs font-semibold text-ink disabled:opacity-60">
              <Columns3 aria-hidden className="h-3.5 w-3.5" />{list.length < 2 ? "Add one more to compare" : `Compare ${list.length}`}
            </button>
            <button type="button" aria-label="Clear compare list" onClick={() => compare.clear()} className="grid h-8 w-8 place-items-center rounded-full text-primary-foreground/70 hover:text-primary-foreground"><X className="h-4 w-4" /></button>
          </div>
        )}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-gaze-ignore className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Compare side by side</DialogTitle>
            <DialogDescription>Price, ratings and specs from the catalog, with the best figure in each row marked.</DialogDescription>
          </DialogHeader>
          <CompareTable products={list} onNavigate={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
