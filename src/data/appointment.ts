export interface TreatmentOption {
  id: string;
  label: string;
  subtitle: string;
}

export const TREATMENT_OPTIONS: TreatmentOption[] = [
  {
    id: "general-dentistry",
    label: "General Dentistry",
    subtitle: "Routine checkups, hygiene & preventive care",
  },
  {
    id: "cosmetic-dentistry",
    label: "Cosmetic Dentistry",
    subtitle: "Smile design, veneers & aesthetic refinement",
  },
  {
    id: "dental-implants",
    label: "Dental Implants",
    subtitle: "Natural-looking ceramic implant restorations",
  },
  {
    id: "teeth-whitening",
    label: "Teeth Whitening",
    subtitle: "Gentle clinical enamel brightening",
  },
  {
    id: "orthodontics",
    label: "Orthodontics",
    subtitle: "Clear aligners & bite alignment planning",
  },
  {
    id: "root-canal-treatment",
    label: "Root Canal Treatment",
    subtitle: "Precision endodontic care to preserve teeth",
  },
  {
    id: "painless-dentistry",
    label: "Painless Dentistry",
    subtitle: "Comfort-focused gentle dental procedures",
  },
  {
    id: "other",
    label: "Other",
    subtitle: "Consultation for specific dental concerns",
  },
];

export interface TimeSlotOption {
  label: string;
  minutesFromMidnight: number;
}

export interface ClinicSessionGroup {
  id: "morning" | "evening";
  title: string;
  hoursLabel: string;
  slots: TimeSlotOption[];
}

export const CLINIC_TIME_SESSIONS: ClinicSessionGroup[] = [
  {
    id: "morning",
    title: "Morning Session",
    hoursLabel: "10:00 AM – 2:00 PM",
    slots: [
      { label: "10:00 AM", minutesFromMidnight: 10 * 60 },
      { label: "10:30 AM", minutesFromMidnight: 10 * 60 + 30 },
      { label: "11:00 AM", minutesFromMidnight: 11 * 60 },
      { label: "11:30 AM", minutesFromMidnight: 11 * 60 + 30 },
      { label: "12:00 PM", minutesFromMidnight: 12 * 60 },
      { label: "12:30 PM", minutesFromMidnight: 12 * 60 + 30 },
      { label: "1:00 PM", minutesFromMidnight: 13 * 60 },
      { label: "1:30 PM", minutesFromMidnight: 13 * 60 + 30 },
    ],
  },
  {
    id: "evening",
    title: "Evening Session",
    hoursLabel: "5:00 PM – 8:00 PM",
    slots: [
      { label: "5:00 PM", minutesFromMidnight: 17 * 60 },
      { label: "5:30 PM", minutesFromMidnight: 17 * 60 + 30 },
      { label: "6:00 PM", minutesFromMidnight: 18 * 60 },
      { label: "6:30 PM", minutesFromMidnight: 18 * 60 + 30 },
      { label: "7:00 PM", minutesFromMidnight: 19 * 60 },
      { label: "7:30 PM", minutesFromMidnight: 19 * 60 + 30 },
    ],
  },
];

export const BOOKING_STEPS = [
  { number: 1, label: "Email" },
  { number: 2, label: "Details" },
  { number: 3, label: "Treatment" },
  { number: 4, label: "Date" },
  { number: 5, label: "Time" },
  { number: 6, label: "Confirm" },
] as const;

export const DOCTOR_PROFILE = {
  name: "Dr. Sarika Adari",
  credentials: "BDS, FAGE",
  center: "Advanced Cosmetic & Implant Center",
  clinicName: "Suhaas Dental Care",
  phoneDisplay: "094923 44288",
  phoneHref: "tel:+919492344288",
  hoursSummary: [
    "Monday – Saturday: 10:00 AM – 2:00 PM & 5:00 PM – 8:00 PM",
    "Sunday: Closed",
  ],
} as const;

export interface DashboardAppointmentItem {
  id: string;
  reference: string;
  fullName: string;
  phone: string;
  email: string;
  treatment: string;
  preferredDate: string;
  preferredTime: string;
  notes: string | null;
  doctorName: string;
  status: string;
  createdAt: string;
  isUpcoming: boolean;
}

export interface DashboardPatientProfile {
  fullName: string;
  initials: string;
  verifiedEmail: string;
  phone: string | null;
  avatarUrl: string | null;
  memberSince: string | null;
}

export interface DashboardAppointmentStats {
  total: number;
  upcoming: number;
  pending: number;
}

export function formatIsoDateReadable(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const dateObj = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(dateObj);
}

export function buildAppointmentWhatsAppUrl(details: {
  fullName: string;
  phone: string;
  email: string;
  treatment: string;
  date: string;
  time: string;
  notes: string;
}): string {
  const lines = [
    `Hello Suhaas Dental Care, I would like to request an appointment:`,
    `Name: ${details.fullName}`,
    `Phone: ${details.phone}`,
    details.email ? `Email: ${details.email}` : null,
    `Treatment: ${details.treatment}`,
    `Preferred Date: ${formatIsoDateReadable(details.date)}`,
    `Preferred Time: ${details.time}`,
    details.notes ? `Notes: ${details.notes}` : null,
  ].filter(Boolean);

  return `https://wa.me/919492344288?text=${encodeURIComponent(lines.join("\n"))}`;
}
