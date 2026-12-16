export const CLINIC_INFO = {
  name: "Suhaas Dental Care",
  doctor: "Dr. Sarika Adari, BDS, FAGE",
  specialization: "Advanced Cosmetic & Implant Center",
  treatments: [
    "Dental Implants",
    "Cosmetic Dentistry",
    "Painless Dentistry",
  ],
  addressLines: [
    "46-5-1, Puli Vari Street,",
    "Dondaparthy, Railway New Colony,",
    "Visakhapatnam, Andhra Pradesh – 530016, India.",
  ],
  fullAddress:
    "46-5-1, Puli Vari Street, Dondaparthy, Railway New Colony, Visakhapatnam, Andhra Pradesh 530016, India",
  phoneDisplay: "094923 44288",
  phoneHref: "tel:+919492344288",
  whatsappUrl:
    "https://wa.me/919492344288?text=Hello%20Suhaas%20Dental%20Care%2C%20I%20would%20like%20to%20book%20an%20appointment.",
  whatsappTopicUrl: (topic: string) =>
    `https://wa.me/919492344288?text=${encodeURIComponent(
      `Hello Suhaas Dental Care, I would like to inquire about ${topic} and book an appointment.`
    )}`,
  hours: {
    days: "Monday – Saturday",
    morning: "10:00 AM – 2:00 PM",
    evening: "5:00 PM – 8:00 PM",
    closed: "Sunday: Closed",
  },
  mapsEmbedUrl:
    "https://maps.google.com/maps?q=Suhaas+Dental+Care,+46-5-1,+Puli+Vari+Street,+Dondaparthy,+Railway+New+Colony,+Visakhapatnam,+Andhra+Pradesh+530016,+India&t=&z=17&ie=UTF8&iwloc=&output=embed",
  mapsDirectionsUrl:
    "https://www.google.com/maps/dir/?api=1&destination=Suhaas+Dental+Care%2C+46-5-1%2C+Puli+Vari+Street%2C+Dondaparthy%2C+Railway+New+Colony%2C+Visakhapatnam%2C+Andhra+Pradesh+530016%2C+India",
} as const;

export const WHATSAPP_TOPICS = [
  "Dental Implants",
  "Cosmetic Dentistry",
  "Painless Dentistry",
  "General Consultation",
] as const;
