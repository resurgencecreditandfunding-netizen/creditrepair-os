import Anthropic from "@anthropic-ai/sdk";
import { parseReportFile } from "./ai";
import { db } from "./db";
import { log } from "./store";
import { CreditReport } from "./types";
import { validateReport } from "./validate";

type Row = Record<string, any>;

/**
 * Reads an uploaded credit report and records every attempt, so a failed upload is visible
 * in the client's activity log and on the Business page instead of disappearing.
 *   report_upload_attempt  logged before reading starts
 *   report_saved           logged by saveReport when it works
 *   report_upload_failed   logged with the reason when it doesn't
 * An attempt with neither of the last two means the request died part way (timeout or lost connection).
 */
export async function readUploadedReport(clientId: string, actor: string, upload: File): Promise<CreditReport> {
  const meta = { file: upload.name.slice(0, 120), type: upload.type || "unknown", kb: Math.round(upload.size / 1024) };
  log(clientId, actor, "report_upload_attempt", meta);
  const started = Date.now();
  try {
    return /\.json$/i.test(upload.name)
      ? validateReport(JSON.parse(await upload.text()))
      : await parseReportFile({ name: upload.name, type: upload.type, bytes: Buffer.from(await upload.arrayBuffer()) });
  } catch (e) {
    const raw = e instanceof Error ? e.message : String(e);
    const service = e instanceof Anthropic.APIError;
    log(clientId, actor, "report_upload_failed", { ...meta, seconds: Math.round((Date.now() - started) / 1000), error: raw.slice(0, 300) });
    console.error("[upload]", clientId, meta, e);
    void import("./notify").then((n) => n.uploadFailed(clientId, meta, raw)).catch(() => {});
    // Errors from the reading service are not meant for clients; our own messages already are.
    throw new Error(service
      ? "We couldn't read your report just now. Please try again in a few minutes. If it keeps happening, reply to any of our emails and we'll help you get it in."
      : raw);
  }
}

/** Upload attempts in the last `days` days, and the most recent failures, for the Business page. */
export function uploadStats(days = 30, nowMs = Date.now()) {
  const since = new Date(nowMs - days * 864e5).toISOString();
  const d = db();
  const n = (action: string) => (d.prepare("SELECT COUNT(*) n FROM audit_log WHERE action = ? AND at >= ?").get(action, since) as Row).n as number;
  const people = (d.prepare("SELECT COUNT(DISTINCT client_id) n FROM audit_log WHERE action = 'report_upload_attempt' AND at >= ?").get(since) as Row).n as number;
  const failures = (d.prepare(`SELECT a.at, a.detail, c.id, c.name FROM audit_log a JOIN clients c ON c.id = a.client_id
    WHERE a.action = 'report_upload_failed' AND a.at >= ? ORDER BY a.seq DESC LIMIT 10`).all(since) as Row[])
    .map((r) => ({ at: r.at as string, clientId: r.id as string, name: r.name as string, ...(JSON.parse(r.detail) as { file: string; type: string; kb: number; error: string }) }));
  return { attempts: n("report_upload_attempt"), saved: n("report_saved"), failed: n("report_upload_failed"), people, failures };
}
