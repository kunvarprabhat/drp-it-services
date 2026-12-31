export type FestivalThemeKey =
  | "new_year"
  | "patriotic"
  | "harvest"
  | "holi"
  | "diwali"
  | "spiritual"
  | "eid"
  | "love"
  | "christian"
  | "children";

export interface FestivalThemeStyle {
  /** Confetti and firework particle colors */
  particles: string[];
  /** Overlay card gradient classes */
  cardGradient: string;
  /** Overlay card border color class */
  cardBorder: string;
  /** Ambient radial glow behind the overlay card */
  glow: string;
  /** Top ribbon background gradient classes */
  ribbonGradient: string;
  /** Top ribbon bottom border class */
  ribbonBorder: string;
  /** Eyebrow / pill badge classes */
  badgeClasses: string;
  /** Hero title gradient classes */
  titleGradient: string;
  /** Primary button gradient classes */
  buttonGradient: string;
  /** Countdown progress bar CSS gradient */
  progressGradient: string;
  /** Signature line text color class */
  signatureColor: string;
  /** Logo container shadow color */
  logoShadow: string;
}

export const FESTIVAL_THEMES: Record<FestivalThemeKey, FestivalThemeStyle> = {
  new_year: {
    particles: [
      "#fbbf24",
      "#f59e0b",
      "#fde68a",
      "#e8533d",
      "#3b8fd4",
      "#ffffff",
      "#34d399",
    ],
    cardGradient: "from-[#0f172a] via-[#131f3a] to-[#0b1224]",
    cardBorder: "border-amber-300/35",
    glow: "radial-gradient(circle at 50% 45%, rgba(251, 191, 36, 0.16) 0%, rgba(59, 143, 212, 0.1) 35%, transparent 68%)",
    ribbonGradient: "from-[#0f172a] via-[#1e293b] to-[#172554]",
    ribbonBorder: "border-amber-400/30",
    badgeClasses: "border-amber-300/40 bg-amber-400/15 text-amber-300",
    titleGradient: "from-[#fef3c7] via-[#fbbf24] to-[#f59e0b]",
    buttonGradient: "from-[#e8533d] to-[#f59e0b]",
    progressGradient:
      "linear-gradient(90deg, #fbbf24 0%, #e8533d 55%, #3b8fd4 100%)",
    signatureColor: "text-amber-200/80",
    logoShadow: "shadow-[0_8px_24px_rgba(251,191,36,0.2)]",
  },
  patriotic: {
    particles: ["#ff9933", "#ffffff", "#138808", "#3b8fd4", "#fbbf24"],
    cardGradient: "from-[#0f172a] via-[#152238] to-[#0d241c]",
    cardBorder: "border-orange-300/35",
    glow: "radial-gradient(circle at 50% 45%, rgba(255, 153, 51, 0.18) 0%, rgba(19, 136, 8, 0.14) 40%, transparent 70%)",
    ribbonGradient: "from-[#1a1f36] via-[#0f172a] to-[#0c2618]",
    ribbonBorder: "border-orange-400/30",
    badgeClasses: "border-orange-300/45 bg-orange-400/15 text-orange-200",
    titleGradient: "from-[#ff9933] via-[#ffffff] to-[#22c55e]",
    buttonGradient: "from-[#ff9933] via-[#e8533d] to-[#16a34a]",
    progressGradient:
      "linear-gradient(90deg, #ff9933 0%, #ffffff 50%, #138808 100%)",
    signatureColor: "text-emerald-200/85",
    logoShadow: "shadow-[0_8px_24px_rgba(255,153,51,0.22)]",
  },
  harvest: {
    particles: [
      "#f59e0b",
      "#fbbf24",
      "#ea580c",
      "#10b981",
      "#fef08a",
      "#ffffff",
    ],
    cardGradient: "from-[#231407] via-[#2d1a0a] to-[#0f2419]",
    cardBorder: "border-amber-400/40",
    glow: "radial-gradient(circle at 50% 45%, rgba(245, 158, 11, 0.2) 0%, rgba(16, 185, 129, 0.1) 42%, transparent 70%)",
    ribbonGradient: "from-[#2c1608] via-[#1f172a] to-[#0d261a]",
    ribbonBorder: "border-amber-400/35",
    badgeClasses: "border-amber-300/45 bg-amber-500/15 text-amber-200",
    titleGradient: "from-[#fef08a] via-[#fbbf24] to-[#f97316]",
    buttonGradient: "from-[#ea580c] to-[#f59e0b]",
    progressGradient:
      "linear-gradient(90deg, #f97316 0%, #fbbf24 55%, #10b981 100%)",
    signatureColor: "text-amber-200/85",
    logoShadow: "shadow-[0_8px_24px_rgba(245,158,11,0.24)]",
  },
  holi: {
    particles: [
      "#ec4899",
      "#a855f7",
      "#06b6d4",
      "#facc15",
      "#fb7185",
      "#4ade80",
      "#f97316",
    ],
    cardGradient: "from-[#241038] via-[#1c1336] to-[#0f2238]",
    cardBorder: "border-pink-300/40",
    glow: "radial-gradient(circle at 50% 45%, rgba(236, 72, 153, 0.22) 0%, rgba(6, 182, 212, 0.14) 40%, transparent 70%)",
    ribbonGradient: "from-[#3b0764] via-[#1e1b4b] to-[#083344]",
    ribbonBorder: "border-pink-400/35",
    badgeClasses: "border-pink-300/45 bg-pink-500/20 text-pink-200",
    titleGradient: "from-[#f472b6] via-[#facc15] to-[#38bdf8]",
    buttonGradient: "from-[#ec4899] via-[#a855f7] to-[#06b6d4]",
    progressGradient:
      "linear-gradient(90deg, #ec4899 0%, #facc15 35%, #4ade80 68%, #06b6d4 100%)",
    signatureColor: "text-pink-200/85",
    logoShadow: "shadow-[0_8px_24px_rgba(236,72,153,0.28)]",
  },
  diwali: {
    particles: [
      "#fbbf24",
      "#f59e0b",
      "#fb7185",
      "#fde68a",
      "#e8533d",
      "#c084fc",
      "#ffffff",
    ],
    cardGradient: "from-[#1e1033] via-[#241338] to-[#1a1126]",
    cardBorder: "border-amber-300/45",
    glow: "radial-gradient(circle at 50% 45%, rgba(251, 191, 36, 0.24) 0%, rgba(234, 88, 12, 0.14) 38%, transparent 70%)",
    ribbonGradient: "from-[#2e1065] via-[#1e1b4b] to-[#431407]",
    ribbonBorder: "border-amber-400/40",
    badgeClasses: "border-amber-300/50 bg-amber-400/20 text-amber-200",
    titleGradient: "from-[#fef9c3] via-[#fbbf24] to-[#ea580c]",
    buttonGradient: "from-[#f59e0b] via-[#e8533d] to-[#dc2626]",
    progressGradient:
      "linear-gradient(90deg, #fde047 0%, #f59e0b 50%, #e8533d 100%)",
    signatureColor: "text-amber-200/90",
    logoShadow: "shadow-[0_8px_28px_rgba(251,191,36,0.3)]",
  },
  spiritual: {
    particles: [
      "#fbbf24",
      "#fb923c",
      "#c4b5fd",
      "#fde68a",
      "#ffffff",
      "#38bdf8",
    ],
    cardGradient: "from-[#14142b] via-[#1d193d] to-[#111827]",
    cardBorder: "border-violet-300/35",
    glow: "radial-gradient(circle at 50% 45%, rgba(167, 139, 250, 0.18) 0%, rgba(251, 191, 36, 0.12) 40%, transparent 70%)",
    ribbonGradient: "from-[#1e1b4b] via-[#171732] to-[#2e1065]",
    ribbonBorder: "border-violet-400/30",
    badgeClasses: "border-amber-300/40 bg-amber-400/15 text-amber-200",
    titleGradient: "from-[#fde68a] via-[#f5d0fe] to-[#fbbf24]",
    buttonGradient: "from-[#7c3aed] to-[#f59e0b]",
    progressGradient:
      "linear-gradient(90deg, #a78bfa 0%, #fbbf24 55%, #fb923c 100%)",
    signatureColor: "text-violet-200/85",
    logoShadow: "shadow-[0_8px_24px_rgba(167,139,250,0.24)]",
  },
  eid: {
    particles: [
      "#10b981",
      "#34d399",
      "#fbbf24",
      "#fde68a",
      "#ffffff",
      "#14b8a6",
    ],
    cardGradient: "from-[#06211c] via-[#092b24] to-[#0b1f29]",
    cardBorder: "border-emerald-300/40",
    glow: "radial-gradient(circle at 50% 45%, rgba(16, 185, 129, 0.2) 0%, rgba(251, 191, 36, 0.12) 42%, transparent 70%)",
    ribbonGradient: "from-[#064e3b] via-[#0f292e] to-[#0f172a]",
    ribbonBorder: "border-emerald-400/35",
    badgeClasses: "border-emerald-300/45 bg-emerald-400/15 text-emerald-200",
    titleGradient: "from-[#fef08a] via-[#6ee7b7] to-[#fbbf24]",
    buttonGradient: "from-[#10b981] to-[#f59e0b]",
    progressGradient:
      "linear-gradient(90deg, #34d399 0%, #fbbf24 60%, #14b8a6 100%)",
    signatureColor: "text-emerald-200/85",
    logoShadow: "shadow-[0_8px_24px_rgba(16,185,129,0.24)]",
  },
  love: {
    particles: [
      "#fb7185",
      "#f43f5e",
      "#fda4af",
      "#fde68a",
      "#ffffff",
      "#ec4899",
    ],
    cardGradient: "from-[#2a0c18] via-[#2b1020] to-[#1a0d1b]",
    cardBorder: "border-rose-300/40",
    glow: "radial-gradient(circle at 50% 45%, rgba(244, 63, 94, 0.22) 0%, rgba(236, 72, 153, 0.12) 40%, transparent 70%)",
    ribbonGradient: "from-[#4c0519] via-[#2e1025] to-[#1f1224]",
    ribbonBorder: "border-rose-400/35",
    badgeClasses: "border-rose-300/45 bg-rose-500/20 text-rose-200",
    titleGradient: "from-[#fecdd3] via-[#fb7185] to-[#f43f5e]",
    buttonGradient: "from-[#f43f5e] to-[#ec4899]",
    progressGradient:
      "linear-gradient(90deg, #fb7185 0%, #f43f5e 55%, #fde68a 100%)",
    signatureColor: "text-rose-200/85",
    logoShadow: "shadow-[0_8px_24px_rgba(244,63,94,0.26)]",
  },
  christian: {
    particles: ["#ef4444", "#22c55e", "#fbbf24", "#ffffff", "#fde68a"],
    cardGradient: "from-[#0d2219] via-[#122620] to-[#261114]",
    cardBorder: "border-amber-300/40",
    glow: "radial-gradient(circle at 50% 45%, rgba(239, 68, 68, 0.18) 0%, rgba(34, 197, 94, 0.14) 40%, transparent 70%)",
    ribbonGradient: "from-[#14532d] via-[#142029] to-[#450a0a]",
    ribbonBorder: "border-amber-400/35",
    badgeClasses: "border-amber-300/45 bg-amber-400/15 text-amber-200",
    titleGradient: "from-[#fef08a] via-[#ffffff] to-[#fca5a5]",
    buttonGradient: "from-[#dc2626] to-[#16a34a]",
    progressGradient:
      "linear-gradient(90deg, #ef4444 0%, #fbbf24 50%, #22c55e 100%)",
    signatureColor: "text-amber-200/85",
    logoShadow: "shadow-[0_8px_24px_rgba(251,191,36,0.24)]",
  },
  children: {
    particles: [
      "#38bdf8",
      "#fbbf24",
      "#fb7185",
      "#4ade80",
      "#e8533d",
      "#ffffff",
    ],
    cardGradient: "from-[#0c2340] via-[#13294b] to-[#172554]",
    cardBorder: "border-sky-300/40",
    glow: "radial-gradient(circle at 50% 45%, rgba(56, 189, 248, 0.2) 0%, rgba(251, 191, 36, 0.14) 42%, transparent 70%)",
    ribbonGradient: "from-[#0c4a6e] via-[#1e293b] to-[#172554]",
    ribbonBorder: "border-sky-400/35",
    badgeClasses: "border-sky-300/45 bg-sky-400/15 text-sky-200",
    titleGradient: "from-[#fde047] via-[#7dd3fc] to-[#fb7185]",
    buttonGradient: "from-[#3b8fd4] to-[#e8533d]",
    progressGradient:
      "linear-gradient(90deg, #38bdf8 0%, #fbbf24 50%, #fb7185 100%)",
    signatureColor: "text-sky-200/85",
    logoShadow: "shadow-[0_8px_24px_rgba(56,189,248,0.24)]",
  },
};

