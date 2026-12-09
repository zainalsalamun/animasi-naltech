import type { BrandKit, CartoonSpeaker, CutawayProp, Expression, PodcastBeat, PodcastProject } from "../types";

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function easeOutBack(t: number) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp01(t);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | number[]
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawProp(ctx: CanvasRenderingContext2D, prop: CutawayProp, cx: number, cy: number, scale: number, t: number) {
  if (prop === "none") return;
  ctx.save();
  ctx.translate(cx, cy + Math.sin(t * 4) * 6);
  ctx.scale(scale, scale);
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#18181B";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (prop === "clock8") {
    // Wall clock showing 08:00 AM
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(0, 0, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FEF3C7";
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
      ctx.lineTo(Math.cos(a) * 68, Math.sin(a) * 68);
      ctx.stroke();
    }
    // 8:00 hands
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -52);
    ctx.moveTo(0, 0);
    ctx.lineTo(-34, 20);
    ctx.stroke();
    ctx.fillStyle = "#EF4444";
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    // Label pill
    roundRect(ctx, -82, 102, 164, 38, 10);
    ctx.fillStyle = "#FACC15";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "#18181B";
    ctx.font = "900 21px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("08:00 PAGI", 0, 122);
  } else if (prop === "coffee") {
    // Iced coffee cup with straw
    ctx.fillStyle = "#18181B";
    ctx.beginPath();
    ctx.moveTo(10, -110);
    ctx.lineTo(26, -110);
    ctx.lineTo(14, -40);
    ctx.lineTo(-2, -40);
    ctx.closePath();
    ctx.fillStyle = "#EF4444";
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-62, -46);
    ctx.lineTo(62, -46);
    ctx.lineTo(48, 86);
    ctx.lineTo(-48, 86);
    ctx.closePath();
    ctx.fillStyle = "#B45309";
    ctx.fill();
    ctx.stroke();
    // Cream top
    roundRect(ctx, -68, -64, 136, 26, 12);
    ctx.fillStyle = "#FFFBEB";
    ctx.fill();
    ctx.stroke();
    // Label
    roundRect(ctx, -40, 2, 80, 34, 8);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#18181B";
    ctx.font = "900 20px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ES KOPI", 0, 20);
  } else if (prop === "broccoli") {
    // Plate with broccoli
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.ellipse(0, 48, 120, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#15803D";
    roundRect(ctx, -22, -6, 44, 52, 12);
    ctx.fill();
    ctx.stroke();
    for (const [bx, by, br] of [[-40, -28, 34], [0, -48, 38], [40, -28, 34], [-18, -14, 28], [20, -14, 28]]) {
      ctx.fillStyle = "#22C55E";
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (prop === "money") {
    // Cash stack
    for (let i = 2; i >= 0; i--) {
      roundRect(ctx, -96, -34 + i * 16, 192, 84, 14);
      ctx.fillStyle = i === 0 ? "#22C55E" : "#16A34A";
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#FEF08A";
    roundRect(ctx, -28, -34, 56, 84, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#18181B";
    ctx.font = "900 32px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Rp", 0, 10);
  } else if (prop === "laptop") {
    roundRect(ctx, -96, -68, 192, 118, 14);
    ctx.fillStyle = "#334155";
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -82, -54, 164, 90, 8);
    ctx.fillStyle = "#38BDF8";
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -118, 50, 236, 22, 10);
    ctx.fillStyle = "#94A3B8";
    ctx.fill();
    ctx.stroke();
  } else if (prop === "rocket") {
    ctx.fillStyle = "#EF4444";
    ctx.beginPath();
    ctx.moveTo(-42, 42);
    ctx.lineTo(-76, 74);
    ctx.lineTo(-42, 74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(42, 42);
    ctx.lineTo(76, 74);
    ctx.lineTo(42, 74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(0, -96);
    ctx.quadraticCurveTo(54, -40, 44, 64);
    ctx.lineTo(-44, 64);
    ctx.quadraticCurveTo(-54, -40, 0, -96);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#38BDF8";
    ctx.beginPath();
    ctx.arc(0, -12, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#F59E0B";
    ctx.beginPath();
    ctx.moveTo(-22, 64);
    ctx.lineTo(0, 106 + Math.sin(t * 25) * 10);
    ctx.lineTo(22, 64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawSpeaker(
  ctx: CanvasRenderingContext2D,
  sp: CartoonSpeaker,
  cx: number,
  baseY: number,
  expr: Expression,
  isTalking: boolean,
  mouthOpen: number, // 0..1
  t: number
) {
  ctx.save();
  const bounce = isTalking ? Math.abs(Math.sin(t * 11)) * 10 : Math.sin(t * 2.2) * 3;
  const tilt = isTalking ? Math.sin(t * 7) * 0.035 : 0;
  ctx.translate(cx, baseY - bounce);
  ctx.rotate(tilt);

  ctx.strokeStyle = "#18181B";
  ctx.lineWidth = 7;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Shoulders / Torso
  roundRect(ctx, -96, 18, 192, 165, 52);
  ctx.fillStyle = sp.shirtColor;
  ctx.fill();
  ctx.stroke();

  // Outfit details on torso (casual collar, hoodie strings, or suit & tie)
  const outfit = sp.outfit || "casual";
  if (outfit === "suit") {
    // White shirt V + crisp tie
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(-36, 16);
    ctx.lineTo(0, 88);
    ctx.lineTo(36, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#DC2626";
    ctx.beginPath();
    ctx.moveTo(-10, 26);
    ctx.lineTo(10, 26);
    ctx.lineTo(14, 78);
    ctx.lineTo(0, 96);
    ctx.lineTo(-14, 78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (outfit === "hoodie") {
    // Hoodie hood rim + drawstrings
    ctx.fillStyle = sp.shirtColor;
    ctx.beginPath();
    ctx.ellipse(0, 24, 58, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-18, 34);
    ctx.lineTo(-22, 82);
    ctx.moveTo(18, 34);
    ctx.lineTo(22, 82);
    ctx.stroke();
    ctx.strokeStyle = "#18181B";
    ctx.lineWidth = 7;
  } else {
    // Collar highlight
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(-28, 18);
    ctx.lineTo(0, 52);
    ctx.lineTo(28, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Ponytail back hair if ponytail
  if (sp.hairStyle === "ponytail") {
    ctx.fillStyle = sp.hairColor;
    ctx.beginPath();
    ctx.ellipse(94, -96, 32, 58, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Hijab back drape if hijab
  if (sp.hairStyle === "hijab") {
    ctx.fillStyle = sp.hairColor;
    ctx.beginPath();
    ctx.ellipse(0, -56, 114, 126, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head (bean-head cartoon card)
  roundRect(ctx, -84, -172, 168, 194, 78);
  ctx.fillStyle = sp.skinColor;
  ctx.fill();
  ctx.stroke();

  // Hair styles & headgear
  if (sp.hairStyle === "classic" || sp.hairStyle === "ponytail") {
    ctx.fillStyle = sp.hairColor;
    ctx.beginPath();
    ctx.moveTo(-84, -96);
    ctx.bezierCurveTo(-84, -190, 84, -190, 84, -96);
    ctx.quadraticCurveTo(0, -130, -84, -96);
    ctx.fill();
    ctx.stroke();
  } else if (sp.hairStyle === "spiky") {
    ctx.fillStyle = sp.hairColor;
    ctx.beginPath();
    ctx.moveTo(-84, -104);
    ctx.lineTo(-68, -174);
    ctx.lineTo(-32, -150);
    ctx.lineTo(0, -194);
    ctx.lineTo(32, -150);
    ctx.lineTo(68, -176);
    ctx.lineTo(84, -104);
    ctx.quadraticCurveTo(0, -132, -84, -104);
    ctx.fill();
    ctx.stroke();
  } else if (sp.hairStyle === "cap") {
    ctx.fillStyle = sp.hairColor;
    ctx.beginPath();
    ctx.arc(0, -112, 86, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -96, -120, 192, 24, 12);
    ctx.fillStyle = "#FACC15";
    ctx.fill();
    ctx.stroke();
  } else if (sp.hairStyle === "bob") {
    ctx.fillStyle = sp.hairColor;
    ctx.beginPath();
    ctx.moveTo(-94, -18);
    ctx.quadraticCurveTo(-104, -184, 0, -184);
    ctx.quadraticCurveTo(104, -184, 94, -18);
    ctx.lineTo(74, -22);
    ctx.quadraticCurveTo(80, -124, 0, -126);
    ctx.quadraticCurveTo(-80, -124, -74, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (sp.hairStyle === "peci") {
    // Classic Indonesian Peci / Songkok
    ctx.fillStyle = sp.hairColor;
    roundRect(ctx, -74, -196, 148, 72, [20, 20, 8, 8]);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-58, -138);
    ctx.lineTo(58, -138);
    ctx.stroke();
    ctx.strokeStyle = "#18181B";
    ctx.lineWidth = 7;
  } else if (sp.hairStyle === "curly") {
    // Bouncy curly puffs
    ctx.fillStyle = sp.hairColor;
    const puffs = [
      [-68, -128, 34],
      [-38, -162, 38],
      [0, -172, 40],
      [38, -162, 38],
      [68, -128, 34],
    ];
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (sp.hairStyle === "bald") {
    // Subtle cartoon shine arc on head
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(-30, -134, 24, Math.PI * 1.15, Math.PI * 1.65);
    ctx.stroke();
    ctx.strokeStyle = "#18181B";
    ctx.lineWidth = 7;
  }

  // Podcast Headphones (if enabled)
  if (sp.headset) {
    ctx.strokeStyle = "#18181B";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(0, -96, 98, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.fillStyle = "#0A58DE";
    roundRect(ctx, -108, -104, 28, 60, 12);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 80, -104, 28, 60, 12);
    ctx.fill();
    ctx.stroke();
  }

  // Cheeks
  ctx.fillStyle = "rgba(244, 63, 94, 0.25)";
  ctx.beginPath();
  ctx.ellipse(-46, -42, 16, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(46, -42, 16, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes & Brows by expression
  const drawEye = (ex: number, ey: number) => {
    if (expr === "laugh" || expr === "proud") {
      ctx.beginPath();
      ctx.arc(ex, ey + 4, 14, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (expr === "shock") {
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(ex, ey, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#18181B";
      ctx.beginPath();
      ctx.arc(ex, ey, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "#18181B";
      ctx.beginPath();
      ctx.arc(ex, ey, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(ex - 3, ey - 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawEye(-32, -74);
  drawEye(32, -74);

  // Eyebrows
  ctx.lineWidth = 6;
  if (expr === "angry") {
    ctx.beginPath();
    ctx.moveTo(-48, -104);
    ctx.lineTo(-16, -92);
    ctx.moveTo(48, -104);
    ctx.lineTo(16, -92);
    ctx.stroke();
  } else if (expr === "shock" || expr === "sweat") {
    ctx.beginPath();
    ctx.arc(-32, -102, 16, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(32, -102, 16, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (expr === "smirk") {
    ctx.beginPath();
    ctx.moveTo(-46, -96);
    ctx.lineTo(-18, -96);
    ctx.moveTo(18, -104);
    ctx.lineTo(48, -96);
    ctx.stroke();
  }

  // Sweat drop
  if (expr === "sweat") {
    ctx.fillStyle = "#38BDF8";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, -128);
    ctx.quadraticCurveTo(80, -96, 64, -90);
    ctx.quadraticCurveTo(48, -96, 64, -128);
    ctx.fill();
    ctx.stroke();
  }

  // Glasses
  if (sp.glasses) {
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#18181B";
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    roundRect(ctx, -60, -96, 52, 42, 12);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 8, -96, 52, 42, 12);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, -76);
    ctx.lineTo(8, -76);
    ctx.stroke();
  }

  // Optional mustache & chin beard
  if (sp.beard) {
    ctx.fillStyle = sp.hairColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-36, -34);
    ctx.quadraticCurveTo(-16, -48, 0, -38);
    ctx.quadraticCurveTo(16, -48, 36, -34);
    ctx.quadraticCurveTo(0, -28, -36, -34);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 12, 24, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Mouth with real-time Lip-Sync!
  ctx.lineWidth = 6;
  const openPx = isTalking ? Math.max(8, mouthOpen * 34) : expr === "laugh" ? 26 : expr === "shock" ? 22 : 0;
  if (openPx > 4) {
    ctx.fillStyle = "#EF4444";
    ctx.beginPath();
    if (expr === "shock") {
      ctx.ellipse(0, -24, 16, openPx * 0.72, 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(-28, -32);
      ctx.lineTo(28, -32);
      ctx.quadraticCurveTo(0, -32 + openPx * 1.65, -28, -32);
    }
    ctx.fill();
    ctx.stroke();
  } else if (expr === "angry") {
    ctx.beginPath();
    ctx.moveTo(-22, -20);
    ctx.quadraticCurveTo(0, -34, 22, -20);
    ctx.stroke();
  } else if (expr === "smirk") {
    ctx.beginPath();
    ctx.moveTo(-18, -24);
    ctx.quadraticCurveTo(8, -16, 26, -32);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-22, -28);
    ctx.quadraticCurveTo(0, -12, 22, -28);
    ctx.stroke();
  }

  ctx.restore();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function getPodcastTotalDuration(project: PodcastProject): number {
  return Math.max(
    2,
    project.beats.reduce((acc, b) => acc + Math.max(1, b.duration), 0)
  );
}

export function renderPodcastFrame(
  ctx: CanvasRenderingContext2D,
  project: PodcastProject,
  brand: BrandKit,
  timeSec: number,
  width: number,
  height: number,
  amplitudes30fps: number[] | null,
  showTrialWatermark: boolean
) {
  // Logical canvas 1080x1920 scaled smoothly to any preview/export resolution
  ctx.save();
  ctx.scale(width / 1080, height / 1920);

  // Determine active beat
  let elapsed = 0;
  let activeBeat: PodcastBeat = project.beats[0];
  let beatLocalT = 0;
  for (const b of project.beats) {
    if (timeSec < elapsed + b.duration) {
      activeBeat = b;
      beatLocalT = timeSec - elapsed;
      break;
    }
    elapsed += b.duration;
    activeBeat = b;
    beatLocalT = b.duration;
  }

  // Real audio amplitude or lively natural syllable envelope
  const frameIdx = Math.floor(timeSec * 30);
  let amp = 0;
  if (amplitudes30fps && amplitudes30fps.length > 0) {
    amp = amplitudes30fps[Math.min(amplitudes30fps.length - 1, Math.max(0, frameIdx))] ?? 0;
  } else {
    // Natural speech cadence bursts
    const burst = Math.sin(timeSec * 14.5) * 0.5 + 0.5;
    const pause = Math.sin(timeSec * 2.7) > -0.65 ? 1 : 0.1;
    amp = burst * pause * 0.85;
  }

  // Camera zoom per beat
  const zoomEase = clamp01(beatLocalT / 0.35);
  const zoom = 1 + ((activeBeat.zoom || 1.0) - 1) * zoomEase;

  ctx.save();
  ctx.translate(540, 860);
  ctx.scale(zoom, zoom);
  ctx.translate(-540, -860);

  // 1. Studio Wall Background (Warm acoustic slats)
  ctx.fillStyle = project.backdropColor || "#FEF3C7";
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.fillStyle = "rgba(180, 83, 9, 0.08)";
  for (let x = 40; x < 1080; x += 64) {
    ctx.fillRect(x, 0, 26, 1220);
  }

  // Framed comic cutaway poster / prop above speakers
  const propScale = easeOutBack(beatLocalT / 0.45);
  if (activeBeat.cutaway !== "none") {
    drawProp(ctx, activeBeat.cutaway, 540, 560, 1.25 * propScale, timeSec);
  }

  // Comic Speech Bubble
  if (activeBeat.bubble.trim()) {
    const bubScale = easeOutBack(beatLocalT / 0.35);
    const bx = activeBeat.speaker === "B" ? 680 : 400;
    const by = activeBeat.cutaway !== "none" ? 345 : 520;
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(bubScale, bubScale);
    ctx.font = "900 40px 'Plus Jakarta Sans', sans-serif";
    const tw = Math.min(620, Math.max(220, ctx.measureText(activeBeat.bubble.toUpperCase()).width + 76));
    roundRect(ctx, -tw / 2, -48, tw, 96, 26);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#18181B";
    ctx.stroke();
    ctx.fillStyle = "#EA580C";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(activeBeat.bubble.toUpperCase(), 0, 2, tw - 40);
    ctx.restore();
  }

  // 2. Two Cartoon Speakers
  const talkA = activeBeat.speaker === "A" || activeBeat.speaker === "both";
  const talkB = activeBeat.speaker === "B" || activeBeat.speaker === "both";
  drawSpeaker(ctx, project.speakerA, 305, 1060, activeBeat.expressionA, talkA, amp, timeSec);
  drawSpeaker(ctx, project.speakerB, 775, 1060, activeBeat.expressionB, talkB, amp, timeSec + 0.3);

  // 3. Podcast Desk + Microphones
  ctx.fillStyle = project.deskColor || "#78350F";
  ctx.fillRect(0, 1140, 1080, 780);
  ctx.fillStyle = "#18181B";
  ctx.fillRect(0, 1136, 1080, 10);

  // Two Studio Mics on desk
  for (const [mx, dir] of [[420, -1], [660, 1]] as const) {
    ctx.strokeStyle = "#18181B";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(mx, 1142);
    ctx.lineTo(mx + dir * 24, 1056);
    ctx.stroke();
    roundRect(ctx, mx + dir * 24 - 18, 1002, 36, 58, 18);
    ctx.fillStyle = "#27272A";
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.stroke();
  }

  ctx.restore(); // end zoom transform

  // 4. Top Safe-Zone Header (Audio Attribution Pill with vector mic mark, no raw emoji)
  if (project.sourceAttribution.trim()) {
    ctx.font = "800 25px 'Plus Jakarta Sans', sans-serif";
    const sw = ctx.measureText(project.sourceAttribution).width + 78;
    const pillWidth = Math.min(540, sw);
    roundRect(ctx, 64, 148, pillWidth, 52, 12);
    ctx.fillStyle = "rgba(24, 22, 20, 0.9)";
    ctx.fill();
    // Crisp vector studio mic emblem
    ctx.strokeStyle = "#F2C14E";
    ctx.fillStyle = "#F2C14E";
    ctx.lineWidth = 3;
    roundRect(ctx, 84, 162, 11, 16, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(89.5, 174, 9.5, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(89.5, 183.5);
    ctx.lineTo(89.5, 189);
    ctx.moveTo(83.5, 189);
    ctx.lineTo(95.5, 189);
    ctx.stroke();

    ctx.fillStyle = "#F5F0E8";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(project.sourceAttribution, 112, 175, pillWidth - 64);
  }

  // 5. Lower Caption Safe-Zone Panel (avoids TikTok/Reels bottom 340px & right 150px!)
  roundRect(ctx, 56, 1210, 968, 330, 28);
  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = brand.accentColor || "#FACC15";
  ctx.stroke();

  // Active Speaker Pill
  const speakerLabel =
    activeBeat.speaker === "A"
      ? project.speakerA.name
      : activeBeat.speaker === "B"
      ? project.speakerB.name
      : `${project.speakerA.name} & ${project.speakerB.name}`;
  ctx.font = "900 24px 'Plus Jakarta Sans', sans-serif";
  const pillW = ctx.measureText(speakerLabel.toUpperCase()).width + 48;
  roundRect(ctx, 540 - pillW / 2, 1184, pillW, 48, 999);
  ctx.fillStyle = brand.accentColor || "#FACC15";
  ctx.fill();
  ctx.fillStyle = "#0F172A";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(speakerLabel.toUpperCase(), 540, 1209);

  // Word-by-word active caption highlight
  ctx.font = "800 44px 'Plus Jakarta Sans', sans-serif";
  const lines = wrapText(ctx, activeBeat.text, 870).slice(0, 4);
  const allWords = lines.join(" ").split(/\s+/);
  const activeWordIdx = Math.min(
    allWords.length - 1,
    Math.floor(clamp01(beatLocalT / Math.max(0.5, activeBeat.duration * 0.92)) * allWords.length)
  );

  let wordCounter = 0;
  const lineHeight = 58;
  const startY = 1380 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, lIdx) => {
    const lw = line.split(/\s+/);
    const totalW = ctx.measureText(line).width;
    let curX = 540 - totalW / 2;
    const y = startY + lIdx * lineHeight;
    ctx.textAlign = "left";
    lw.forEach((w) => {
      const isActive = wordCounter === activeWordIdx;
      ctx.fillStyle = isActive ? (brand.accentColor || "#FACC15") : "#FFFFFF";
      ctx.fillText(w, curX, y);
      curX += ctx.measureText(w + " ").width;
      wordCounter++;
    });
  });

  // Brand handle watermark
  if (brand.showHandle && brand.handle.trim()) {
    ctx.font = "800 26px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.textAlign = "center";
    ctx.fillText(brand.handle, 540, 1585);
  }

  // Trial preview badge (only on free trial)
  if (showTrialWatermark) {
    roundRect(ctx, 620, 148, 404, 48, 12);
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.fill();
    ctx.fillStyle = "#94A3B8";
    ctx.font = "700 21px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Preview · animasi.naltech.web.id", 822, 173);
  }

  ctx.restore();
}
