const TELEGRAM_API = 'https://api.telegram.org';

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getConfig() {
  return {
    token: process.env.TELEGRAM_BOT_TOKEN || '',
    chatId: process.env.TELEGRAM_CHAT_ID || '@globalmanagementbookings',
    clientUrl:
      (process.env.CLIENT_URL || 'https://www.ticketnova.website').replace(
        /\/+$/,
        ''
      ),
  };
}

async function sendTelegramMessage(text) {
  try {
    const { token, chatId } = getConfig();

    if (!token) {
      console.log(
        '[Telegram] Missing TELEGRAM_BOT_TOKEN in Render Environment Variables'
      );
      return false;
    }

    if (!chatId) {
      console.log(
        '[Telegram] Missing TELEGRAM_CHAT_ID in Render Environment Variables'
      );
      return false;
    }

    // Telegram message limit is 4096 characters
    const safeText =
      text.length > 4000 ? text.slice(0, 3990) + '\n…' : text;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const res = await fetch(`${TELEGRAM_API}/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: safeText,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    let data = {};
    try {
      data = await res.json();
    } catch {
      data = {};
    }

    if (!res.ok || !data.ok) {
      console.log(
        '[Telegram] Send failed:',
        res.status,
        JSON.stringify(data)
      );
      return false;
    }

    console.log('[Telegram] Message sent successfully');
    return true;
  } catch (err) {
    console.log('[Telegram] Error:', err.message);
    return false;
  }
}

/**
 * Sends full booking details to Telegram when a customer creates a booking.
 */
async function notifyNewBooking({ booking, event, user, contactEmail }) {
  const { clientUrl } = getConfig();

  const eventDate = event?.date
    ? new Date(event.date).toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'TBA';

  const itemsLines = (booking.items || [])
    .map((it) => {
      const tierLabel =
        it.tier === 'meet_greet'
          ? 'Meet & Greet'
          : String(it.tier || '')
              .charAt(0)
              .toUpperCase() + String(it.tier || '').slice(1);
      return `• ${it.quantity} × ${tierLabel} — $${Number(
        it.price || 0
      ).toLocaleString()} ea`;
    })
    .join('\n');

  const customerName = user?.name || 'Guest';
  const accountEmail = user?.email || 'N/A';
  const deliveryEmail = contactEmail || user?.email || 'N/A';

  const text = [
    '🎟 <b>NEW TICKET BOOKING</b>',
    '',
    `<b>Booking ID:</b> <code>${escapeHtml(booking._id)}</code>`,
    `<b>Status:</b> ${escapeHtml(
      (booking.status || 'pending').toUpperCase()
    )} (Pending Payment)`,
    '',
    '👤 <b>Customer Details</b>',
    `<b>Name:</b> ${escapeHtml(customerName)}`,
    `<b>Account Email:</b> ${escapeHtml(accountEmail)}`,
    `<b>Delivery Email:</b> ${escapeHtml(deliveryEmail)}`,
    '',
    '🎤 <b>Event Details</b>',
    `<b>Event:</b> ${escapeHtml(event?.title || 'N/A')}`,
    `<b>Artist:</b> ${escapeHtml(event?.artist?.name || 'N/A')}`,
    `<b>Date:</b> ${escapeHtml(eventDate)}`,
    `<b>Venue:</b> ${escapeHtml(event?.venue?.name || 'N/A')}, ${escapeHtml(
      event?.venue?.city || ''
    )}`,
    `<b>Address:</b> ${escapeHtml(event?.venue?.address || 'N/A')}`,
    '',
    '🎫 <b>Tickets</b>',
    escapeHtml(itemsLines || 'No items'),
    '',
    `<b>Total Amount:</b> <b>$${Number(
      booking.totalAmount || 0
    ).toLocaleString()} USD</b>`,
    '',
    `🔗 <b>Admin Dashboard:</b> ${escapeHtml(clientUrl)}/admin`,
  ].join('\n');

  return sendTelegramMessage(text);
}

/**
 * Sends notification when admin confirms or cancels a booking.
 */
async function notifyBookingStatus({ booking, event, user, status }) {
  const isConfirmed = status === 'confirmed';
  const isCancelled = status === 'cancelled';

  const icon = isConfirmed ? '✅' : isCancelled ? '❌' : 'ℹ️';
  const title = isConfirmed
    ? 'BOOKING CONFIRMED & PAYMENT VERIFIED'
    : isCancelled
    ? 'BOOKING CANCELLED'
    : `BOOKING STATUS: ${String(status || '').toUpperCase()}`;

  const text = [
    `${icon} <b>${escapeHtml(title)}</b>`,
    '',
    `<b>Booking ID:</b> <code>${escapeHtml(booking._id)}</code>`,
    `<b>Customer:</b> ${escapeHtml(user?.name || 'N/A')} (${escapeHtml(
      user?.email || 'N/A'
    )})`,
    `<b>Delivery Email:</b> ${escapeHtml(
      booking.contactEmail || user?.email || 'N/A'
    )}`,
    `<b>Event:</b> ${escapeHtml(event?.title || 'N/A')}`,
    `<b>Total:</b> $${Number(booking.totalAmount || 0).toLocaleString()} USD`,
  ].join('\n');

  return sendTelegramMessage(text);
}

module.exports = {
  sendTelegramMessage,
  notifyNewBooking,
  notifyBookingStatus,
};