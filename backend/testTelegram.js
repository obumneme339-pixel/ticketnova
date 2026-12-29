const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '.env');

// 1. Read .env manually
const raw = fs.readFileSync(envPath);
const hasBOM = raw[0] === 0xEF && raw[1] === 0xBB && raw[2] === 0xBF;
const content = raw.toString('utf8').replace(/^\uFEFF/, '');

console.log('BOM detected:', hasBOM);

let token = '';
content.split(/\r?\n/).forEach((line) => {
  if (line.startsWith('TELEGRAM_BOT_TOKEN=')) {
    token = line.replace('TELEGRAM_BOT_TOKEN=', '').trim();
  }
});

console.log('Token found in file:', token ? 'YES' : 'NO');
console.log('Token length:', token.length);
console.log('Last 4 chars:', token.slice(-4));

if (!token) {
  console.log('❌ TELEGRAM_BOT_TOKEN not found in .env');
  process.exit(1);
}

(async () => {
  const res = await fetch(`https://api.telegram.org/bot${token}/getMe`);
  const data = await res.json();
  console.log('Telegram response:', JSON.stringify(data));
})();