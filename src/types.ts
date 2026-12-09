export type StudioTab = "podcast" | "motion" | "editorial3d";
export type AspectRatio = "9:16" | "16:9" | "1:1";
export type MusicVibe = "comedy" | "newsroom" | "lofi" | "dramatic" | "none";

export interface BrandKit {
  channelName: string;
  handle: string;
  primaryColor: string;
  accentColor: string;
  showHandle: boolean;
}

export interface LicenseState {
  tier: "trial" | "pro";
  trialsUsed: number;
  maxTrials: number;
  licenseCode: string | null;
  ownerEmail: string | null;
  activatedAt: string | null;
}

export type HairStyle =
  | "classic"
  | "spiky"
  | "cap"
  | "hijab"
  | "bob"
  | "peci"
  | "curly"
  | "ponytail"
  | "bald";

export type OutfitStyle = "casual" | "hoodie" | "suit";

export type Expression =
  | "neutral"
  | "happy"
  | "laugh"
  | "shock"
  | "sweat"
  | "angry"
  | "smirk"
  | "proud";
export type CutawayProp =
  | "none"
  | "clock8"
  | "coffee"
  | "broccoli"
  | "money"
  | "laptop"
  | "rocket";

export interface CartoonSpeaker {
  id: "A" | "B";
  name: string;
  skinColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  shirtColor: string;
  glasses: boolean;
  headset?: boolean;
  beard?: boolean;
  outfit?: OutfitStyle;
}

export interface PodcastBeat {
  id: string;
  speaker: "A" | "B" | "both";
  text: string;
  bubble: string;
  duration: number; // seconds
  expressionA: Expression;
  expressionB: Expression;
  cutaway: CutawayProp;
  zoom: number; // 1.0 - 1.15
}

export interface PodcastProject {
  title: string;
  sourceAttribution: string;
  backdropColor: string;
  deskColor: string;
  speakerA: CartoonSpeaker;
  speakerB: CartoonSpeaker;
  beats: PodcastBeat[];
  musicVibe: MusicVibe;
  musicVolume: number; // 0..1
  audioFileName: string | null;
}

export type MotionTemplate =
  | "hook"
  | "counter"
  | "bars"
  | "compare"
  | "steps"
  | "promo";

export interface MotionBarItem {
  label: string;
  value: number;
  color: string;
}

export interface MotionProject {
  template: MotionTemplate;
  aspect: AspectRatio;
  theme: "midnight" | "cream" | "emerald" | "cobalt";
  badge: string;
  headline: string;
  highlightWord: string;
  subline: string;
  ctaText: string;
  duration: number;
  counterTarget: number;
  counterPrefix: string;
  counterSuffix: string;
  compareLeftTitle: string;
  compareLeftItems: string[];
  compareRightTitle: string;
  compareRightItems: string[];
  bars: MotionBarItem[];
  steps: string[];
  oldPrice: string;
  newPrice: string;
  musicVibe: MusicVibe;
}

export type EditorialSceneKind = "monolith" | "timeline" | "architecture" | "compare";

export interface Editorial3DScene {
  id: string;
  kind: EditorialSceneKind;
  kicker: string;
  title: string;
  detail: string;
  caption: string;
  source: string;
  accent: string;
  duration: number;
  leftLabel?: string;
  rightLabel?: string;
}

export interface Editorial3DProject {
  aspect: "16:9" | "9:16";
  seriesTitle: string;
  scenes: Editorial3DScene[];
  musicVibe: MusicVibe;
}
