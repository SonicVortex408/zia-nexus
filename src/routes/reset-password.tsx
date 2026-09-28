import { createFileRoute } from "@tanstack/react-router";
import { PageShell, card } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";

export const Route = createFileRoute("/reset-password")({
  head: () => simpleMeta("Reset password", "Account security for NEXUS."),
  component: () => (
    <PageShell eyebrow="Security" title="Reset password">
      <p className={`${card} max-w-xl text-sm text-ink-muted`}>You sign in to NEXUS with Google, so there is no NEXUS password to reset. Manage your password and security in your Google account settings.</p>
    </PageShell>
  ),
});
