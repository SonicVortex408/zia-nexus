import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { infoPages, metaFor } from "@/lib/pages";

export const Route = createFileRoute("/cookies")({
  head: () => metaFor(infoPages.cookies),
  component: () => <InfoPage page={infoPages.cookies} />,
});
