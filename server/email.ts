import nodemailer from "nodemailer";
import { ENV } from "./_core/env";

// Create reusable transporter
const createTransporter = () => {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || "587");
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    console.warn("[Email] SMTP not configured - emails will be logged only");
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
};

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

const getTransporter = () => {
  if (!transporter) {
    transporter = createTransporter();
  }
  return transporter;
};

// Email templates
const getEmailHeader = () => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Shaker Heights Police Department</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td style="background-color: #1e3a5f; padding: 24px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 24px;">Shaker Heights Police Department</h1>
              <p style="color: #94a3b8; margin: 8px 0 0 0; font-size: 14px;">Records Division</p>
            </td>
          </tr>
          <!-- Content -->
          <tr>
            <td style="padding: 32px 24px;">
`;

const getEmailFooter = () => `
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 24px; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0 0 8px 0; font-size: 14px; color: #64748b; text-align: center;">
                Shaker Heights Police Department - Records Division
              </p>
              <p style="margin: 0 0 8px 0; font-size: 12px; color: #94a3b8; text-align: center;">
                3355 Lee Road, Shaker Heights, OH 44120
              </p>
              <p style="margin: 0; font-size: 12px; color: #94a3b8; text-align: center;">
                Phone: (216) 491-1200 | Email: request@shakerpd.com
              </p>
            </td>
          </tr>
        </table>
        <p style="margin: 16px 0 0 0; font-size: 11px; color: #94a3b8; text-align: center;">
          This is an automated message. Please do not reply directly to this email.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
`;

// Send request confirmation email
export async function sendRequestConfirmation(data: {
  to: string;
  fullName: string;
  requestNumber: string;
  caseType: string;
  incidentDate: string;
  deliveryMethod: string;
}) {
  const { to, fullName, requestNumber, caseType, incidentDate, deliveryMethod } = data;

  const html = `
${getEmailHeader()}
              <h2 style="color: #1e3a5f; margin: 0 0 16px 0; font-size: 20px;">Request Received</h2>
              
              <p style="color: #334155; margin: 0 0 16px 0; line-height: 1.6;">
                Dear ${fullName},
              </p>
              
              <p style="color: #334155; margin: 0 0 24px 0; line-height: 1.6;">
                Thank you for submitting your police report request. We have received your request and it is now being processed.
              </p>
              
              <!-- Request Details Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; border-radius: 8px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 20px;">
                    <h3 style="color: #1e3a5f; margin: 0 0 16px 0; font-size: 16px;">Request Details</h3>
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding: 8px 0; color: #64748b; font-size: 14px; width: 140px;">Request Number:</td>
                        <td style="padding: 8px 0; color: #1e3a5f; font-size: 14px; font-weight: bold; font-family: monospace;">${requestNumber}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Case Type:</td>
                        <td style="padding: 8px 0; color: #334155; font-size: 14px;">${caseType}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Incident Date:</td>
                        <td style="padding: 8px 0; color: #334155; font-size: 14px;">${incidentDate}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Delivery Method:</td>
                        <td style="padding: 8px 0; color: #334155; font-size: 14px;">${deliveryMethod}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              
              <!-- Important Notice -->
              <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; margin-bottom: 24px; border-radius: 0 8px 8px 0;">
                <p style="color: #92400e; margin: 0; font-size: 14px; font-weight: bold;">Important:</p>
                <p style="color: #92400e; margin: 8px 0 0 0; font-size: 14px;">
                  Please save your request number <strong>${requestNumber}</strong> to check the status of your request online.
                </p>
              </div>
              
              <p style="color: #334155; margin: 0 0 16px 0; line-height: 1.6;">
                <strong>What happens next?</strong>
              </p>
              <ul style="color: #334155; margin: 0 0 24px 0; padding-left: 20px; line-height: 1.8;">
                <li>Our staff will review your request within 1-2 business days</li>
                <li>You will receive an email when your request status changes</li>
                <li>Standard processing takes 5-7 business days</li>
                <li>Expedited requests are processed within 2-3 business days</li>
              </ul>
              
              <p style="color: #334155; margin: 0; line-height: 1.6;">
                If you have any questions, please contact the Records Division at (216) 491-1200.
              </p>
