import { FICTIONAL_NOTICE, siteContent } from "@/config/siteContent";

export interface InfoPageData { slug: string; eyebrow: string; title: string; description: string; sections: { h: string; p: string }[]; notice?: string; sampleData?: boolean }

const p = (slug: string, eyebrow: string, title: string, description: string, sections: [string, string][]): InfoPageData =>
  ({ slug, eyebrow, title, description, sections: sections.map(([h, t]) => ({ h, p: t })) });

export const infoPages = {
  help: p("help", "Support", "Help & FAQ", "Answers to common questions about orders, shipping, and the NEXUS study.", [
    ["How long does shipping take?", "Standard delivery takes 3–5 business days; express arrives in 2."],
    ["Can I return an item?", "Yes — unused items can be returned within 30 days for a full refund."],
    ["Is this a real store?", "NEXUS is a research prototype. Checkout is simulated and no payment is taken."],
    ["Does the webcam record me?", "No. Video is processed in your browser only and never uploaded."],
  ]),
  shipping: p("shipping", "Support", "Shipping & Returns", "Delivery options, costs, and our 30-day return policy.", [
    ["Free shipping", "Orders over $75 ship free. Below that, standard shipping is $6."],
    ["Express", "2-day express delivery is available for $15 at checkout."],
    ["Returns", "Start a return within 30 days from your order page. Refunds post within 5 business days."],
  ]),
  contact: { ...p("contact", "Support", "Contact us", "Reach the NEXUS team about orders or the research study.", [
    ["Email", siteContent.supportEmail],
    ["Research team", `${siteContent.researcherEmail} — consent, data, or participation questions.`],
    ["Institution", siteContent.institutionName],
  ]), sampleData: true },
  stores: { ...p("stores", "Support", "Store locator", "Find a NEXUS experience space near you.", [
    ...siteContent.stores.map((s): [string, string] => [s.name, s.hours]),
    ["Online", "Every product ships nationwide from our online store."],
  ]), sampleData: true, notice: "These store locations are fictional sample data." },
  about: { ...p("about", "Company", "About NEXUS", "NEXUS is a gaze-adaptive commerce research prototype powered by ZIA.", [
    ["Our mission", "Build interfaces that understand attention while keeping people in control."],
    ["ZIA", "Zone & Intent Adaptive UI treats gaze as uncertain evidence and explains every change."],
  ]), notice: FICTIONAL_NOTICE },
  careers: p("careers", "Company", "Careers", "Join the team building explainable adaptive interfaces.", [
    ["Open roles", "No open positions right now. Check back after the November defense."],
  ]),
  journal: p("journal", "Company", "Journal", "Notes from the NEXUS research and design process.", [
    ["Calibration without hardware", "How nine points build a personal gaze map in the browser."],
    ["Why explainability matters", "Every adaptive shift should answer: why did this change?"],
  ]),
  press: p("press", "Company", "Press", "Press resources and media contact for NEXUS.", [
    ["Media contact", siteContent.pressEmail],
  ]),
  privacy: p("privacy", "Legal", "Privacy & data", "What NEXUS stores, what it exports, and how to delete it.", [
    ["Webcam", "Webcam video is processed in your browser and never saved or uploaded."],
    ["Study database", "Participants who agree to consent version 3 have their recording (gaze points, interactions, survey answers; never video) uploaded to the study database under their participant number. Only researchers can read it."],
    ["Researchers and participants", "Both use the same study and features. Researcher test sessions are labelled as such and left out of the analysis by default."],
    ["Delete your data", "\"Delete my data\" on the thank-you page removes your uploaded recording and the copy in this browser."],
  ]),
  terms: p("terms", "Legal", "Terms of use", "Terms governing use of the NEXUS research prototype.", [
    ["Prototype", "NEXUS is provided for research. Orders are simulated and not fulfilled."],
    ["Acceptable use", "Do not attempt to disrupt the service or other participants."],
  ]),
  cookies: p("cookies", "Legal", "Cookies", "How NEXUS uses cookies and browser storage.", [
    ["Essential", "Sign-in session and your cart are kept in browser storage."],
    ["No advertising", "We use no advertising or third-party tracking cookies."],
  ]),
  "webcam-fallback": p("webcam-fallback", "Study", "Camera unavailable", "Continue the NEXUS study without a webcam.", [
    ["What happened", "Camera access was blocked or eye tracking failed to start."],
    ["Your options", "Allow the camera in your browser settings and retry calibration, or continue in the static baseline mode."],
  ]),
} satisfies Record<string, InfoPageData>;

export function metaFor(page: InfoPageData) {
  const title = `${page.title} — NEXUS`;
  return {
    meta: [
      { title },
      { name: "description", content: page.description },
      { property: "og:title", content: title },
      { property: "og:description", content: page.description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}

export function simpleMeta(t: string, description: string) {
  return metaFor({ slug: "", eyebrow: "", title: t, description, sections: [] });
}
