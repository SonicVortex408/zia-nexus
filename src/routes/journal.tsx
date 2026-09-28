import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { infoPages, metaFor } from "@/lib/pages";

export const Route = createFileRoute("/journal")({
  head: () => metaFor(infoPages.journal),
  component: () => <InfoPage page={infoPages.journal} />,
});
