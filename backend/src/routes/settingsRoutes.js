const express = require('express');
const router = express.Router();
const SiteSetting = require('../models/SiteSetting');

// GET /api/settings/public
// Safe for guests — returns only public site settings (no secrets)
router.get('/public', async (req, res) => {
  try {
    const settings = await SiteSetting.findOne({ key: 'global' });

    res.json({
      announcement: settings?.announcement || '',
      supportEmail:
        settings?.supportEmail || 'support@ticketnova.website',
      supportTelegram:
        settings?.supportTelegram ||
        'https://t.me/globalmanagementbookings',
      terms: settings?.terms || '',
      faq: Array.isArray(settings?.faq) ? settings.faq : [],
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;