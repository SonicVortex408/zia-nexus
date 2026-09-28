import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { infoPages, metaFor } from "@/lib/pages";

export const Route = createFileRoute("/shipping")({
  head: () => metaFor(infoPages.shipping),
  component: () => <InfoPage page={infoPages.shipping} />,
});
