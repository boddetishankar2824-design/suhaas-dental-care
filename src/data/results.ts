export const RESULT_CATEGORIES = [
  "All Results",
  "Teeth Whitening",
  "Dental Implants",
  "Orthodontics",
  "Smile Makeover",
  "Restorative Dentistry",
] as const;

export type ResultCategory = (typeof RESULT_CATEGORIES)[number];

export interface SmileResultItem {
  id: string;
  title: string;
  category: Exclude<ResultCategory, "All Results">;
  summary: string;
  beforeImage: string;
  beforeAlt: string;
  afterImage: string;
  afterAlt: string;
  defaultSliderPosition?: number;
}

export const SMILE_RESULTS_DATA: SmileResultItem[] = [
  {
    id: "whitening-preview",
    title: "Enamel Brightening Preview",
    category: "Teeth Whitening",
    summary:
      "Illustrative preview demonstrating gentle, uniform shade lifting while preserving natural tooth translucency.",
    beforeImage: "/images/result-whitening-before.webp",
    beforeAlt: "Illustrative preview before teeth whitening showing natural warm enamel shade",
    afterImage: "/images/result-whitening-after.webp",
    afterAlt: "Illustrative preview after teeth whitening showing bright balanced enamel tone",
    defaultSliderPosition: 50,
  },
  {
    id: "implant-preview",
    title: "Single Implant Crown Preview",
    category: "Dental Implants",
    summary:
      "Illustrative preview showing how a custom ceramic implant crown restores a natural arch profile and bite balance.",
    beforeImage: "/images/result-implants-before.webp",
    beforeAlt: "Illustrative preview before dental implant showing single missing tooth space",
    afterImage: "/images/result-implants-after.webp",
    afterAlt: "Illustrative preview after dental implant showing seamless ceramic crown",
    defaultSliderPosition: 50,
  },
  {
    id: "orthodontics-preview",
    title: "Clear Aligner Alignment Preview",
    category: "Orthodontics",
    summary:
      "Illustrative preview highlighting progressive alignment of mild crowding into an even, harmonious smile arc.",
    beforeImage: "/images/result-orthodontics-before.webp",
    beforeAlt: "Illustrative preview before orthodontic aligners showing mild front crowding",
    afterImage: "/images/result-orthodontics-after.webp",
    afterAlt: "Illustrative preview after orthodontic aligners showing aligned front teeth",
    defaultSliderPosition: 50,
  },
  {
    id: "smile-makeover-preview",
    title: "Porcelain Veneer Harmony Preview",
    category: "Smile Makeover",
    summary:
      "Illustrative preview illustrating refined incisal symmetry, balanced spacing, and natural surface texture.",
    beforeImage: "/images/result-makeover-before.webp",
    beforeAlt: "Illustrative preview before cosmetic smile makeover showing uneven edges and spacing",
    afterImage: "/images/result-makeover-after.webp",
    afterAlt: "Illustrative preview after cosmetic smile makeover showing balanced porcelain harmony",
    defaultSliderPosition: 50,
  },
  {
    id: "restorative-preview",
    title: "Ceramic Onlay Restoration Preview",
    category: "Restorative Dentistry",
    summary:
      "Illustrative preview depicting conservative porcelain restoration of worn enamel contours for lasting function.",
    beforeImage: "/images/result-restorative-before.webp",
    beforeAlt: "Illustrative preview before restorative dentistry showing worn molar cusp enamel",
    afterImage: "/images/result-restorative-after.webp",
    afterAlt: "Illustrative preview after restorative dentistry showing seamless ceramic contour",
    defaultSliderPosition: 50,
  },
];

export interface TransformationBenefit {
  id: string;
  title: string;
  description: string;
  icon: "sparkle" | "shield" | "compass";
}

export const TRANSFORMATION_BENEFITS: TransformationBenefit[] = [
  {
    id: "confidence",
    title: "Confidence",
    description:
      "Comfortable, natural-looking alignment and tone allow you to speak, laugh, and smile without hesitation.",
    icon: "sparkle",
  },
  {
    id: "oral-health",
    title: "Oral Health",
    description:
      "Balanced bite alignment and well-sealed restorations make daily hygiene easier and protect long-term tooth structure.",
    icon: "shield",
  },
  {
    id: "personalized-treatment",
    title: "Personalized Treatment",
    description:
      "Every treatment path is mapped around your facial proportions, comfort preferences, and realistic clinical goals.",
    icon: "compass",
  },
];
