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

async function sendBookingConfirmationEmail({ booking, event, user }) {
  const transporter = getTransporter();
  if (!transporter) {
    return {
      sent: false,
      reason: 'Email service is not configured (SMTP settings missing)',
    };
  }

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
    (process.env.CLIENT_URL || 'https://www.ticketnova.website').replace(/\/+$/, '')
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

  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;

  await transporter.sendMail({ from, to, subject, text });

  return { sent: true };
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
  const transporter = getTransporter();
  if (!transporter) {
    console.error(
      '[Email] SMTP is NOT configured — missing SMTP_HOST/SMTP_USER/SMTP_PASS'
    );
    return {
      sent: false,
      reason: 'Email service is not configured (SMTP settings missing)',
    };
  }
  if (!to) {
    console.error('[Email] No recipient email provided');
    return { sent: false, reason: 'No recipient email provided' };
  }

  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  try {
    await transporter.sendMail({ from, to, subject, text });
    console.log('[Email] Sent successfully to', to, '| subject:', subject);
    return { sent: true };
  } catch (err) {
    console.error('[Email] sendMail FAILED:', err.message);
    return { sent: false, reason: err.message };
  }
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

async function sendEmergencyRecoveryEmail({ user, recoveryUrl, expiresMinutes }) {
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