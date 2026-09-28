import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { infoPages, metaFor } from "@/lib/pages";

export const Route = createFileRoute("/press")({
  head: () => metaFor(infoPages.press),
  component: () => <InfoPage page={infoPages.press} />,
});
