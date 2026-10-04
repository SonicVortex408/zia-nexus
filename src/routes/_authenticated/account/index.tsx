import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell, card } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";
import { useStore } from "@/lib/store";
import { nextStudyStep } from "@/lib/study";

export const Route = createFileRoute("/_authenticated/account/")({
  head: () => simpleMeta("Your account", "Manage orders, addresses, payment methods, and your wishlist."),
  component: Account,
});

function Account() {
  const { user } = Route.useRouteContext();
  const orders = useStore((s) => s.orders.length);
  const wish = useStore((s) => s.wishlist.length);
  const tiles = [
    { to: "/account/orders", label: "Orders", meta: `${orders} orders` },
    { to: "/wishlist", label: "Wishlist", meta: `${wish} saved` },
    { to: "/account/addresses", label: "Addresses", meta: "Saved addresses" },
    { to: "/account/payments", label: "Payment methods", meta: "Demo cards" },
    { to: nextStudyStep(), label: "Study", meta: "Consent, calibration and tasks" },
    { to: "/debrief", label: "My study data", meta: "Where your attention went · download or delete" },
    { to: "/settings", label: "Accessibility", meta: "Text size, larger targets & adaptive UI" },
    { to: "/reset-password", label: "Security", meta: "Reset password" },
  ] as const;
  return (
    <PageShell eyebrow="Account" title="Your account" intro={user.email ?? undefined}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map((t) => (<Link key={t.to} to={t.to} className={`${card} block hover:ring-ink`}><h2 className="font-display text-lg font-semibold text-ink">{t.label}</h2><p className="mt-1 text-sm text-muted-foreground">{t.meta}</p></Link>))}
      </div>
    </PageShell>
  );
}
