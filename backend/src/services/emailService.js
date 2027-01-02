const nodemailer = require('nodemailer');
const SiteSetting = require('../models/SiteSetting');

const DEFAULT_EMAIL_SUBJECT = 'Your TicketNova Booking Confirmation';

const DEFAULT_EMAIL_BODY = `Hi {{name}},

Thank you for your booking on TicketNova!

Booking Reference: {{bookingId}}
Event: {{event}}
Artist: {{artist}}
Date: {{date}}
Venue: {{venue}}

Tickets:
{{items}}

Total: {{total}}
Status: {{status}}

View your ticket online: {{ticketUrl}}

If you have any questions, contact support at {{supportEmail}}.

— TicketNova Team`;

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function renderTemplate(template, vars) {
  return String(template || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (m, key) =>
    vars[key] != null ? String(vars[key]) : ''
  );
}

// ============ Unified email delivery ============
// Tries Resend HTTP API first (works on Render free tier — HTTPS 443),
// then falls back to the existing SMTP transporter.
async function deliverEmail({ to, subject, text }) {
  if (!to) {
    console.error('[Email] No recipient email provided');
    return { sent: false, reason: 'No recipient email provided' };
  }

  // 1) Resend HTTP API
  if (process.env.RESEND_API_KEY) {
    try {
      const from =
        process.env.EMAIL_FROM || 'TicketNova <onboarding@resend.dev>';

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject,
          text,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        console.error(
          '[Email] Resend API FAILED:',
          res.status,
          JSON.stringify(data)
        );
        return {
          sent: false,
          reason: data?.message || `Resend error ${res.status}`,
        };
      }

      console.log('[Email] Sent via Resend to', to, '| subject:', subject);
      return { sent: true };
    } catch (err) {
      console.error('[Email] Resend API exception:', err.message);
      return { sent: false, reason: err.message };
    }
  }

  // 2) SMTP fallback
  const transporter = getTransporter();
  if (!transporter) {
    console.error(
      '[Email] SMTP is NOT configured and RESEND_API_KEY is missing'
    );
    return {
      sent: false,
      reason:
        'Email service is not configured (set RESEND_API_KEY or SMTP settings)',
    };
  }

  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  try {
    await transporter.sendMail({ from, to, subject, text });
    console.log('[Email] Sent via SMTP to', to, '| subject:', subject);
    return { sent: true };
  } catch (err) {
    console.error('[Email] SMTP sendMail FAILED:', err.message);
    return { sent: false, reason: err.message };
  }
}

async function sendBookingConfirmationEmail({ booking, event, user }) {
  const to = booking?.contactEmail || user?.email;
  if (!to) {
    return { sent: false, reason: 'No delivery email on this booking' };
  }

  const settings = await SiteSetting.findOne({ key: 'global' });
  const subjectTpl = settings?.emailSubject || DEFAULT_EMAIL_SUBJECT;
  const bodyTpl = settings?.emailBody || DEFAULT_EMAIL_BODY;

  const dateStr = event?.date
    ? new Date(event.date).toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

  const itemsText = (booking.items || [])
    .map((it) => {
      const label =
        it.tier === 'meet_greet'
          ? 'Meet & Greet'
          : String(it.tier || '').charAt(0).toUpperCase() +
            String(it.tier || '').slice(1);
      return `${it.quantity} × ${label} — $${Number(it.price || 0).toLocaleString()} ea`;
    })
    .join('\n');

  const ticketUrl = `${
    (process.env.CLIENT_URL || 'https://www.ticketnova.website').replace(
      /\/+$/,
      ''
    )
  }/ticket/${booking._id}`;

  const vars = {
    name: user?.name || 'Guest',
    email: to,
    bookingId: booking._id,
    event: event?.title || '',
    artist: event?.artist?.name || '',
    date: dateStr,
    venue: `${event?.venue?.name || ''}, ${event?.venue?.city || ''}`,
    items: itemsText,
    total: `$${Number(booking.totalAmount || 0).toLocaleString()}`,
    status: String(booking.status || '').toUpperCase(),
    ticketUrl,
    supportEmail: settings?.supportEmail || 'support@ticketnova.website',
  };

  const subject = renderTemplate(subjectTpl, vars);
  const text = renderTemplate(bodyTpl, vars);

  return deliverEmail({ to, subject, text });
}

// ============ System emails (Super Admin recovery / reset) ============

async function getSupportEmailFallback() {
  try {
    const settings = await SiteSetting.findOne({ key: 'global' });
    return settings?.supportEmail || 'support@ticketnova.website';
  } catch {
    return 'support@ticketnova.website';
  }
}

async function sendSystemEmail({ to, subject, text }) {
  return deliverEmail({ to, subject, text });
}

async function sendPasswordResetEmail({ user, resetUrl, expiresMinutes }) {
  const supportEmail = await getSupportEmailFallback();
  const minutes = Number(expiresMinutes || 30);
  const subject = 'TicketNova Super Admin — Password Reset';
  const text = `Hi ${user?.name || 'Super Admin'},

A password reset was requested for your TicketNova Super Admin account.

Reset your password using this one-time link (valid for ${minutes} minutes):
${resetUrl}

If you did not request this, you can safely ignore this email — your password will not change. Consider reviewing your admin activity logs.

If you have concerns, contact ${supportEmail}.

— TicketNova Security Team`;

  return sendSystemEmail({ to: user?.email, subject, text });
}

async function sendEmergencyRecoveryEmail({
  user,
  recoveryUrl,
  expiresMinutes,
}) {
  const supportEmail = await getSupportEmailFallback();
  const minutes = Number(expiresMinutes || 30);
  const subject = 'TicketNova Super Admin — Emergency Recovery Link';
  const text = `Hi ${user?.name || 'Super Admin'},

An emergency Super Admin restoration was requested for your TicketNova account.

Use this one-time link within ${minutes} minutes to restore Super Admin access:
${recoveryUrl}

This link will restore your account's adminLevel from "support" back to "super".

If you did not request this, ignore this email and contact ${supportEmail} immediately.

— TicketNova Security Team`;

  return sendSystemEmail({ to: user?.email, subject, text });
}

async function sendRecoveryCodesNoticeEmail({ user, count }) {
  const supportEmail = await getSupportEmailFallback();
  const subject = 'TicketNova Super Admin — Recovery Codes Regenerated';
  const text = `Hi ${user?.name || 'Super Admin'},

New one-time recovery codes were generated for your Super Admin account (${count} codes).

For security, the codes are NOT included in this email. View them once in the Admin Dashboard under "Super Admin Recovery" and store them in a safe place.

If this was not you, contact ${supportEmail} immediately.

— TicketNova Security Team`;

  return sendSystemEmail({ to: user?.email, subject, text });
}

module.exports = {
  sendBookingConfirmationEmail,
  sendSystemEmail,
  sendPasswordResetEmail,
  sendEmergencyRecoveryEmail,
  sendRecoveryCodesNoticeEmail,
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_EMAIL_BODY,
};