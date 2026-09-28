import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { infoPages, metaFor } from "@/lib/pages";

export const Route = createFileRoute("/careers")({
  head: () => metaFor(infoPages.careers),
  component: () => <InfoPage page={infoPages.careers} />,
});
