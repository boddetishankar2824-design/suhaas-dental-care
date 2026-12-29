import { DOCTOR_PROFILE, formatIsoDateReadable } from "@/data/appointment";
import { CLINIC_INFO } from "@/data/contact";

export interface AppointmentEmailPayload {
  id: string;
  fullName: string;
  treatment: string;
  preferredDate: string;
  preferredTime: string;
  doctorName: string | null;
  reason?: string | null;
}

export interface RenderedEmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export function formatAppointmentReference(id: string): string {
  const clean = id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toUpperCase();
  return `SDC-${clean || "PENDING"}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolveDoctorLabel(doctorName: string | null): string {
  const name = doctorName?.trim() || DOCTOR_PROFILE.name;
  return name.includes("Sarika Adari")
    ? `${name} (${DOCTOR_PROFILE.credentials})`
    : name;
}

function buildDetailRowHtml(label: string, value: string, highlight = false): string {
  return `
    <tr>
      <td style="padding:10px 14px;border-bottom:1px solid #dbeafe;color:#475569;font-size:13px;font-weight:600;width:38%;vertical-align:top;">
        ${escapeHtml(label)}
      </td>
      <td style="padding:10px 14px;border-bottom:1px solid #dbeafe;color:${
        highlight ? "#0284c7" : "#0f172a"
      };font-size:14px;font-weight:${highlight ? "700" : "500"};vertical-align:top;">
        ${escapeHtml(value)}
      </td>
    </tr>
  `;
}

function renderClinicEmailShell(options: {
  preheader: string;
  badgeText: string;
  badgeBg: string;
  badgeColor: string;
  heading: string;
  greetingName: string;
  introParagraph: string;
  details: Array<{ label: string; value: string; highlight?: boolean }>;
  closingNote: string;
}): string {
  const rowsHtml = options.details
    .map((row) => buildDetailRowHtml(row.label, row.value, row.highlight))
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(options.heading)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f0f7ff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
      ${escapeHtml(options.preheader)}
    </div>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f0f7ff;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #dbeafe;box-shadow:0 12px 32px rgba(8,27,51,0.08);">
            <!-- Header -->
            <tr>
              <td style="background:linear-gradient(135deg,#081b33 0%,#0f294a 100%);padding:26px 28px;border-bottom:3px solid #22d3ee;">
                <p style="margin:0 0 6px 0;color:#22d3ee;font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;">
                  ${escapeHtml(CLINIC_INFO.name)}
                </p>
                <h1 style="margin:0;color:#ffffff;font-size:21px;line-height:1.3;font-weight:700;">
                  ${escapeHtml(options.heading)}
                </h1>
              </td>
            </tr>

            <!-- Body -->
            <tr>
              <td style="padding:28px;">
                <span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:${
                  options.badgeBg
                };color:${options.badgeColor};font-size:12px;font-weight:700;letter-spacing:0.04em;margin-bottom:18px;">
                  ${escapeHtml(options.badgeText)}
                </span>

                <p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;color:#0f172a;">
                  Dear <strong>${escapeHtml(options.greetingName)}</strong>,
                </p>

                <p style="margin:0 0 22px 0;font-size:15px;line-height:1.65;color:#334155;">
                  ${escapeHtml(options.introParagraph)}
                </p>

                <!-- Details Card -->
                <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f8fbff;border:1px solid #dbeafe;border-radius:12px;overflow:hidden;margin-bottom:22px;">
                  ${rowsHtml}
                </table>

                <p style="margin:0 0 24px 0;font-size:14px;line-height:1.65;color:#334155;">
                  ${escapeHtml(options.closingNote)}
                </p>

                <!-- Clinic Contact Footer Box -->
                <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#081b33;border-radius:12px;color:#e2e8f0;">
                  <tr>
                    <td style="padding:18px 20px;">
                      <p style="margin:0 0 6px 0;color:#22d3ee;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">
                        Clinic Location &amp; Support
                      </p>
                      <p style="margin:0 0 6px 0;font-size:13px;line-height:1.55;color:#f8fafc;">
                        ${escapeHtml(CLINIC_INFO.fullAddress)}
                      </p>
                      <p style="margin:0;font-size:13px;line-height:1.55;color:#cbd5e1;">
                        Phone: <a href="${escapeHtml(
                          CLINIC_INFO.phoneHref
                        )}" style="color:#38bdf8;text-decoration:none;font-weight:600;">${escapeHtml(
                          CLINIC_INFO.phoneDisplay
                        )}</a>
                        &nbsp;&bull;&nbsp; Hours: ${escapeHtml(
                          CLINIC_INFO.hours.days
                        )} (${escapeHtml(CLINIC_INFO.hours.morning)} &amp; ${escapeHtml(
                          CLINIC_INFO.hours.evening
                        )})
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Legal / Note Footer -->
            <tr>
              <td style="padding:14px 28px 22px 28px;border-top:1px solid #e2e8f0;background-color:#f8fafc;">
                <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;">
                  This is an automated notification from ${escapeHtml(
                    CLINIC_INFO.name
                  )}. Please call ${escapeHtml(
                    CLINIC_INFO.phoneDisplay
                  )} if you need assistance or wish to reschedule.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function buildBookingReceivedEmail(
  appointment: AppointmentEmailPayload
): RenderedEmailTemplate {
  const reference = formatAppointmentReference(appointment.id);
  const readableDate = formatIsoDateReadable(appointment.preferredDate);
  const doctorLabel = resolveDoctorLabel(appointment.doctorName);
  const subject = "Appointment Request Received – Suhaas Dental Care";

  const introParagraph =
    "Thank you for choosing Suhaas Dental Care. We have received your appointment request, and your slot is currently awaiting confirmation from our clinic team.";
  const closingNote =
    "We will review your booking shortly and send another email as soon as your appointment is confirmed. If your concern is urgent, please call our clinic directly.";

  const html = renderClinicEmailShell({
    preheader: `Reference ${reference} received for ${readableDate} at ${appointment.preferredTime}.`,
    badgeText: "Awaiting Clinic Confirmation",
    badgeBg: "#fef3c7",
    badgeColor: "#92400e",
    heading: "Appointment Request Received",
    greetingName: appointment.fullName,
    introParagraph,
    details: [
      { label: "Booking Reference", value: reference, highlight: true },
      { label: "Treatment", value: appointment.treatment },
      { label: "Requested Date", value: readableDate },
      { label: "Requested Time", value: `${appointment.preferredTime} (IST)` },
      { label: "Doctor", value: doctorLabel },
      { label: "Status", value: "Pending Clinic Confirmation" },
    ],
    closingNote,
  });

  const text = [
    subject,
    "",
    `Dear ${appointment.fullName},`,
    "",
    introParagraph,
    "",
    `Booking Reference: ${reference}`,
    `Treatment: ${appointment.treatment}`,
    `Requested Date: ${readableDate}`,
    `Requested Time: ${appointment.preferredTime} (IST)`,
    `Doctor: ${doctorLabel}`,
    `Status: Pending Clinic Confirmation`,
    "",
    closingNote,
    "",
    `${CLINIC_INFO.name}`,
    CLINIC_INFO.fullAddress,
    `Phone: ${CLINIC_INFO.phoneDisplay}`,
  ].join("\n");

  return { subject, html, text };
}

export function buildAppointmentConfirmedEmail(
  appointment: AppointmentEmailPayload
): RenderedEmailTemplate {
  const reference = formatAppointmentReference(appointment.id);
  const readableDate = formatIsoDateReadable(appointment.preferredDate);
  const doctorLabel = resolveDoctorLabel(appointment.doctorName);
  const subject = "Your Appointment is Confirmed – Suhaas Dental Care";

  const introParagraph =
    "Great news — our clinic team has confirmed your upcoming dental appointment. We look forward to welcoming you.";
  const closingNote =
    "Please plan to arrive 10 minutes before your scheduled slot. If you need to reschedule or have questions beforehand, please contact our front desk.";

  const html = renderClinicEmailShell({
    preheader: `Confirmed for ${readableDate} at ${appointment.preferredTime} (${reference}).`,
    badgeText: "Appointment Confirmed",
    badgeBg: "#dcfce7",
    badgeColor: "#166534",
    heading: "Your Appointment is Confirmed",
    greetingName: appointment.fullName,
    introParagraph,
    details: [
      { label: "Booking Reference", value: reference, highlight: true },
      { label: "Treatment", value: appointment.treatment },
      { label: "Confirmed Date", value: readableDate },
      { label: "Confirmed Time", value: `${appointment.preferredTime} (IST)` },
      { label: "Doctor", value: doctorLabel },
      { label: "Clinic Address", value: CLINIC_INFO.fullAddress },
      { label: "Clinic Contact", value: CLINIC_INFO.phoneDisplay },
    ],
    closingNote,
  });

  const text = [
    subject,
    "",
    `Dear ${appointment.fullName},`,
    "",
    introParagraph,
    "",
    `Booking Reference: ${reference}`,
    `Treatment: ${appointment.treatment}`,
    `Confirmed Date: ${readableDate}`,
    `Confirmed Time: ${appointment.preferredTime} (IST)`,
    `Doctor: ${doctorLabel}`,
    `Clinic Address: ${CLINIC_INFO.fullAddress}`,
    `Phone: ${CLINIC_INFO.phoneDisplay}`,
    "",
    closingNote,
  ].join("\n");

  return { subject, html, text };
}

export function buildAppointmentReminderEmail(
  appointment: AppointmentEmailPayload
): RenderedEmailTemplate {
  const reference = formatAppointmentReference(appointment.id);
  const readableDate = formatIsoDateReadable(appointment.preferredDate);
  const doctorLabel = resolveDoctorLabel(appointment.doctorName);
  const subject = "Appointment Reminder – Suhaas Dental Care";

  const introParagraph =
    "This is a friendly reminder for your upcoming confirmed appointment at Suhaas Dental Care.";
  const closingNote =
    "Please reach the clinic 10 minutes prior to your appointment time. Call us right away if you expect any delay or need to reschedule.";

  const html = renderClinicEmailShell({
    preheader: `Reminder: ${readableDate} at ${appointment.preferredTime} with ${doctorLabel}.`,
    badgeText: "Upcoming Appointment Reminder",
    badgeBg: "#e0f2fe",
    badgeColor: "#075985",
    heading: "Appointment Reminder",
    greetingName: appointment.fullName,
    introParagraph,
    details: [
      { label: "Booking Reference", value: reference, highlight: true },
      { label: "Date", value: readableDate },
      { label: "Time", value: `${appointment.preferredTime} (IST)` },
      { label: "Treatment", value: appointment.treatment },
      { label: "Doctor", value: doctorLabel },
      { label: "Clinic Address", value: CLINIC_INFO.fullAddress },
      { label: "Contact Number", value: CLINIC_INFO.phoneDisplay },
    ],
    closingNote,
  });

  const text = [
    subject,
    "",
    `Dear ${appointment.fullName},`,
    "",
    introParagraph,
    "",
    `Booking Reference: ${reference}`,
    `Date: ${readableDate}`,
    `Time: ${appointment.preferredTime} (IST)`,
    `Treatment: ${appointment.treatment}`,
    `Doctor: ${doctorLabel}`,
    `Clinic Address: ${CLINIC_INFO.fullAddress}`,
    `Contact Number: ${CLINIC_INFO.phoneDisplay}`,
    "",
    closingNote,
  ].join("\n");

  return { subject, html, text };
}

export function buildAppointmentCancelledEmail(
  appointment: AppointmentEmailPayload
): RenderedEmailTemplate {
  const reference = formatAppointmentReference(appointment.id);
  const readableDate = formatIsoDateReadable(appointment.preferredDate);
  const doctorLabel = resolveDoctorLabel(appointment.doctorName);
  const subject = "Appointment Cancelled – Suhaas Dental Care";

  const reasonNote = appointment.reason?.trim()
    ? `Cancellation Note: ${appointment.reason.trim()}`
    : "Your appointment request has been cancelled by our clinic team.";
  const closingNote =
    "If you would like to choose another date and time or believe this was sent in error, please call us or book a new slot online at your convenience.";

  const html = renderClinicEmailShell({
    preheader: `Appointment ${reference} for ${readableDate} has been cancelled.`,
    badgeText: "Appointment Cancelled",
    badgeBg: "#fee2e2",
    badgeColor: "#991b1b",
    heading: "Appointment Cancelled",
    greetingName: appointment.fullName,
    introParagraph: reasonNote,
    details: [
      { label: "Booking Reference", value: reference, highlight: true },
      { label: "Treatment", value: appointment.treatment },
      { label: "Scheduled Date", value: readableDate },
      { label: "Scheduled Time", value: `${appointment.preferredTime} (IST)` },
      { label: "Doctor", value: doctorLabel },
      { label: "Status", value: "Cancelled" },
      { label: "Clinic Contact", value: CLINIC_INFO.phoneDisplay },
    ],
    closingNote,
  });

  const text = [
    subject,
    "",
    `Dear ${appointment.fullName},`,
    "",
    reasonNote,
    "",
    `Booking Reference: ${reference}`,
    `Treatment: ${appointment.treatment}`,
    `Scheduled Date: ${readableDate}`,
    `Scheduled Time: ${appointment.preferredTime} (IST)`,
    `Doctor: ${doctorLabel}`,
    `Status: Cancelled`,
    "",
    closingNote,
    "",
    `${CLINIC_INFO.name}`,
    CLINIC_INFO.fullAddress,
    `Phone: ${CLINIC_INFO.phoneDisplay}`,
  ].join("\n");

  return { subject, html, text };
}
