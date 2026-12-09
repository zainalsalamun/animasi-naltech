import type { BrandKit, MotionProject } from "../types";

/**
 * Editorial Kinetic Motion Renderer (Anti-Slop)
 * - Zero blueprint background grids, zero neon radial glow orbs, zero endless pulse loops
 * - Uses Fraunces optical display serif + Plus Jakarta Sans + IBM Plex Mono
 * - Structural hairline rules and deliberate single-accent palettes
 */

const THEMES = {
  cream: {
    bg: "#F5F8FC",
    card: "#FFFFFF",
    border: "#D4DFEC",
    rule: "#07111F",
    ink: "#07111F",
    muted: "#44556B",
    accent: "#0A58DE",
    accentInk: "#FFFFFF",
    highlight: "#0A58DE",
  },
  midnight: {
    bg: "#07111F",
    card: "#0F2038",
    border: "#1E3554",
    rule: "#F1F5FA",
    ink: "#F1F5FA",
    muted: "#9EB1C7",
    accent: "#38C8FF",
    accentInk: "#07111F",
    highlight: "#38C8FF",
  },
  emerald: {
    bg: "#09211C",
    card: "#10322B",
    border: "#23574C",
    rule: "#ECF7F2",
    ink: "#ECF7F2",
    muted: "#A7C7BA",
    accent: "#38C8FF",
    accentInk: "#07111F",
    highlight: "#38C8FF",
  },
  cobalt: {
    bg: "#0B1D3A",
    card: "#122B54",
    border: "#284B82",
    rule: "#F5F8FC",
    ink: "#F5F8FC",
    muted: "#B2C6E0",
    accent: "#29C5FF",
    accentInk: "#07111F",
    highlight: "#29C5FF",
  },
};

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function easeOutExpo(x: number) {
  const t = clamp01(x);
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function easeOutCubic(x: number) {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function getMotionDimensions(aspect: MotionProject["aspect"]): { width: number; height: number } {
  if (aspect === "16:9") return { width: 1920, height: 1080 };
  if (aspect === "1:1") return { width: 1080, height: 1080 };
  return { width: 1080, height: 1920 };
}

export function renderMotionFrame(
  ctx: CanvasRenderingContext2D,
  project: MotionProject,
  brand: BrandKit,
  timeSec: number,
  outWidth: number,
  outHeight: number,
  showTrialWatermark: boolean
) {
  const { width, height } = getMotionDimensions(project.aspect);
  ctx.save();
  ctx.scale(outWidth / width, outHeight / height);

  const th = THEMES[project.theme];
  const isWide = width > height;
  const padX = Math.round(width * 0.085);
  const padY = isWide ? Math.round(height * 0.095) : Math.round(height * 0.11);
  const contentW = width - padX * 2;

  // 1. Clean Matte Editorial Ground + Subtle Frame Registration Margin
  ctx.fillStyle = th.bg;
  ctx.fillRect(0, 0, width, height);

  // Outer editorial hairline frame (draws smoothly on entrance)
  const frameE = easeOutCubic(timeSec / 0.5);
  ctx.strokeStyle = th.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(
    padX * 0.55,
    padY * 0.55,
    (width - padX * 1.1) * frameE + (width - padX * 1.1) * (1 - frameE),
    height - padY * 1.1
  );

  // 2. Top Editorial Kicker Line (hairline rule + mono label, zero pill badge!)
  const kickerE = easeOutExpo(timeSec / 0.55);
  const topLineY = padY + 26;
  ctx.save();
  ctx.globalAlpha = kickerE;
  ctx.fillStyle = th.accent;
  ctx.fillRect(padX, topLineY - 12, 42 * kickerE, 4);
  if (project.badge.trim()) {
    ctx.font = `600 ${isWide ? 22 : 24}px 'IBM Plex Mono', monospace`;
    ctx.fillStyle = th.muted;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(project.badge.toUpperCase(), padX + 58, topLineY - 10, contentW - 70);
  }
  ctx.restore();

  // 3. Editorial Display Headline (Fraunces optical serif, left-aligned for sharp hierarchy)
  const headE = easeOutExpo((timeSec - 0.12) / 0.65);
  const headSize = isWide ? 82 : project.aspect === "1:1" ? 66 : 78;
  ctx.save();
  ctx.globalAlpha = clamp01((timeSec - 0.08) / 0.3);
  ctx.font = `700 ${headSize}px 'Fraunces', Georgia, serif`;
  const hLines = wrapLines(ctx, project.headline, contentW);
  const hStartY = padY + (isWide ? 78 : 96) + (1 - headE) * 44;
  hLines.forEach((line, i) => {
    const y = hStartY + i * (headSize * 1.1);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    if (project.highlightWord && line.toLowerCase().includes(project.highlightWord.toLowerCase())) {
      ctx.fillStyle = th.highlight;
    } else {
      ctx.fillStyle = th.ink;
    }
    ctx.fillText(line, padX, y);
  });
  ctx.restore();

  // Structural hairline separator under headline
  const ruleY = hStartY + hLines.length * (headSize * 1.1) + 28;
  ctx.fillStyle = th.rule;
  ctx.fillRect(padX, ruleY, contentW * easeOutExpo((timeSec - 0.25) / 0.6), 2.5);

  const bodyTopY = ruleY + 42;

  // 4. Template-Specific Editorial Stage
  if (project.template === "hook") {
    const subE = easeOutExpo((timeSec - 0.45) / 0.65);
    ctx.save();
    ctx.globalAlpha = subE;
    ctx.font = `600 ${isWide ? 36 : 38}px 'Plus Jakarta Sans', sans-serif`;
    ctx.fillStyle = th.muted;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    const sLines = wrapLines(ctx, project.subline, contentW * 0.92);
    sLines.forEach((l, i) =>
      ctx.fillText(l, padX, bodyTopY + (1 - subE) * 28 + i * 54)
    );

    // Sharp editorial CTA block (no bouncy pulse)
    const ctaE = easeOutExpo((timeSec - 0.9) / 0.55);
    if (timeSec > 0.9) {
      const btnY = height - padY - 126 + (1 - ctaE) * 24;
      ctx.globalAlpha = ctaE;
      ctx.font = "800 32px 'Plus Jakarta Sans', sans-serif";
      const bw = Math.min(contentW, Math.max(360, ctx.measureText(project.ctaText).width + 84));
      ctx.beginPath();
      ctx.roundRect(padX, btnY, bw, 84, 10);
      ctx.fillStyle = th.accent;
      ctx.fill();
      ctx.fillStyle = th.accentInk;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(project.ctaText, padX + bw / 2, btnY + 43);
    }
    ctx.restore();
  } else if (project.template === "counter") {
    const prog = easeOutExpo((timeSec - 0.35) / 1.9);
    const val = Math.round(project.counterTarget * prog);
    const display = `${project.counterPrefix}${val.toLocaleString("id-ID")}${project.counterSuffix}`;
    const cardH = isWide ? 300 : 380;
    const cy = bodyTopY + Math.max(10, (height - bodyTopY - padY - cardH) * 0.35);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(padX, cy, contentW, cardH, 12);
    ctx.fillStyle = th.card;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = th.border;
    ctx.stroke();

    ctx.font = `800 ${isWide ? 142 : 122}px 'Fraunces', Georgia, serif`;
    ctx.fillStyle = th.accent;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(display, padX + 44, cy + cardH * 0.42, contentW - 88);

    ctx.font = "600 30px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = th.muted;
    const subLines = wrapLines(ctx, project.subline, contentW - 88).slice(0, 2);
    subLines.forEach((ln, i) => {
      ctx.fillText(ln, padX + 44, cy + cardH * 0.72 + i * 40);
    });
    ctx.restore();
  } else if (project.template === "bars") {
    const maxVal = Math.max(1, ...project.bars.map((b) => b.value));
    const availH = Math.min(560, height - bodyTopY - padY - 90);
    const rowGap = availH / Math.max(1, project.bars.length);

    project.bars.forEach((bar, i) => {
      const p = easeOutExpo((timeSec - 0.35 - i * 0.18) / 1.0);
      const ry = bodyTopY + i * rowGap + 12;

      ctx.font = "700 28px 'Plus Jakarta Sans', sans-serif";
      ctx.fillStyle = th.ink;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(bar.label, padX, ry);

      ctx.font = "600 26px 'IBM Plex Mono', monospace";
      ctx.textAlign = "right";
      ctx.fillStyle = th.accent;
      ctx.fillText(`${Math.round(bar.value * p)}`, padX + contentW, ry);

      const trackY = ry + 42;
      ctx.fillStyle = th.border;
      ctx.fillRect(padX, trackY, contentW, 24);

      const fillW = Math.max(8, (bar.value / maxVal) * contentW * p);
      ctx.fillStyle = bar.color;
      ctx.fillRect(padX, trackY, fillW, 24);
    });
  } else if (project.template === "compare") {
    const colW = (contentW - 36) / 2;
    const colH = Math.min(580, height - bodyTopY - padY - 80);
    const leftE = easeOutExpo((timeSec - 0.3) / 0.65);
    const rightE = easeOutExpo((timeSec - 0.65) / 0.65);

    // Left column (muted editorial ledger)
    ctx.save();
    ctx.globalAlpha = leftE;
    ctx.beginPath();
    ctx.roundRect(padX, bodyTopY + (1 - leftE) * 28, colW, colH, 10);
    ctx.fillStyle = th.card;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = th.border;
    ctx.stroke();

    ctx.fillStyle = th.muted;
    ctx.font = "600 22px 'IBM Plex Mono', monospace";
    ctx.textAlign = "left";
    ctx.fillText(project.compareLeftTitle.toUpperCase(), padX + 28, bodyTopY + 50);
    ctx.fillStyle = th.border;
    ctx.fillRect(padX + 28, bodyTopY + 72, colW - 56, 2);

    ctx.fillStyle = th.ink;
    ctx.font = "600 26px 'Plus Jakarta Sans', sans-serif";
    project.compareLeftItems.forEach((it, idx) => {
      wrapLines(ctx, `× ${it}`, colW - 56).forEach((ln, li) => {
        ctx.fillText(ln, padX + 28, bodyTopY + 114 + idx * 102 + li * 34);
      });
    });
    ctx.restore();

    // Right column (emphasized editorial box)
    ctx.save();
    ctx.globalAlpha = rightE;
    const rx = padX + colW + 36;
    ctx.beginPath();
    ctx.roundRect(rx, bodyTopY + (1 - rightE) * 28, colW, colH, 10);
    ctx.fillStyle = th.card;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = th.accent;
    ctx.stroke();

    ctx.fillStyle = th.accent;
    ctx.font = "600 22px 'IBM Plex Mono', monospace";
    ctx.textAlign = "left";
    ctx.fillText(project.compareRightTitle.toUpperCase(), rx + 28, bodyTopY + 50);
    ctx.fillStyle = th.accent;
    ctx.fillRect(rx + 28, bodyTopY + 72, colW - 56, 2.5);

    ctx.fillStyle = th.ink;
    ctx.font = "700 26px 'Plus Jakarta Sans', sans-serif";
    project.compareRightItems.forEach((it, idx) => {
      wrapLines(ctx, `✓ ${it}`, colW - 56).forEach((ln, li) => {
        ctx.fillText(ln, rx + 28, bodyTopY + 114 + idx * 102 + li * 34);
      });
    });
    ctx.restore();
  } else if (project.template === "steps") {
    const availH = height - bodyTopY - padY - 100;
    const rowH = Math.min(148, availH / Math.max(1, project.steps.length));
    project.steps.forEach((st, i) => {
      const e = easeOutExpo((timeSec - 0.3 - i * 0.28) / 0.55);
      if (timeSec < 0.3 + i * 0.28) return;
      const y = bodyTopY + i * rowH;
      ctx.save();
      ctx.globalAlpha = e;

      ctx.fillStyle = th.accent;
      ctx.font = "600 28px 'IBM Plex Mono', monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(`0${i + 1}`, padX, y + 18 + (1 - e) * 18);

      ctx.fillStyle = th.ink;
      ctx.font = "700 32px 'Plus Jakarta Sans', sans-serif";
      wrapLines(ctx, st, contentW - 84).slice(0, 2).forEach((ln, li) => {
        ctx.fillText(ln, padX + 76, y + 14 + (1 - e) * 18 + li * 42);
      });

      ctx.fillStyle = th.border;
      ctx.fillRect(padX, y + rowH - 12, contentW, 1.5);
      ctx.restore();
    });
  } else if (project.template === "promo") {
    const cardE = easeOutExpo((timeSec - 0.32) / 0.65);
    const cardH = isWide ? 330 : 410;
    const cy = bodyTopY + Math.max(12, (height - bodyTopY - padY - cardH) * 0.35);

    ctx.save();
    ctx.globalAlpha = cardE;
    ctx.translate(0, (1 - cardE) * 32);

    ctx.beginPath();
    ctx.roundRect(padX, cy, contentW, cardH, 12);
    ctx.fillStyle = th.card;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = th.rule;
    ctx.stroke();

    // Strike-through old price
    ctx.font = "600 34px 'IBM Plex Mono', monospace";
    ctx.fillStyle = th.muted;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(project.oldPrice, padX + 44, cy + 76);
    const ow = ctx.measureText(project.oldPrice).width;
    ctx.strokeStyle = th.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(padX + 40, cy + 76);
    ctx.lineTo(padX + 48 + ow, cy + 76);
    ctx.stroke();

    // Big serif price
    ctx.font = `800 ${isWide ? 114 : 102}px 'Fraunces', Georgia, serif`;
    ctx.fillStyle = th.ink;
    ctx.fillText(project.newPrice, padX + 44, cy + (isWide ? 168 : 186), contentW - 88);

    // Clean stationary CTA bar (zero endless pulse!)
    const ctaY = cy + cardH - 102;
    ctx.beginPath();
    ctx.roundRect(padX + 44, ctaY, Math.min(contentW - 88, 520), 68, 8);
    ctx.fillStyle = th.accent;
    ctx.fill();
    ctx.fillStyle = th.accentInk;
    ctx.font = "800 28px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(project.ctaText, padX + 44 + Math.min(contentW - 88, 520) / 2, ctaY + 35);
    ctx.restore();
  }

  // 5. Footer Brand Handle & Optional Trial Mark (stacked cleanly, zero overlap on 9:16)
  const footY = height - padY + 6;
  if (brand.showHandle && brand.handle.trim()) {
    ctx.font = "600 24px 'IBM Plex Mono', monospace";
    ctx.fillStyle = th.muted;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(brand.handle, padX, footY);
  }
  if (showTrialWatermark) {
    ctx.font = "500 19px 'IBM Plex Mono', monospace";
    ctx.fillStyle = th.muted;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText("Preview · animasi.naltech.web.id", width - padX, height - Math.round(padY * 0.28));
  }
  ctx.restore();
}
