import Anthropic from "@anthropic-ai/sdk";
import { IMAGE_TYPES, ImageType, parseReportFile, parseReportImages } from "./ai";
import { db } from "./db";
import { log } from "./store";
import { CreditReport } from "./types";
import { validateReport } from "./validate";

type Row = Record<string, any>;

export const MAX_IMAGES = 40;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024, MAX_IMAGES_TOTAL = 20 * 1024 * 1024;
const isImage = (f: File) => f.type.startsWith("image/") || /\.(png|jpe?g|webp|heic|heif|gif)$/i.test(f.name);

/** Checks screenshots before any reading starts, with a message the client can act on. */
export function checkImages(files: File[]): string | null {
  if (files.some((f) => /heic|heif/i.test(f.type) || /\.(heic|heif)$/i.test(f.name)))
    return "Those photos are in HEIC format, which can't be read. Take screenshots instead (press the side and volume-up buttons together), or change your camera to 'Most Compatible' in Settings > Camera > Formats.";
  if (files.some((f) => !(IMAGE_TYPES as readonly string[]).includes(f.type))) return "Screenshots must be PNG, JPG or WebP images.";
  if (files.length > MAX_IMAGES) return `That's ${files.length} screenshots. Upload up to ${MAX_IMAGES} at a time. If your report is longer, save it as a PDF instead.`;
  if (files.some((f) => f.size > MAX_IMAGE_BYTES)) return "One of those images is over 5 MB. Use screenshots rather than camera photos.";
  if (files.reduce((t, f) => t + f.size, 0) > MAX_IMAGES_TOTAL) return "Those screenshots are too large together (over 20 MB). Upload fewer at a time, or save the report as a PDF.";
  return null;
}

/**
 * Reads an uploaded credit report and records every attempt, so a failed upload is visible
 * in the client's activity log and on the Business page instead of disappearing.
 * Takes one PDF, saved web page or JSON file, or a set of screenshots.
 *   report_upload_attempt  logged before reading starts
 *   report_saved           logged by saveReport when it works
 *   report_upload_failed   logged with the reason when it doesn't
 * An attempt with neither of the last two means the request died part way (timeout or lost connection).
 */
export async function readUploadedReport(clientId: string, actor: string, input: File | File[]): Promise<CreditReport> {
  const files = (Array.isArray(input) ? input : [input]).filter((f) => f.size > 0);
  if (!files.length) throw new Error("Choose a file first.");
  const images = files.filter(isImage);
  const meta = {
    file: files[0].name.slice(0, 120) + (files.length > 1 ? ` +${files.length - 1} more` : ""),
    type: images.length ? `${images.length} image${images.length === 1 ? "" : "s"}` : files[0].type || "unknown",
    kb: Math.round(files.reduce((t, f) => t + f.size, 0) / 1024),
  };
  log(clientId, actor, "report_upload_attempt", meta);
  const started = Date.now();
  try {
    if (images.length && images.length !== files.length) throw new Error("Upload either screenshots or one report file (PDF), not both at once.");
    if (!images.length && files.length > 1) throw new Error("Upload one PDF at a time. If you have screenshots, you can select several of them together.");
    if (images.length) {
      const problem = checkImages(images);
      if (problem) throw new Error(problem);
      return await parseReportImages(await Promise.all(images.map(async (f) => ({ mime: f.type as ImageType, bytes: Buffer.from(await f.arrayBuffer()) }))));
    }
    const upload = files[0];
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
