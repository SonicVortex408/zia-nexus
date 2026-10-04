import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageShell, btn, card } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";
import { susScore, writeStudy } from "@/lib/study";
import { ensureZiaStore } from "@/lib/ziaData";
import { trackUI } from "@/zia/lib/uiEvents.js";

export const Route = createFileRoute("/_authenticated/sus")({
  head: () => simpleMeta("Usability survey", "System Usability Scale questionnaire for the NEXUS study."),
  component: Sus,
});

const questions = [
  "I think that I would like to use this system frequently.",
  "I found the system unnecessarily complex.",
  "I thought the system was easy to use.",
  "I think that I would need the support of a technical person to use this system.",
  "I found the various functions in this system were well integrated.",
  "I thought there was too much inconsistency in this system.",
  "I would imagine that most people would learn to use this system very quickly.",
  "I found the system very cumbersome to use.",
  "I felt very confident using the system.",
  "I needed to learn a lot of things before I could get going with this system.",
];

function Sus() {
  const [answers, setAnswers] = useState<(number | undefined)[]>(Array(10).fill(undefined));
  const [feedback, setFeedback] = useState("");
  const navigate = useNavigate();
  const complete = answers.every((a) => a !== undefined);
  return (
    <PageShell eyebrow="Study · Step 4" title="Usability survey" intro="1 = strongly disagree, 5 = strongly agree.">
      <form className="grid max-w-3xl gap-4" onSubmit={(e) => { e.preventDefault(); writeStudy({ sus: answers as number[], feedback }); ensureZiaStore(); trackUI("sus_submit", { score: susScore(answers as number[]), answers }); navigate({ to: "/debrief" }); }}>
        {questions.map((q, i) => (
          <fieldset key={q} className={card}>
            <legend className="text-sm font-medium text-ink">{i + 1}. {q}</legend>
            <div className="mt-3 flex gap-2">
              {[1, 2, 3, 4, 5].map((v) => (
                <label key={v} className={`grid h-11 w-11 cursor-pointer place-items-center rounded-full text-sm font-semibold ring-1 ring-border has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${answers[i] === v ? "bg-ink text-primary-foreground" : "text-ink"}`}>
                  <input type="radio" name={`q${i}`} value={v} className="sr-only" checked={answers[i] === v} onChange={() => setAnswers(answers.map((a, j) => (j === i ? v : a)))} />{v}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <label className={`${card} block text-sm font-medium text-ink`}>Anything else you noticed?<textarea className="mt-2 min-h-28 w-full rounded-xl bg-surface p-3 ring-1 ring-border" value={feedback} onChange={(e) => setFeedback(e.target.value)} /></label>
        <button className={`${btn} w-fit`} disabled={!complete}>Submit survey</button>
      </form>
    </PageShell>
  );
}
