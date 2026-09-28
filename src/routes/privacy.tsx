import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { infoPages, metaFor } from "@/lib/pages";

export const Route = createFileRoute("/privacy")({
  head: () => metaFor(infoPages.privacy),
  component: () => <InfoPage page={infoPages.privacy} />,
});
