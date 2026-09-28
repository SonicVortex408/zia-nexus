import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { infoPages, metaFor } from "@/lib/pages";

export const Route = createFileRoute("/about")({
  head: () => metaFor(infoPages.about),
  component: () => <InfoPage page={infoPages.about} />,
});
