import { beforeAll, describe, expect, it } from "vitest";

process.env.DATABASE_PATH = ":memory:";
process.env.RESEND_API_KEY = "test"; process.env.EMAIL_FROM = "Leverage IQ <hi@example.com>";
let store: typeof import("@/lib/store"), announce: typeof import("@/lib/announce"), seq: typeof import("@/lib/sequences");
const base = { tenant: "default", phone: "", address: "1 Main St", city: "Columbus", state: "OH", zip: "43004", dob: "1988-04-12", ssnLast4: "1234", businessStage: "operating", fundingGoal: "" };
const sent: any[] = [];

beforeAll(async () => {
  globalThis.fetch = (async (_u: any, init: any) => { sent.push(JSON.parse(init.body)); return new Response(JSON.stringify({ id: "x" }), { status: 200 }); }) as any;
  store = await import("@/lib/store"); announce = await import("@/lib/announce"); seq = await import("@/lib/sequences");
});

describe("screenshot announcement", () => {
  it("tells people how to upload from a phone, without promising results", () => {
    const m = announce.announcementFor({ ...seq.SAMPLE_CTX, signed: true });
    expect(m.subject).toMatch(/from your phone/);
    expect(m.body).toMatch(/screenshots from top to bottom/i);
    expect(m.body).toMatch(/\/report/);
    expect(m.body).toMatch(/nobody can promise/);
    expect(m.body).toMatch(/regular monthly price/);
    expect(announce.announcementFor(seq.SAMPLE_CTX).body).toMatch(/\/start\/sign/);
  });

  it("goes once to each direct client without a report, skipping opt-outs and operators' clients", async () => {
    const a = store.createClient({ ...base, name: "Ana Diaz", email: "ana@example.com" });
    const b = store.createClient({ ...base, name: "Ben Ross", email: "ben@example.com" });
    const { db } = await import("@/lib/db");
    db().prepare("UPDATE clients SET reminders_off = 1 WHERE id = ?").run(b);
    const o = store.createClient({ ...base, name: "Cara Operator", email: "cara@example.com" });
    db().prepare("UPDATE clients SET tenant_id = 'tenant_other' WHERE id = ?").run(o);
    const ids = announce.announceAudience().map((c) => c.id);
    expect(ids).toContain(a); expect(ids).not.toContain(b); expect(ids).not.toContain(o);
    const r = await announce.sendAnnouncement();
    expect(r.failed).toBe(0);
    expect(sent.some((m) => JSON.stringify(m.to).includes("ana@example.com"))).toBe(true);
    expect(sent.some((m) => JSON.stringify(m.to).includes("ben@example.com"))).toBe(false);
    expect(announce.announceAudience().map((c) => c.id)).not.toContain(a);
    const again = await announce.sendAnnouncement();
    expect(again.sent).toBe(0);
    expect(store.getLog(a).map((e) => e.action)).toContain("announcement_sent");
  });
});
