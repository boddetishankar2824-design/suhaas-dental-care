export const SERVICE_CATEGORIES = [
  "All Services",
  "General Dentistry",
  "Cosmetic Dentistry",
  "Dental Implants",
  "Orthodontics",
  "Restorative Care",
] as const;

export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export type ServiceIconKey =
  | "shield-check"
  | "sparkles"
  | "implant"
  | "sun"
  | "aligner"
  | "root-care";

export interface DentalServiceItem {
  id: string;
  title: string;
  category: Exclude<ServiceCategory, "All Services">;
  description: string;
  clinicalFocus: string;
  imageSrc: string;
  imageAlt: string;
  icon: ServiceIconKey;
}

export const SERVICES_DATA: DentalServiceItem[] = [
  {
    id: "dental-implants",
    title: "Dental Implants",
    category: "Dental Implants",
    description:
      "3D-guided implant placement and custom ceramic crowns engineered to restore natural chewing function and seamless aesthetics.",
    clinicalFocus:
      "Uses 3D imaging for accurate positioning, biocompatible titanium support, and natural enamel-toned restorations.",
    imageSrc: "/images/service-implants.webp",
    imageAlt: "3D titanium dental implant with white porcelain crown",
    icon: "implant",
  },
  {
    id: "cosmetic-dentistry",
    title: "Cosmetic Dentistry",
    category: "Cosmetic Dentistry",
    description:
      "Digital smile planning, ultra-thin porcelain veneers, and conservative bonding crafted for balanced, natural-looking harmony.",
    clinicalFocus:
      "Guided by facial proportions and shade matching so enhancements look authentic and feel effortless.",
    imageSrc: "/images/service-cosmetic.webp",
    imageAlt: "Natural luminous smile under soft cool-blue studio lighting",
    icon: "sparkles",
  },
  {
    id: "painless-dentistry",
    title: "Painless Dentistry",
    category: "Restorative Care",
    description:
      "Gentle, precision endodontic and root canal therapy focused on calming tooth discomfort and preserving your natural tooth structure.",
    clinicalFocus:
      "Performed with careful local comfort, magnification, and protective sealing to support long-term tooth stability.",
    imageSrc: "/images/service-root-canal.webp",
    imageAlt: "3D anatomical molar showing glowing cyan internal root canal pathways",
    icon: "root-care",
  },
  {
    id: "general-dentistry",
    title: "General Dentistry",
    category: "General Dentistry",
    description:
      "Thorough preventive exams, gentle ultrasonic cleanings, and early digital diagnostics designed to keep teeth and gums healthy.",
    clinicalFocus:
      "Includes digital checkups, preventive hygiene, enamel protection, and personalized daily care guidance.",
    imageSrc: "/images/service-general.webp",
    imageAlt: "Modern dental diagnostic instruments on frosted glass tray",
    icon: "shield-check",
  },
  {
    id: "teeth-whitening",
    title: "Teeth Whitening",
    category: "Cosmetic Dentistry",
    description:
      "Enamel-respecting clinical brightening treatments calibrated to lift surface and deep stains comfortably with low sensitivity.",
    clinicalFocus:
      "Controlled light-assisted whitening paired with protective desensitizing care for an even, refreshed tone.",
    imageSrc: "/images/service-whitening.webp",
    imageAlt: "Modern LED teeth whitening unit glowing softly with cyan light",
    icon: "sun",
  },
  {
    id: "orthodontics",
    title: "Orthodontics",
    category: "Orthodontics",
    description:
      "Discreet clear aligners and digitally mapped tooth movement designed for comfortable, predictable bite and smile alignment.",
    clinicalFocus:
      "Digital 3D arch scans eliminate messy impressions and let you preview staged alignment progress clearly.",
    imageSrc: "/images/service-orthodontics.webp",
    imageAlt: "Transparent orthodontic clear aligner with cyan light reflections",
    icon: "aligner",
  },
];

export interface WhyChooseItem {
  id: string;
  title: string;
  description: string;
  icon: "cpu" | "sliders" | "heart-hand" | "crosshair";
}

export const WHY_CHOOSE_ITEMS: WhyChooseItem[] = [
  {
    id: "advanced-technology",
    title: "Advanced Technology",
    description:
      "3D imaging and digital smile planning bring visual precision and clarity to every diagnostic step.",
    icon: "cpu",
  },
  {
    id: "personalized-treatment",
    title: "Personalized Treatment",
    description:
      "Each care plan is tailored around your anatomy, comfort preferences, and natural smile goals.",
    icon: "sliders",
  },
  {
    id: "patient-first-approach",
    title: "Patient-First Approach",
    description:
      "Unhurried conversations and transparent explanations ensure you always feel informed and respected.",
    icon: "heart-hand",
  },
  {
    id: "comfort-and-precision",
    title: "Comfort and Precision",
    description:
      "Gentle clinical techniques paired with minimally invasive planning for calm visits and lasting balance.",
    icon: "crosshair",
  },
];
