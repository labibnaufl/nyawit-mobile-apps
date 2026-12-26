// Design tokens mirroring DESIGN.md (canonical source:
// apps/src/app/globals.css). Weights stay regular/medium per the
// prototype no-bold direction; hierarchy comes from size and color.
export const colors = {
  background: "#FFFFFF",
  foreground: "#0A0A0A",
  card: "#FFFFFF",
  border: "#D3DED3",
  muted: "#F4F4F5",
  mutedForeground: "#525252",
  brandStrong: "#007A00",
  brandPressed: "#006400",
  dangerBg: "#FFE7E4",
  dangerFg: "#932B2A",
  warningBg: "#FFF3DF",
  warningFg: "#724E00",
  successBg: "#DEF5E9",
  successFg: "#006941",
  accentBg: "#EEEBFF",
  accentFg: "#59419B",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 20,
  pill: 999,
} as const;

export const type = {
  pageTitle: { fontSize: 24, lineHeight: 32 },
  sectionTitle: { fontSize: 20, lineHeight: 28 },
  cardTitle: { fontSize: 17, lineHeight: 24 },
  body: { fontSize: 15, lineHeight: 23 },
  caption: { fontSize: 13, lineHeight: 20 },
  micro: { fontSize: 12, lineHeight: 17 },
  kpiValue: { fontSize: 28, lineHeight: 32 },
} as const;

export const fontFamily = {
  regular: "Poppins_400Regular",
  medium: "Poppins_500Medium",
} as const;
