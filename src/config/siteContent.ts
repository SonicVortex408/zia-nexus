/**
 * Every placeholder that must be replaced with real details before running the study.
 * Values in CAPITALS are not real and are shown to participants as placeholders.
 */
export const siteContent = {
  researcherEmail: "REPLACE WITH RESEARCHER EMAIL",
  supportEmail: "REPLACE WITH SUPPORT EMAIL",
  pressEmail: "REPLACE WITH PRESS EMAIL",
  institutionName: "REPLACE WITH INSTITUTION NAME",
  ethicsReference: "REPLACE WITH ETHICS REFERENCE NUMBER",
  dataRetention: "REPLACE WITH RETENTION PERIOD (e.g. until the project ends)",
  /** Sample store addresses — fictional. */
  stores: [
    { name: "Sample store — Mumbai", hours: "Open daily 10:00–21:00 (sample data)" },
    { name: "Sample store — Bengaluru", hours: "Open daily 11:00–21:00 (sample data)" },
  ],
  isSampleData: true,
} as const;

export const FICTIONAL_NOTICE = "Products, prices and reviews in this study are fictional.";
