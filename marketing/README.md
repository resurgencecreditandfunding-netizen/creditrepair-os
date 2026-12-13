# Leverage IQ ad creatives

Everything here uses real screens from the platform with made-up sample data.

| File | Use |
|---|---|
| `statics/d2c-a-4x5.png` | Consumer feed ad, dark, product shot (1080×1350) |
| `statics/d2c-b-4x5.png` | Consumer feed ad, light, pain checklist (1080×1350) |
| `statics/d2c-a-9x16.png` | Consumer story / reel cover (1080×1920) |
| `statics/op-a-4x5.png` | Operator feed ad, white-label angle (1080×1350) |
| `statics/op-b-4x5.png` | Operator feed ad, tax professionals (1080×1350) |
| `statics/op-a-9x16.png` | Operator story (1080×1920) |
| `video/leverage-iq-overview-consumer-9x16.mp4` | Consumer product overview, 40 s, captions burned in, no audio |
| `video/leverage-iq-overview-operators-9x16.mp4` | **Retired.** Ends on the old $147/month price. Do not run it. |
| `video/leverage-iq-taxpro-demo-ad-9x16.mp4` | Tax-pro ad, 32 s, captions burned in, no audio. Sends viewers to the demo (`/demo`). Script below. |

The videos have no sound. Record the voiceover below to the timecodes (or generate it with an AI voice), then lay it under the video in CapCut, Canva or Premiere. The captions already carry the message for people watching muted.

---

## Voiceover scripts and ad copy

The spoken scripts (full read plus line-by-line timing and delivery notes) and the ad copy for every static ad are in [`voiceover-and-ad-copy.md`](voiceover-and-ad-copy.md).

---

## Tax-pro demo ad (32 s): voiceover to the timecodes

Point the ad at `https://leverageiq100.com/demo?utm_source=facebook&utm_medium=paid&utm_campaign=taxpro_demo&utm_content=motion`. No prices in the ad: the demo video sells the offer.

| Time | On screen | Voiceover |
|---|---|---|
| 0:00–0:04 | "You do their taxes." | You do their taxes. So why is someone else getting paid to fix their credit? |
| 0:04–0:08 | Client dashboard | Your client uploads their three-bureau credit report. |
| 0:08–0:12 | Audit findings | Leverage IQ finds the errors across all three bureaus. |
| 0:12–0:17 | Dispute letter | It writes law-based dispute letters, round by round. |
| 0:17–0:22 | Branded client view | All under your logo, with compliance built in. |
| 0:22–0:26 | Funding pipeline | Then it moves them toward business funding, with revenue share for you. |
| 0:26–0:32 | End card | Watch the full demo. Tap the link below. |

About 70 words: a calm, confident read fits without rushing.

**Ad copy.** Primary text: "Add credit repair and business funding to your tax practice, under your own brand. Watch the full demo." Headline: "See the platform in action." Button: Watch more.

**On-camera version (about 45 s), same link with `utm_content=camera`:**
> Tax pros. Your clients are about to get their refunds, and a lot of them are going to apply for business funding and get denied because of their credit. You already have their trust, their financials and their tax return. What you don't have is a way to fix the credit standing between them and that funding. So I built one, and it runs under your brand. Your client uploads their credit report. The platform audits all three bureaus and writes the dispute letters, in the right order, with the compliance paperwork built in. Your team never writes a letter. When their scores improve, they move into funding, and you share in it. I recorded the full demo so you can see exactly how it works. Tap the link and watch it.

## Ads, December 2026 (`ads-dec-2026/`)

Three concepts from the organic posts. Full copy, headlines and tracking links are in `AD-ANGLES.md`.

| Concept | A list reel | C screen recording | D static |
|---|---|---|---|
| 1 Fundable | `liq-ad-fundable_list-onclip-9x16.mp4` | `liq-ad-fundable_screen-9x16.mp4` | `liq-ad-1d-4x5.png` |
| 2 Collections | `liq-ad-collections_list-onclip-9x16.mp4` | `liq-ad-collections_screen-9x16.mp4` | `liq-ad-2d-4x5.png` |
| 3 One Path | `liq-ad-onepath_list-onclip-9x16.mp4` | `liq-ad-onepath_screen-9x16.mp4` | `liq-ad-3d-4x5.png` |
| 4 Don't pay monthly | `liq-ad-nomonthly_list-9x16.mp4` (clip to come) | `liq-ad-nomonthly_screen-9x16.mp4` | `liq-ad-4d-4x5.png` |

- `*_list-9x16.mp4` (no "onclip") are the same list reels on the plain brand background.
- The list reels have no audio. Add a track from Meta's Sound Collection before running them.
- B (on camera) is filmed separately. Scripts: `ON-CAMERA-SCRIPTS.md` (1B to 3B) and `CONCEPT-4.md` (4B, plus the Concept 4 copy and links).
- Source: `source/video.html` (`?spec=<name>`, `&bg=none` for a transparent overlay), `source/ads.html`, and the render scripts next to them.
