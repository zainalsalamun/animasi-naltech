# DESIGN.md: Animasi · Naltech (`animasi.naltech.web.id`)

## Design Read
Reading this as: Product landing page and browser animation studio for Indonesian short-form video creators and small businesses, anchored directly to the official **Naltech (`naltech.ai` / `studio.naltech.web.id`) Deep Navy + Electric Blue + Sky Cyan** brand identity with Anti-Slop 3-zone editorial structure, dial **ENERGY 2 / RHYTHM 3 / MOTION 2**.

## Identity & Character (Owner Brand Direction — R-01, R-23, R-37)
- **Official Logo:** Uses the owner's official `naltech.ai` mark (`public/naltech-logo.jpg`) on Landing and `/studio`.
- **Brand Continuity:** Consistent with `https://studio.naltech.web.id` and the `naltech.ai` logo: crisp ice-white editorial landing ground (`#F5F8FC`) paired with deep Naltech navy ink (`#07111F`) and electric Naltech blue (`#0A58DE`), transitioning into the official Deep Navy Studio Desk (`#07111F` / `#0C1829`) on `/studio` so video colors pop accurately against a dark workspace (R-21).
- **Anti-Slop Guardrails Preserved:** Zero blurred neon glow orbs, zero glassmorphism spam, zero blueprint grids, zero eyebrow pills above H1, zero cookie-cutter 2x2 cards, zero fake statistics, zero em dashes (`R-02`), and 3-zone NLE studio layout (`Inspector Sub-Tabs + Monitor + Docked Proportional Timeline`).

## Typography (R-06)
- **Display (`Fraunces`):** Editorial optical-size serif giving headlines authority distinct from generic SaaS sans-only templates.
- **Body & UI (`Plus Jakarta Sans`):** Clean Indonesian-crafted geometric sans for crisp Indonesian labels and controls.
- **Timecode & Specs (`IBM Plex Mono`):** Functional video metadata (`1080x1920`, `30fps`, `00.0s / 10.5s`, voucher codes).

## Palette (WCAG AA Verified via `contrast-check.py` — R-25, R-29)
Core palette: Naltech Deep Navy + Cool Ice White + 1 Primary Electric Blue + Cyan Functional Highlight (derived directly from the official `naltech.ai` logo):
- **Landing (Crisp Editorial Light):**
  - Canvas: `#F5F8FC`
  - Alternate band: `#EBF1F8`
  - Surface: `#FFFFFF`
  - Primary ink: `#07111F` (`17.78:1` on `#F5F8FC`)
  - Secondary muted ink: `#44556B` (`7.15:1` on `#F5F8FC`, `7.62:1` on `#FFFFFF`)
  - Hairline rule: `#D4DFEC`
  - Brand Primary CTA: `#0A58DE` (`6.06:1` with `#FFFFFF`) / Blue text `#0950CC` (`6.50:1` on `#F5F8FC`)
- **Studio Workspace (Official Naltech Deep Navy Desk):**
  - Stage backdrop: `#07111F`
  - Tool panel: `#0C1829`
  - Raised card: `#122238`
  - Crisp hairline border: `#1E3554`
  - Primary ink: `#F1F5FA` (`17.30:1` on `#07111F`, `16.28:1` on `#0C1829`)
  - Secondary muted ink: `#9EB1C7` (`8.12:1` on `#0C1829`, `7.29:1` on `#122238`)
  - Primary Export Action: `#0A58DE` (`6.06:1` with `#FFFFFF`)
  - Functional Playhead / Cyan Highlight: `#38C8FF` (`8.29:1` on `#122238`, `9.23:1` focus ring on `#0C1829`)
