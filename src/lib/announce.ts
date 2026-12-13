import { db } from "./db";
import { emailConfigured, fromAs, normalizePhone, sendEmail, sendSms, smsConfigured, validEmail } from "./notify";
import { createToken, signInUrl } from "./signin";
import { getReports, getTenant, log } from "./store";
import { contextFor, recordSend, type Ctx, type Email } from "./sequences";
import { footer, inSendWindow, replyToFor } from "./reminders";
import { oneClickUrl } from "./unsubscribe";

type Row = Record<string, any>;
/** The key this announcement is recorded under, so nobody gets it twice. */
export const ANNOUNCE_KEY = "announce_screenshots";
/** Owner's instruction: direct Leverage IQ clients only, not operators' clients, until further notice. */
export const ANNOUNCE_TENANTS = ["tenant_default"];

/** The one-time note telling people they can upload their report as phone screenshots. */
export function announcementFor(x: Ctx): Email {
  const path = x.signed ? "/report" : "/start/sign";
  return {
    subject: `${x.first}, you can now upload your credit report from your phone`,
    body: `Hi ${x.first},

Quick update: you no longer need a PDF to get started. You can upload your credit report as screenshots, straight from your phone.

How it works:
1. Open your 3-bureau credit report on your phone${x.monitorUrl ? " (don't have one yet? You can get your 3-bureau report and scores with a 7-day trial for $1: " + x.monitorUrl + ")" : ""}.
2. Take screenshots from top to bottom. Overlapping is fine.
3. Upload them all at once here: ${x.link(path)}

That's it. Within a few minutes you'll see every possible error we find on your report, with the law behind each one.
${x.signed ? "" : "\nYou'll finish signing your agreement first. It takes about a minute.\n"}
Why it's worth 10 minutes: accurate credit reports can mean better approval odds, lower interest rates and more options when you apply for a car, a home or business funding. Results depend on what's on your report, and nobody can promise a specific outcome.
${x.monitorUrl ? `\nAbout the trial: $1 covers the first 7 days. After that the service bills its regular monthly price unless you cancel with them before the trial ends. That fee goes to them, not us, and we may earn a commission when you sign up through our link.\n` : ""}
To come back any time: go to ${x.loginUrl} and enter this email address. There's no password; we send you a one-time sign-in link.`,
    sms: `${x.company}: ${x.first}, you can now upload your credit report as screenshots from your phone. Open your report, screenshot top to bottom, upload here: ${x.link(path)}`,
  };
}

/** Active clients who haven't uploaded a report, haven't turned messages off, and haven't had this note yet. */
export function announceAudience(): Row[] {
  const rows = db().prepare(
    `SELECT * FROM clients WHERE status = 'active' AND reminders_off = 0
       AND tenant_id IN (${ANNOUNCE_TENANTS.map(() => "?").join(",")})
       AND id NOT IN (SELECT client_id FROM sequence_sends WHERE seq = ?)`,
  ).all(...ANNOUNCE_TENANTS, ANNOUNCE_KEY) as Row[];
  return rows.filter((c) => !getReports(c.id).length && ((c.email && validEmail(c.email)) || (c.sms_opt_in_at && c.phone)));
}

export const announceSentCount = () =>
  (db().prepare("SELECT count(*) n FROM sequence_sends WHERE seq = ?").get(ANNOUNCE_KEY) as Row).n as number;

/** Sends the note to everyone in the audience. Safe to press twice: anyone already sent is skipped. */
export async function sendAnnouncement(nowMs = Date.now()) {
  const out = { eligible: 0, sent: 0, failed: 0, skipped: "" };
  if (!emailConfigured() && !smsConfigured()) return { ...out, skipped: "no email or text service" };
  const texts = inSendWindow(nowMs);
  const people = announceAudience();
  out.eligible = people.length;
  for (const c of people) {
    const company = getTenant(c.tenant_id);
    let token: string | null = null;
    const link = (p: string) => signInUrl(token ??= createToken(c.id, 72 * 60), p);
    const mail = announcementFor(contextFor(c, link));
    const channels: string[] = [];
    try {
      if (emailConfigured() && c.email && validEmail(c.email)) {
        await sendEmail(c.email, mail.subject, mail.body + footer(c, company), fromAs(company.name), { unsubscribeUrl: oneClickUrl(c.id), replyTo: replyToFor(company) });
        channels.push("email");
      }
      const phone = texts && mail.sms && c.sms_opt_in_at && c.phone ? normalizePhone(c.phone) : null;
      if (smsConfigured() && phone) {
        // A failed text must not undo a sent email, or the next press would email them again.
        try { await sendSms(phone, `${mail.sms} Reply STOP to opt out.`); channels.push("text"); }
        catch (e) { if (!channels.length) throw e; }
      }
      if (!channels.length) continue;
      recordSend(c.id, ANNOUNCE_KEY, 0, new Date(nowMs).toISOString());
      log(c.id, "system", "announcement_sent", { key: ANNOUNCE_KEY, channels });
      out.sent++;
    } catch (e) {
      log(c.id, "system", "announcement_failed", { key: ANNOUNCE_KEY, error: String((e as Error).message).slice(0, 200) });
      out.failed++;
    }
  }
  return out;
}
