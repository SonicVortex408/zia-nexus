import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { infoPages, metaFor } from "@/lib/pages";

export const Route = createFileRoute("/webcam-fallback")({
  head: () => metaFor(infoPages["webcam-fallback"]),
  component: () => <InfoPage page={infoPages["webcam-fallback"]} />,
});
