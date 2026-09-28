import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { infoPages, metaFor } from "@/lib/pages";

export const Route = createFileRoute("/stores")({
  head: () => metaFor(infoPages.stores),
  component: () => <InfoPage page={infoPages.stores} />,
});
