import type { BrandKit, Editorial3DProject, Editorial3DScene } from "../types";

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(x: number) {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

export function getEditorialTotalDuration(project: Editorial3DProject): number {
  return Math.max(
    3,
    project.scenes.reduce((acc, s) => acc + Math.max(2, s.duration), 0)
  );
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/);
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      out.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) out.push(line);
  return out;
}

/**
 * Editorial 3D Broadcast Desk Renderer (Anti-Slop)
 * Warm obsidian studio stage + architectural perspective floor + Fraunces/IBM Plex Mono typography.
 */
export function renderEditorial3DFrame(
  ctx: CanvasRenderingContext2D,
  project: Editorial3DProject,
  brand: BrandKit,
  timeSec: number,
  outWidth: number,
  outHeight: number,
  showTrialWatermark: boolean
) {
  const width = project.aspect === "16:9" ? 1920 : 1080;
  const height = project.aspect === "16:9" ? 1080 : 1920;
  ctx.save();
  ctx.scale(outWidth / width, outHeight / height);
  const isWide = width > height;

  let elapsed = 0;
  let scene: Editorial3DScene = project.scenes[0];
  let sceneIdx = 0;
  let localT = 0;
  for (let i = 0; i < project.scenes.length; i++) {
    const s = project.scenes[i];
    if (timeSec < elapsed + s.duration) {
      scene = s;
      sceneIdx = i;
      localT = timeSec - elapsed;
      break;
    }
    elapsed += s.duration;
    scene = s;
    sceneIdx = i;
    localT = s.duration;
  }

  const accent = scene.accent || "#0A58DE";
  const enter = easeOutCubic(localT / 0.6);

  // 1. Official Naltech Deep Navy Matte Architectural Backdrop (zero gradients)
  ctx.fillStyle = "#07111F";
  ctx.fillRect(0, 0, width, height);

  const horizonY = Math.round(height * (isWide ? 0.58 : 0.56));
  const vpX = width / 2 + Math.sin(timeSec * 0.65) * 26;

  // Solid subtle studio floor plane below horizon
  ctx.fillStyle = "#0B192C";
  ctx.fillRect(0, horizonY, width, height - horizonY);

  // 2. Subtle Architectural Perspective Floor Lines (Naltech steel-blue)
  ctx.save();
  ctx.strokeStyle = "rgba(158, 177, 199, 0.16)";
  ctx.lineWidth = 1.4;
  for (let i = -12; i <= 12; i++) {
    const bottomX = vpX + i * (width * 0.15);
    ctx.beginPath();
    ctx.moveTo(vpX + i * 16, horizonY);
    ctx.lineTo(bottomX, height);
    ctx.stroke();
  }
  const zOffset = (timeSec * 0.45) % 1;
  for (let d = 0; d < 10; d++) {
    const z = (d + zOffset) / 10;
    const y = horizonY + Math.pow(z, 2.15) * (height - horizonY);
    ctx.globalAlpha = z * 0.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle horizon architectural rail
  ctx.fillStyle = "rgba(217, 208, 193, 0.28)";
  ctx.fillRect(0, horizonY, width, 2);

  // 3. Central 3D Extruded Editorial Stage Object
  const stageCX = width / 2 + Math.sin(timeSec * 0.65) * 12;
  const stageCY = isWide ? height * 0.43 : height * 0.43;
  const floatY = Math.sin(timeSec * 1.8) * 5 + (1 - enter) * 70;

  ctx.save();
  ctx.globalAlpha = enter;
  ctx.translate(stageCX, stageCY + floatY);

  // Soft stage contact shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.52)";
  ctx.beginPath();
  ctx.ellipse(0, isWide ? 202 : 252, isWide ? 245 : 230, 32, 0, 0, Math.PI * 2);
  ctx.fill();

  const cardW = isWide ? 660 : 780;
  const cardH = isWide ? 360 : 460;

  if (scene.kind === "monolith") {
    // 3D Extruded Side Wall
    ctx.fillStyle = "#332E29";
    ctx.beginPath();
    ctx.roundRect(-cardW / 2 + 16, -cardH / 2 - 12, cardW, cardH, 10);
    ctx.fill();
    // Archival Paper Monolith Face
    ctx.fillStyle = "#F6F2EA";
    ctx.beginPath();
    ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 10);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#181614";
    ctx.stroke();

    // Top Accent Editorial Header Band
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(-cardW / 2, -cardH / 2, cardW, 74, [10, 10, 0, 0]);
    ctx.fill();
    ctx.fillStyle = "#FFFDF9";
    ctx.font = "600 24px 'IBM Plex Mono', monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(scene.kicker.toUpperCase(), -cardW / 2 + 34, -cardH / 2 + 38, cardW - 68);

    ctx.fillStyle = "#181614";
    ctx.font = `700 ${isWide ? 72 : 68}px 'Fraunces', Georgia, serif`;
    ctx.textAlign = "left";
    wrapLines(ctx, scene.title, cardW - 68).slice(0, 2).forEach((ln, i) => {
      ctx.fillText(ln, -cardW / 2 + 34, -22 + i * 76);
    });

    // Bottom detail plate
    ctx.fillStyle = "#181614";
    ctx.beginPath();
    ctx.roundRect(-cardW / 2 + 34, cardH / 2 - 90, cardW - 68, 60, 6);
    ctx.fill();
    ctx.fillStyle = "#F5F0E8";
    ctx.font = "600 25px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(scene.detail, -cardW / 2 + 54, cardH / 2 - 59, cardW - 108);
  } else if (scene.kind === "timeline") {
    // Vertical brass/accent spine + 2 clean editorial cards
    ctx.fillStyle = accent;
    ctx.fillRect(-cardW / 2 - 14, -cardH / 2, 8, cardH);

    const cards = [
      { y: -cardH / 2 + 12, tag: scene.kicker, text: scene.title },
      { y: 20, tag: scene.source, text: scene.detail },
    ];
    cards.forEach((c, idx) => {
      const ce = easeOutCubic((localT - idx * 0.22) / 0.55);
      ctx.save();
      ctx.globalAlpha = ce;
      ctx.beginPath();
      ctx.arc(-cardW / 2 - 10, c.y + 72, 12, 0, Math.PI * 2);
      ctx.fillStyle = "#F6F2EA";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = accent;
      ctx.stroke();

      ctx.beginPath();
      ctx.roundRect(-cardW / 2 + 24 + (1 - ce) * 32, c.y, cardW - 24, 152, 8);
      ctx.fillStyle = "#1F1C19";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#4A433B";
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.font = "600 20px 'IBM Plex Mono', monospace";
      ctx.textAlign = "left";
      ctx.fillText(c.tag.toUpperCase(), -cardW / 2 + 50, c.y + 34);
      ctx.fillStyle = "#F5F0E8";
      ctx.font = "700 28px 'Plus Jakarta Sans', sans-serif";
      wrapLines(ctx, c.text, cardW - 84).slice(0, 2).forEach((ln, li) => {
        ctx.fillText(ln, -cardW / 2 + 50, c.y + 74 + li * 36);
      });
      ctx.restore();
    });
  } else {
    // Compare 2-Block 3D Stage
    const bw = (cardW - 32) / 2;
    const drawBlock = (bx: number, topTag: string, heading: string, borderCol: string) => {
      ctx.fillStyle = "#0A0908";
      ctx.beginPath();
      ctx.roundRect(bx + 10, -cardH / 2 - 8, bw, cardH, 8);
      ctx.fill();
      ctx.fillStyle = "#1E1B18";
      ctx.beginPath();
      ctx.roundRect(bx, -cardH / 2, bw, cardH, 8);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = borderCol;
      ctx.stroke();

      ctx.fillStyle = borderCol;
      ctx.font = "600 21px 'IBM Plex Mono', monospace";
      ctx.textAlign = "left";
      ctx.fillText(topTag.toUpperCase(), bx + 28, -cardH / 2 + 50);
      ctx.fillStyle = "#F5F0E8";
      ctx.font = "700 32px 'Fraunces', Georgia, serif";
      wrapLines(ctx, heading, bw - 56).slice(0, 3).forEach((ln, li) => {
        ctx.fillText(ln, bx + 28, -24 + li * 44);
      });
    };
    drawBlock(-cardW / 2, scene.leftLabel || "BEFORE", scene.title, "#9C9284");
    drawBlock(16, scene.rightLabel || "AFTER", scene.detail, accent);
  }

  ctx.restore();

  // 4. Top-Left Broadcast Index Marker
  const topY = isWide ? 44 : 140;
  ctx.fillStyle = accent;
  ctx.fillRect(48, topY + 6, 8, 36);
  ctx.fillStyle = "#F5F0E8";
  ctx.font = "600 22px 'IBM Plex Mono', monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`0${sceneIdx + 1} / 0${project.scenes.length} · ${scene.kicker.toUpperCase()}`, 70, topY + 24, width - 260);

  // 5. Broadcast Lower-Third Caption Bar
  const capY = isWide ? height - 102 : height - 290;
  const capW = Math.min(width - 96, 1280);
  ctx.beginPath();
  ctx.roundRect(width / 2 - capW / 2, capY, capW, isWide ? 74 : 112, 8);
  ctx.fillStyle = "rgba(18, 16, 14, 0.94)";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#4A433B";
  ctx.stroke();

  ctx.fillStyle = "#F5F0E8";
  ctx.font = `700 ${isWide ? 29 : 33}px 'Plus Jakarta Sans', sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const capLines = wrapLines(ctx, scene.caption, capW - 56).slice(0, 2);
  capLines.forEach((ln, i) => {
    const cy = capY + (isWide ? 38 : 56) + (i - (capLines.length - 1) / 2) * 40;
    ctx.fillText(ln, width / 2, cy);
  });

  if (brand.showHandle && brand.handle.trim()) {
    ctx.fillStyle = "#B6AEA4";
    ctx.font = "600 22px 'IBM Plex Mono', monospace";
    ctx.textAlign = "right";
    ctx.fillText(brand.handle, width - 48, topY + 24);
  }
  if (showTrialWatermark) {
    ctx.fillStyle = "#9C9284";
    ctx.font = "500 19px 'IBM Plex Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText("Preview · animasi.naltech.web.id", width / 2, height - 20);
  }
  ctx.restore();
}
