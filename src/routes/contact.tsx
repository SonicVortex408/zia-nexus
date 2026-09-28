import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { infoPages, metaFor } from "@/lib/pages";

export const Route = createFileRoute("/contact")({
  head: () => metaFor(infoPages.contact),
  component: () => <InfoPage page={infoPages.contact} />,
});
