// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { Job, jobFacets, JobEditSchema } from "./job";
import { sampleJobs } from "./jobData";
import { answer, readJobEmail, sampleEmail } from "./mockAssistant";

const ask = (text: string) =>
  answer({ text, messages: [], update: () => {} }, sampleJobs);

describe("job demo", () => {
  it("uses valid jobs that the filters cover", () => {
    for (const job of sampleJobs) {
      expect(JobEditSchema.safeParse(job).success, job.id).toBe(true);
      for (const { options, value } of jobFacets)
        expect(options.map((option) => option.value)).toContain(value(job));
    }
  });

  it("reads the sample email", () => {
    const { fields } = readJobEmail(sampleEmail);
    expect(fields["quote"]?.value).toBe("4850");
    expect(fields["due"]?.value).toBe("2026-04-09");
    expect(fields["crew"]?.value).toBe("mechanical");
    expect(fields["contact"]?.value).toBe("dispatch@example.com");
    expect(fields["urgent"]?.value).toBe(true);
  });

  it("writes changes into the job's history", () => {
    const [job] = sampleJobs;
    if (!job) throw new Error("No jobs");
    const next = Job.change(job, { quote: 4850, due: "2026-04-09" });
    expect(next.activity[0]?.description).toBe("Quote $4,850, Due Apr 9, 2026");
    expect(next.activity).toHaveLength(job.activity.length + 1);
  });

  it("asks before every change, and marks a send as destructive", async () => {
    const overdue = await ask("Which jobs are overdue?");
    expect(overdue.actions?.[0]?.risk).toBe("write");
    const email = await ask("Email the sites about delays");
    expect(email.actions?.[0]?.risk).toBe("destructive");
  });

  it("fails the first stock check so the retry has something to do", async () => {
    await expect(ask("Check parts stock")).rejects.toThrow("offline");
    expect((await ask("Check parts stock")).text).toContain("in stock");
  });
});
