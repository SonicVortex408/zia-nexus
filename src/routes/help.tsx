import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { infoPages, metaFor } from "@/lib/pages";

export const Route = createFileRoute("/help")({
  head: () => metaFor(infoPages.help),
  component: () => <InfoPage page={infoPages.help} />,
});