export interface FestivalEntry {
  /** Exact date in YYYY-MM-DD format */
  date: string;
  /** Short badge label shown in top ribbon */
  badgeLabel: string;
  /** Uppercase eyebrow shown above the hero title */
  eyebrow: string;
  /** Main display title in the overlay card */
  title: string;
  /** Greeting message shown in the overlay card */
  message: string;
  /** Concise greeting line for the top ribbon */
  bannerText: string;
  /** Emoji shown on ribbon & Celebrate button */
  emoji: string;
  /** Visual color theme */
  theme: FestivalThemeKey;
  /** Whether to trigger full firework bursts alongside confetti */
  fireworks?: boolean;
}

export const FESTIVALS_2027: FestivalEntry[] = [
  // ── January 2027 (Jan 1 is handled by the original NewYearCelebration) ────
  {
    date: "2027-01-14",
    badgeLabel: "Happy Lohri!",
    eyebrow: "Festive Greetings",
    title: "Happy Lohri",
    message:
      "May the warmth of the bonfire bring happiness, prosperity, and fresh opportunities into your life.",
    bannerText: "Warmest wishes for a joyous and prosperous Lohri!",
    emoji: "🔥",
    theme: "harvest",
    fireworks: true,
  },
  {
    date: "2027-01-15",
    badgeLabel: "Makar Sankranti • Pongal",
    eyebrow: "Festival of Harvest",
    title: "Makar Sankranti",
    message:
      "Warm wishes on Makar Sankranti, Pongal, and Guru Gobind Singh Jayanti. May this season bring abundance and peace.",
    bannerText: "Happy Makar Sankranti, Pongal & Guru Gobind Singh Jayanti!",
    emoji: "🪁",
    theme: "harvest",
    fireworks: true,
  },
  {
    date: "2027-01-23",
    badgeLabel: "Parakram Diwas",
    eyebrow: "Remembering a Legend",
    title: "Netaji Jayanti",
    message:
      "Honoring the courage, vision, and indomitable spirit of Subhas Chandra Bose on his birth anniversary.",
    bannerText: "Paying tribute to Subhas Chandra Bose on Parakram Diwas.",
    emoji: "🇮🇳",
    theme: "patriotic",
  },
  {
    date: "2027-01-25",
    badgeLabel: "Sakat Chauth",
    eyebrow: "Auspicious Day",
    title: "Sakat Chauth",
    message:
      "May Lord Ganesha remove all obstacles and bless you and your family with peace, wisdom, and prosperity.",
    bannerText: "Blessed wishes on Sakat Chauth (Sankashti Chaturthi).",
    emoji: "🪔",
    theme: "spiritual",
  },
  {
    date: "2027-01-26",
    badgeLabel: "Happy Republic Day!",
    eyebrow: "26 January 2027",
    title: "Republic Day",
    message:
      "Celebrating the spirit of our Constitution, unity, and progress. Wishing every Indian a proud and happy Republic Day!",
    bannerText: "Proud wishes for a joyful & inspiring Republic Day!",
    emoji: "🇮🇳",
    theme: "patriotic",
    fireworks: true,
  },

  // ── February 2027 ──────────────────────────────────────────────────────────
  {
    date: "2027-02-06",
    badgeLabel: "Mauni Amavasya",
    eyebrow: "Sacred Observance",
    title: "Mauni Amavasya",
    message:
      "Wishing you inner calm, mindfulness, and divine blessings on the auspicious day of Mauni Amavasya.",
    bannerText: "Peaceful and blessed wishes on Mauni Amavasya.",
    emoji: "🙏",
    theme: "spiritual",
  },
  {
    date: "2027-02-11",
    badgeLabel: "Happy Vasant Panchami",
    eyebrow: "Saraswati Puja",
    title: "Vasant Panchami",
    message:
      "May Maa Saraswati bless you with knowledge, creativity, wisdom, and a bright new spring season.",
    bannerText: "Wishing you wisdom & joy on Vasant Panchami!",
    emoji: "🌼",
    theme: "harvest",
  },
  {
    date: "2027-02-14",
    badgeLabel: "Happy Valentine's Day",
    eyebrow: "Spread Love & Kindness",
    title: "Valentine's Day",
    message:
      "Celebrating love, appreciation, and the bonds that make every day meaningful. Warm wishes from all of us!",
    bannerText: "Wishing you a day full of love, warmth & smiles!",
    emoji: "❤️",
    theme: "love",
  },
  {
    date: "2027-02-19",
    badgeLabel: "Shivaji Maharaj Jayanti",
    eyebrow: "Honoring Bravery",
    title: "Shivaji Jayanti",
    message:
      "Remembering the courage, leadership, and vision of Chhatrapati Shivaji Maharaj on his birth anniversary.",
    bannerText: "Tributes to Chhatrapati Shivaji Maharaj on his Jayanti.",
    emoji: "🚩",
    theme: "patriotic",
  },
  {
    date: "2027-02-20",
    badgeLabel: "Guru Ravidas Jayanti",
    eyebrow: "Day of Devotion",
    title: "Guru Ravidas Jayanti",
    message:
      "May the timeless teachings of Guru Ravidas Ji inspire equality, compassion, and harmony in our lives.",
    bannerText: "Warm wishes on Guru Ravidas Jayanti.",
    emoji: "🙏",
    theme: "spiritual",
  },

  // ── March 2027 ─────────────────────────────────────────────────────────────
  {
    date: "2027-03-06",
    badgeLabel: "Har Har Mahadev",
    eyebrow: "Sacred Night",
    title: "Maha Shivaratri",
    message:
      "May Lord Shiva shower his blessings of strength, serenity, and wisdom upon you and your loved ones.",
    bannerText: "Wishing you peace & blessings on Maha Shivaratri!",
    emoji: "🕉️",
    theme: "spiritual",
    fireworks: true,
  },
  {
    date: "2027-03-10",
    badgeLabel: "Eid Mubarak • Phulera Dooj",
    eyebrow: "Joy & Harmony",
    title: "Eid-ul-Fitr",
    message:
      "Eid Mubarak! Also warm wishes on Phulera Dooj. May this auspicious day bring peace, joy, and togetherness.",
    bannerText: "Eid Mubarak & Happy Phulera Dooj to you and your family!",
    emoji: "🌙",
    theme: "eid",
    fireworks: true,
  },
  {
    date: "2027-03-21",
    badgeLabel: "Happy Holika Dahan",
    eyebrow: "Victory of Good",
    title: "Holika Dahan",
    message:
      "May the sacred fire of Holika Dahan burn away all negativity and brighten your path with joy and hope.",
    bannerText: "Warm wishes on the auspicious eve of Holika Dahan!",
    emoji: "🔥",
    theme: "holi",
  },
  {
    date: "2027-03-22",
    badgeLabel: "Happy Holi!",
    eyebrow: "Festival of Colors",
    title: "Happy Holi",
    message:
      "May your life be filled with vibrant colors, laughter, fresh energy, and lasting happiness. Happy Holi!",
    bannerText: "Wishing you a joyful, bright & colorful Holi!",
    emoji: "🎨",
    theme: "holi",
    fireworks: true,
  },
  {
    date: "2027-03-26",
    badgeLabel: "Good Friday",
    eyebrow: "Day of Reflection",
    title: "Good Friday",
    message:
      "Wishing you peace, grace, and quiet reflection on this solemn and meaningful Good Friday.",
    bannerText: "Sending wishes of peace and grace on Good Friday.",
    emoji: "✝️",
    theme: "christian",
  },
  {
    date: "2027-03-28",
    badgeLabel: "Happy Easter!",
    eyebrow: "Season of Hope",
    title: "Easter Sunday",
    message:
      "May Easter bring renewed hope, joy, and abundant blessings to you and your family.",
    bannerText: "Warm wishes for a bright and blessed Easter Sunday!",
    emoji: "🐣",
    theme: "christian",
  },
  {
    date: "2027-03-30",
    badgeLabel: "Sheetala Ashtami",
    eyebrow: "Basoda",
    title: "Sheetala Ashtami",
    message:
      "Praying for good health, well-being, and happiness for you and your family on Sheetala Ashtami (Basoda).",
    bannerText: "Wishing you good health & peace on Sheetala Ashtami.",
    emoji: "🙏",
    theme: "spiritual",
  },

  // ── April 2027 ─────────────────────────────────────────────────────────────
  {
    date: "2027-04-07",
    badgeLabel: "Navratri • Gudi Padwa • Ugadi",
    eyebrow: "New Beginnings",
    title: "Chaitra Navratri",
    message:
      "Happy Gudi Padwa, Ugadi, and Chaitra Navratri! May this auspicious beginning bring prosperity and success.",
    bannerText: "Happy Chaitra Navratri, Gudi Padwa & Ugadi!",
    emoji: "🪔",
    theme: "harvest",
    fireworks: true,
  },
  {
    date: "2027-04-14",
    badgeLabel: "Happy Baisakhi • Ambedkar Jayanti",
    eyebrow: "14 April 2027",
    title: "Happy Baisakhi",
    message:
      "Warm wishes on Baisakhi and respectful tributes to Dr. B.R. Ambedkar on his birth anniversary.",
    bannerText: "Happy Baisakhi & tributes on Dr. B.R. Ambedkar Jayanti!",
    emoji: "🌾",
    theme: "patriotic",
    fireworks: true,
  },
  {
    date: "2027-04-15",
    badgeLabel: "Happy Ram Navami",
    eyebrow: "Jai Shri Ram",
    title: "Ram Navami",
    message:
      "May Lord Rama bless your life with righteousness, courage, harmony, and endless happiness.",
    bannerText: "Warm wishes for a blessed & joyful Ram Navami!",
    emoji: "🪔",
    theme: "diwali",
    fireworks: true,
  },
  {
    date: "2027-04-19",
    badgeLabel: "Mahavir Jayanti",
    eyebrow: "Peace & Non-Violence",
    title: "Mahavir Jayanti",
    message:
      "May Lord Mahavir’s teachings of truth, compassion, and non-violence guide us toward harmony and peace.",
    bannerText: "Peaceful wishes on Mahavir Jayanti.",
    emoji: "🙏",
    theme: "spiritual",
  },
  {
    date: "2027-04-20",
    badgeLabel: "Happy Hanuman Jayanti",
    eyebrow: "Strength & Devotion",
    title: "Hanuman Jayanti",
    message:
      "May Lord Hanuman bless you with unwavering strength, courage, wisdom, and good health.",
    bannerText: "Wishing you strength & blessings on Hanuman Jayanti!",
    emoji: "🙏",
    theme: "diwali",
  },

  // ── May 2027 ───────────────────────────────────────────────────────────────
  {
    date: "2027-05-08",
    badgeLabel: "Parashurama Jayanti",
    eyebrow: "Auspicious Occasion",
    title: "Parashurama Jayanti",
    message:
      "Wishing you courage, righteousness, and wisdom on the auspicious day of Parashurama Jayanti.",
    bannerText: "Warm wishes on Parashurama Jayanti.",
    emoji: "🪔",
    theme: "spiritual",
  },
  {
    date: "2027-05-09",
    badgeLabel: "Happy Akshaya Tritiya",
    eyebrow: "Day of Prosperity",
    title: "Akshaya Tritiya",
    message:
      "May Akshaya Tritiya bring everlasting prosperity, success, and joy to all your endeavors.",
    bannerText: "Wishing you abundance & success on Akshaya Tritiya!",
    emoji: "✨",
    theme: "harvest",
    fireworks: true,
  },
  {
    date: "2027-05-17",
    badgeLabel: "Eid Mubarak",
    eyebrow: "Bakrid / Eid-ul-Adha",
    title: "Eid-ul-Adha",
    message:
      "Eid Mubarak! Wishing you and your loved ones peace, gratitude, and abundant blessings on Bakrid.",
    bannerText: "Warm wishes on Bakrid / Eid-ul-Adha. Eid Mubarak!",
    emoji: "🌙",
    theme: "eid",
    fireworks: true,
  },
  {
    date: "2027-05-20",
    badgeLabel: "Happy Buddha Purnima",
    eyebrow: "Peace & Enlightenment",
    title: "Buddha Purnima",
    message:
      "May the teachings of Lord Buddha illuminate your path with peace, compassion, and mindfulness.",
    bannerText: "Peaceful & blessed wishes on Buddha Purnima.",
    emoji: "🪷",
    theme: "spiritual",
  },

  // ── June 2027 ──────────────────────────────────────────────────────────────
  {
    date: "2027-06-04",
    badgeLabel: "Vat Savitri Vrat",
    eyebrow: "Sacred Devotion",
    title: "Vat Savitri Vrat",
    message:
      "Wishing families lifelong harmony, good health, and blessings on Vat Savitri Vrat.",
    bannerText: "Warm and blessed wishes on Vat Savitri Vrat.",
    emoji: "🙏",
    theme: "spiritual",
  },
  {
    date: "2027-06-13",
    badgeLabel: "Ganga Dussehra",
    eyebrow: "Sacred Waters",
    title: "Ganga Dussehra",
    message:
      "May the sacred blessings of Maa Ganga bring purity, peace, and positivity into your life.",
    bannerText: "Warm wishes on the auspicious day of Ganga Dussehra.",
    emoji: "🪷",
    theme: "spiritual",
  },
  {
    date: "2027-06-14",
    badgeLabel: "Nirjala Ekadashi",
    eyebrow: "Auspicious Fast",
    title: "Nirjala Ekadashi",
    message:
      "Sending wishes of peace, discipline, and divine grace on the sacred occasion of Nirjala Ekadashi.",
    bannerText: "Blessed wishes on Nirjala Ekadashi.",
    emoji: "🙏",
    theme: "spiritual",
  },
  {
    date: "2027-06-16",
    badgeLabel: "Muharram",
    eyebrow: "Day of Reflection",
    title: "Muharram",
    message:
      "Remembering the values of peace, sacrifice, and resilience on Muharram.",
    bannerText: "Peaceful and respectful observances on Muharram.",
    emoji: "🌙",
    theme: "eid",
  },

  // ── July 2027 ──────────────────────────────────────────────────────────────
  {
    date: "2027-07-05",
    badgeLabel: "Jagannath Rath Yatra",
    eyebrow: "Jai Jagannath",
    title: "Rath Yatra",
    message:
      "May Lord Jagannath bless your journey with joy, good fortune, and boundless grace.",
    bannerText: "Jai Jagannath! Warm wishes on Rath Yatra.",
    emoji: "🚩",
    theme: "diwali",
    fireworks: true,
  },
  {
    date: "2027-07-18",
    badgeLabel: "Happy Guru Purnima",
    eyebrow: "Honoring Our Guides",
    title: "Guru Purnima",
    message:
      "Grateful to every mentor and teacher who lights the path of knowledge. Happy Guru Purnima!",
    bannerText: "Warm wishes & gratitude on Guru Purnima!",
    emoji: "🙏",
    theme: "spiritual",
  },

  // ── August 2027 ────────────────────────────────────────────────────────────
  {
    date: "2027-08-04",
    badgeLabel: "Happy Hariyali Teej",
    eyebrow: "Monsoon Celebration",
    title: "Hariyali Teej",
    message:
      "May this monsoon season bring greenery, joy, and lasting happiness to you and your loved ones.",
    bannerText: "Wishing you joy & prosperity on Hariyali Teej!",
    emoji: "🌿",
    theme: "harvest",
  },
  {
    date: "2027-08-06",
    badgeLabel: "Nag Panchami",
    eyebrow: "Auspicious Day",
    title: "Nag Panchami",
    message:
      "Wishing you peace, harmony with nature, and divine blessings on Nag Panchami.",
    bannerText: "Warm wishes on the auspicious day of Nag Panchami.",
    emoji: "🙏",
    theme: "spiritual",
  },
  {
    date: "2027-08-15",
    badgeLabel: "Independence Day • Eid-e-Milad",
    eyebrow: "15 August 2027",
    title: "Independence Day",
    message:
      "Happy Independence Day & warm wishes on Eid-e-Milad! Celebrating freedom, unity, and progress together.",
    bannerText: "Happy Independence Day & warm wishes on Eid-e-Milad!",
    emoji: "🇮🇳",
    theme: "patriotic",
    fireworks: true,
  },
  {
    date: "2027-08-17",
    badgeLabel: "Happy Raksha Bandhan",
    eyebrow: "Bond of Love",
    title: "Raksha Bandhan",
    message:
      "Celebrating the timeless bond of love, trust, and protection between siblings. Happy Raksha Bandhan!",
    bannerText: "Wishing you joy & togetherness on Raksha Bandhan!",
    emoji: "🎀",
    theme: "spiritual",
    fireworks: true,
  },
  {
    date: "2027-08-25",
    badgeLabel: "Happy Janmashtami",
    eyebrow: "Jai Shri Krishna",
    title: "Janmashtami",
    message:
      "May Lord Krishna fill your home with joy, wisdom, harmony, and divine grace. Happy Janmashtami!",
    bannerText: "Wishing you peace & joy on Krishna Janmashtami!",
    emoji: "🦚",
    theme: "spiritual",
    fireworks: true,
  },

  // ── September 2027 ─────────────────────────────────────────────────────────
  {
    date: "2027-09-04",
    badgeLabel: "Ganpati Bappa Morya",
    eyebrow: "Auspicious Beginning",
    title: "Ganesh Chaturthi",
    message:
      "May Lord Ganesha bless you with wisdom, success, and remove every obstacle from your path.",
    bannerText: "Ganpati Bappa Morya! Happy Ganesh Chaturthi!",
    emoji: "🙏",
    theme: "diwali",
    fireworks: true,
  },
  {
    date: "2027-09-12",
    badgeLabel: "Happy Onam!",
    eyebrow: "Harvest Festival",
    title: "Happy Onam",
    message:
      "Wishing you and your family a colorful, joyous, and prosperous Onam filled with happiness.",
    bannerText: "Warmest wishes for a joyous & prosperous Onam!",
    emoji: "🌼",
    theme: "harvest",
    fireworks: true,
  },
  {
    date: "2027-09-30",
    badgeLabel: "Sharad Navratri Begins",
    eyebrow: "Nine Sacred Nights",
    title: "Sharad Navratri",
    message:
      "May Maa Durga bless you with strength, positivity, and joy throughout the sacred days of Navratri.",
    bannerText: "Happy Sharad Navratri! Wishing you blessings & strength.",
    emoji: "🪔",
    theme: "diwali",
    fireworks: true,
  },

  // ── October 2027 ───────────────────────────────────────────────────────────
  {
    date: "2027-10-02",
    badgeLabel: "Gandhi Jayanti",
    eyebrow: "2 October 2027",
    title: "Gandhi Jayanti",
    message:
      "Remembering Mahatma Gandhi’s timeless values of truth, simplicity, and non-violence.",
    bannerText: "Paying tribute to Mahatma Gandhi on Gandhi Jayanti.",
    emoji: "🇮🇳",
    theme: "patriotic",
  },
  {
    date: "2027-10-09",
    badgeLabel: "Happy Dussehra!",
    eyebrow: "Vijayadashami",
    title: "Happy Dussehra",
    message:
      "Celebrating the triumph of good over evil. May Dussehra bring victory, growth, and positivity into your life!",
    bannerText: "Wishing you triumph & joy on Dussehra (Vijayadashami)!",
    emoji: "🏹",
    theme: "diwali",
    fireworks: true,
  },
  {
    date: "2027-10-18",
    badgeLabel: "Happy Karwa Chauth",
    eyebrow: "Bond of Devotion",
    title: "Karwa Chauth",
    message:
      "Wishing couples lifelong love, togetherness, good health, and happiness on Karwa Chauth.",
    bannerText: "Warm wishes for love & harmony on Karwa Chauth!",
    emoji: "🌙",
    theme: "love",
  },
  {
    date: "2027-10-27",
    badgeLabel: "Happy Dhanteras!",
    eyebrow: "Festival of Wealth",
    title: "Happy Dhanteras",
    message:
      "May this Dhanteras illuminate your life with health, wealth, prosperity, and lasting success.",
    bannerText: "Wishing you prosperity & good health on Dhanteras!",
    emoji: "🪙",
    theme: "diwali",
    fireworks: true,
  },
  {
    date: "2027-10-28",
    badgeLabel: "Happy Choti Diwali",
    eyebrow: "Naraka Chaturdashi",
    title: "Choti Diwali",
    message:
      "Warm wishes on Naraka Chaturdashi. May light triumph over darkness and fill your home with joy.",
    bannerText: "Wishing you brightness & joy on Choti Diwali!",
    emoji: "🪔",
    theme: "diwali",
    fireworks: true,
  },
  {
    date: "2027-10-29",
    badgeLabel: "Happy Diwali 2027!",
    eyebrow: "Festival of Lights",
    title: "Happy Diwali",
    message:
      "May the glow of diyas bring endless joy, prosperity, peace, and success to you and your loved ones.",
    bannerText: "Wishing you a sparkling, safe & prosperous Diwali!",
    emoji: "🪔",
    theme: "diwali",
    fireworks: true,
  },
  {
    date: "2027-10-30",
    badgeLabel: "Happy Govardhan Puja",
    eyebrow: "Gratitude & Abundance",
    title: "Govardhan Puja",
    message:
      "Wishing you abundance, harmony, and blessings on the auspicious occasion of Govardhan Puja.",
    bannerText: "Warm wishes for a blessed Govardhan Puja!",
    emoji: "🙏",
    theme: "diwali",
  },
  {
    date: "2027-10-31",
    badgeLabel: "Happy Bhai Dooj",
    eyebrow: "Bond of Siblings",
    title: "Bhai Dooj",
    message:
      "Celebrating the cherished bond between brothers and sisters with warmth, joy, and good wishes.",
    bannerText: "Wishing you joy & togetherness on Bhai Dooj!",
    emoji: "✨",
    theme: "diwali",
  },

  // ── November 2027 ──────────────────────────────────────────────────────────
  {
    date: "2027-11-04",
    badgeLabel: "Happy Chhath Puja",
    eyebrow: "Festival of Devotion",
    title: "Chhath Puja",
    message:
      "May Chhathi Maiya and Surya Dev bless you and your family with health, peace, and prosperity.",
    bannerText: "Warm wishes for a blessed & auspicious Chhath Puja!",
    emoji: "🌅",
    theme: "diwali",
    fireworks: true,
  },
  {
    date: "2027-11-14",
    badgeLabel: "Guru Nanak Jayanti • Children's Day",
    eyebrow: "14 November 2027",
    title: "Gurpurab",
    message:
      "Warm wishes on Guru Nanak Jayanti and Happy Children's Day! May kindness, wisdom, and joy always shine bright.",
    bannerText: "Happy Guru Nanak Jayanti & Children's Day!",
    emoji: "✨",
    theme: "children",
    fireworks: true,
  },

  // ── December 2027 ──────────────────────────────────────────────────────────
  {
    date: "2027-12-25",
    badgeLabel: "Merry Christmas!",
    eyebrow: "Season of Joy",
    title: "Merry Christmas",
    message:
      "Wishing you warmth, peace, laughter, and wonderful moments with loved ones this Christmas!",
    bannerText: "Merry Christmas! Wishing you joy, peace & cheer.",
    emoji: "🎄",
    theme: "christian",
    fireworks: true,
  },
];

const FESTIVAL_MAP = new Map<string, FestivalEntry>(
  FESTIVALS_2027.map((entry) => [entry.date, entry]),
);

export function formatDateKey(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function getTodayFestival(
  date: Date = new Date(),
): FestivalEntry | null {
  return FESTIVAL_MAP.get(formatDateKey(date)) ?? null;
}
