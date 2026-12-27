import type {
  AiChatMessage,
  AiChatSendInput,
  AiFillInput,
  AiFillResult,
} from "@phouse/ui";
import { formatDate } from "../../lib/format";
import { crewNames, CrewSchema, Job } from "./job";

/** Stands in for a backend. Everything here runs on the device. */
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const sampleEmail =
  "Hi, the parts for the bay door are in. The revised quote is $4,850. Please send Mechanical A and finish by 2026-04-09. This is urgent, trucks cannot load. New contact: dispatch@example.com";

/** Picks values out of the text the way a model would, but by pattern. */
export const readJobEmail = (prompt: string): AiFillResult => {
  const quote = /\$\s?([\d,]+)/.exec(prompt)?.[1];
  const due = /\d{4}-\d{2}-\d{2}/.exec(prompt)?.[0];
  const contact = /[\w.+-]+@[\w-]+\.\w+/.exec(prompt)?.[0];
  const crew = CrewSchema.options.find((value) =>
    prompt.toLowerCase().includes(crewNames[value].toLowerCase()),
  );
  return {
    fields: {
      contact: contact
        ? { value: contact, confidence: 0.88, reason: "Named as new contact" }
        : undefined,
      crew: crew
        ? { value: crew, confidence: 0.96, reason: "Crew asked for by name" }
        : undefined,
      quote: quote
        ? {
            value: quote.replaceAll(",", ""),
            confidence: 0.98,
            reason: "Revised quote",
          }
        : undefined,
      due: due
        ? { value: due, confidence: 0.93, reason: "Requested finish date" }
        : undefined,
      urgent: /urgent/i.test(prompt)
        ? { value: true, confidence: 0.9, reason: "Says it is urgent" }
        : undefined,
    },
  };
};

export const fillJob = async ({
  prompt,
}: AiFillInput): Promise<AiFillResult> => {
  await wait(700);
  return readJobEmail(prompt);
};

export const chatSuggestions = [
  "Which jobs are overdue?",
  "Email the sites about delays",
  "Check parts stock",
] as const;

/** Where the reschedule action moves a late job. */
export const newDueDate = "2026-03-23";
export const rescheduleActionId = (jobId: string) => `reschedule-${jobId}`;

let replyCount = 0;
let stockChecks = 0;

export const answer = async (
  { text, update }: AiChatSendInput,
  jobs: readonly Job[],
): Promise<AiChatMessage> => {
  replyCount += 1;
  const id = `reply-${replyCount}`;
  const say = (message: Omit<AiChatMessage, "id" | "role">): AiChatMessage => ({
    id,
    role: "assistant",
    ...message,
  });
  const late = jobs
    .filter(Job.isOverdue)
    .sort((a, b) => Number(b.urgent) - Number(a.urgent));

  if (/stock|parts/i.test(text)) {
    stockChecks += 1;
    const label = "Checking the parts catalog…";
    update(say({ toolCalls: [{ id: "stock", label, status: "running" }] }));
    await wait(700);
    // The first try fails, to show the error and its retry.
    if (stockChecks % 2 === 1) {
      update(
        say({
          toolCalls: [
            {
              id: "stock",
              label: "Parts catalog did not respond",
              status: "error",
            },
          ],
        }),
      );
      throw new Error("The parts catalog is offline.");
    }
    return say({
      toolCalls: [
        { id: "stock", label: "Checked the parts catalog", status: "done" },
      ],
      text: "Both waiting jobs have their parts in stock.",
    });
  }

  const checking = `Checking ${jobs.length} jobs…`;
  update(
    say({ toolCalls: [{ id: "jobs", label: checking, status: "running" }] }),
  );
  await wait(700);
  const toolCalls = [
    {
      id: "jobs",
      label: `Checked ${jobs.length} jobs`,
      status: "done" as const,
    },
  ];

  if (/email|send|tell/i.test(text)) {
    const recipients = [...new Set(late.map(({ contact }) => contact))];
    if (recipients.length === 0)
      return say({
        toolCalls,
        text: "No job is late, so nobody needs a note.",
      });
    return say({
      toolCalls,
      text: "I wrote one short note for each site with a late job. Nothing is sent yet.",
      actions: [
        {
          id: `email-${id}`,
          risk: "destructive",
          title: `Email ${recipients.length} site ${recipients.length === 1 ? "contact" : "contacts"}`,
          description: "This leaves the company and cannot be recalled.",
          payload: [
            { label: "To", value: recipients.join(", ") },
            { label: "Subject", value: "A new date for your repair" },
            { label: "Jobs", value: late.map((job) => job.id).join(", ") },
          ],
          acknowledgement: "I checked the recipients and the message.",
          confirmLabel: "Send emails",
        },
      ],
    });
  }

  const first = late[0];
  if (!first) return say({ toolCalls, text: "Every open job is on time." });
  return say({
    toolCalls,
    text: `${late.length} ${late.length === 1 ? "job is" : "jobs are"} past due: ${late.map((job) => job.id).join(", ")}. I would move ${first.id} first${first.urgent ? ", because it is urgent" : ""}.`,
    actions: [
      {
        id: rescheduleActionId(first.id),
        risk: "write",
        title: `Move ${first.id} to ${formatDate(newDueDate)}`,
        payload: [
          { label: "Job", value: first.title },
          { label: "Due now", value: formatDate(first.due) },
          { label: "New date", value: formatDate(newDueDate) },
        ],
        confirmLabel: "Move job",
      },
    ],
  });
};
