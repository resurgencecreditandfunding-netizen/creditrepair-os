import { beforeAll, describe, expect, it } from "vitest";

process.env.DATABASE_PATH = ":memory:";
delete process.env.ANTHROPIC_API_KEY; delete process.env.ANTHROPIC_AUTH_TOKEN;
let store: typeof import("@/lib/store"), uploads: typeof import("@/lib/uploads"), journey: typeof import("@/lib/journey");
let id: string;
const person = { tenant: "default", name: "Jordan Lee", email: "jordan@example.com", phone: "", address: "1 Main St", city: "Columbus", state: "OH", zip: "43004", dob: "1988-04-12", ssnLast4: "1234", businessStage: "operating", fundingGoal: "" };
const file = (name: string, type: string, body: string) => new File([body], name, { type });
const actions = () => store.getLog(id).map((e) => e.action);

beforeAll(async () => {
  store = await import("@/lib/store"); uploads = await import("@/lib/uploads"); journey = await import("@/lib/journey");
  id = store.createClient(person);
});

describe("report uploads", () => {
  it("records a failed upload with the file and the reason", async () => {
    await expect(uploads.readUploadedReport(id, "consumer", file("report.pdf", "application/pdf", "%PDF-1.4"))).rejects.toThrow(/not switched on/);
    expect(actions().slice(0, 2)).toEqual(["report_upload_failed", "report_upload_attempt"]);
    const failed = JSON.parse(store.getLog(id)[0].detail);
    expect(failed).toMatchObject({ file: "report.pdf", type: "application/pdf", kb: 0 });
    expect(failed.error).toMatch(/not switched on/);
  });

  it("records a bad JSON file as a failure too", async () => {
    await expect(uploads.readUploadedReport(id, "consumer", file("report.json", "application/json", "{not json"))).rejects.toThrow();
    expect(actions()[0]).toBe("report_upload_failed");
  });

  it("shows attempts, failures and the client on the Business page", () => {
    const u = uploads.uploadStats();
    expect(u).toMatchObject({ attempts: 2, failed: 2, people: 1 });
    expect(u.failures[0]).toMatchObject({ clientId: id, name: "Jordan Lee", file: "report.json" });
  });
});

describe("the report step", () => {
  it("is not done just because the partner link was opened", () => {
    store.log(id, "consumer", "monitoring_link_opened", { service: "MyFreeScoreNow" });
    const step = journey.journey(store.getClient(id)!).steps.find((s) => s.key === "monitor")!;
    expect(step.status).not.toBe("done");
    expect(step.detail).toMatch(/You opened the report link on/);
  });
});