${getEmailFooter()}
`;

  return sendEmail({
    to,
    subject: `Request Received - ${requestNumber}`,
    html,
  });
}

// Send status update email
export async function sendStatusUpdate(data: {
  to: string;
  fullName: string;
  requestNumber: string;
  oldStatus: string;
  newStatus: string;
  statusNotes?: string;
  estimatedReadyDate?: string;
}) {
  const { to, fullName, requestNumber, oldStatus, newStatus, statusNotes, estimatedReadyDate } = data;

  const statusMessages: Record<string, { title: string; message: string; color: string }> = {
    pending: {
      title: "Request Pending",
      message: "Your request has been received and is awaiting review by our staff.",
      color: "#f59e0b",
    },
    processing: {
      title: "Request In Progress",
      message: "Your request is now being processed. Our staff is locating and preparing your report.",
      color: "#3b82f6",
    },
    ready: {
      title: "Request Ready",
      message: "Great news! Your report is ready for pickup or delivery based on your selected delivery method.",
      color: "#10b981",
    },
    completed: {
      title: "Request Completed",
      message: "Your request has been fulfilled. Thank you for using our online records request system.",
      color: "#10b981",
    },
    cancelled: {
      title: "Request Cancelled",
      message: "Your request has been cancelled. If you have questions, please contact our Records Division.",
      color: "#ef4444",
    },
  };

  const status = statusMessages[newStatus] || statusMessages.pending;

  const html = `
${getEmailHeader()}
              <h2 style="color: #1e3a5f; margin: 0 0 16px 0; font-size: 20px;">Status Update</h2>
              
              <p style="color: #334155; margin: 0 0 16px 0; line-height: 1.6;">
                Dear ${fullName},
              </p>
              
              <p style="color: #334155; margin: 0 0 24px 0; line-height: 1.6;">
                The status of your police report request has been updated.
              </p>
              
              <!-- Status Update Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; border-radius: 8px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 20px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding: 8px 0; color: #64748b; font-size: 14px; width: 140px;">Request Number:</td>
                        <td style="padding: 8px 0; color: #1e3a5f; font-size: 14px; font-weight: bold; font-family: monospace;">${requestNumber}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #64748b; font-size: 14px;">New Status:</td>
                        <td style="padding: 8px 0;">
                          <span style="background-color: ${status.color}; color: #ffffff; padding: 4px 12px; border-radius: 4px; font-size: 12px; font-weight: bold;">
                            ${status.title}
                          </span>
                        </td>
                      </tr>
                      ${estimatedReadyDate ? `
                      <tr>
                        <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Est. Ready Date:</td>
                        <td style="padding: 8px 0; color: #334155; font-size: 14px;">${estimatedReadyDate}</td>
                      </tr>
                      ` : ""}
                    </table>
                  </td>
                </tr>
              </table>
              
              <p style="color: #334155; margin: 0 0 16px 0; line-height: 1.6;">
                ${status.message}
              </p>
              
              ${statusNotes ? `
              <div style="background-color: #e0f2fe; border-left: 4px solid #0284c7; padding: 16px; margin-bottom: 24px; border-radius: 0 8px 8px 0;">
                <p style="color: #0369a1; margin: 0; font-size: 14px; font-weight: bold;">Note from Staff:</p>
                <p style="color: #0369a1; margin: 8px 0 0 0; font-size: 14px;">${statusNotes}</p>
              </div>
              ` : ""}
              
              ${newStatus === "ready" ? `
              <div style="background-color: #dcfce7; border-left: 4px solid #16a34a; padding: 16px; margin-bottom: 24px; border-radius: 0 8px 8px 0;">
                <p style="color: #166534; margin: 0; font-size: 14px; font-weight: bold;">Pickup Information:</p>
                <p style="color: #166534; margin: 8px 0 0 0; font-size: 14px;">
                  If you selected in-person pickup, please visit the Records Division at:<br>
                  <strong>3355 Lee Road, Shaker Heights, OH 44120</strong><br>
                  Hours: Monday - Friday, 8:00 AM - 4:00 PM<br>
                  Please bring a valid photo ID.
                </p>
              </div>
              ` : ""}
              
              <p style="color: #334155; margin: 0; line-height: 1.6;">
                If you have any questions, please contact the Records Division at (216) 491-1200.
              </p>
${getEmailFooter()}
`;

  return sendEmail({
    to,
    subject: `Status Update - ${requestNumber}: ${status.title}`,
    html,
  });
}

// Generic send email function
async function sendEmail(options: { to: string; subject: string; html: string }): Promise<boolean> {
  const transport = getTransporter();
  const fromEmail = process.env.SMTP_USER || "request@shakerpd.com";

  if (!transport) {
    console.log("[Email] Would send email:", {
      to: options.to,
      subject: options.subject,
    });
    return false;
  }

  try {
    await transport.sendMail({
      from: `"Shaker Heights Police - Records" <${fromEmail}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
    });
    console.log("[Email] Sent successfully to:", options.to);
    return true;
  } catch (error) {
    console.error("[Email] Failed to send:", error);
    return false;
  }
}

// Test SMTP connection
export async function testSmtpConnection(): Promise<{ success: boolean; error?: string }> {
  const transport = getTransporter();
  
  if (!transport) {
    return { success: false, error: "SMTP not configured" };
  }

  try {
    await transport.verify();
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}
