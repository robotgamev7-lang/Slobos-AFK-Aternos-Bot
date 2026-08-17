const express = require('express');
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');

// Bật chế độ lách Cloudflare
puppeteer.use(StealthPlugin());

const app = express();
const PORT = process.env.PORT || 3000;

const MAX_RESTART_ATTEMPTS = 5;
const RESTART_DELAY_MS = 30000;
const MAX_CONSECUTIVE_AFK_ERRORS = 3;

let botStatus = 'starting';
let lastError = null;

app.get('/', (req, res) => {
  if (botStatus === 'running') {
    res.send('Zenix AFK Bot đang chạy ngầm!');
  } else {
    res.status(503).send(`Bot đang ở trạng thái: ${botStatus}${lastError ? ` - Lỗi: ${lastError}` : ''}`);
  }
});

const server = app.listen(PORT, () => {
  console.log(`Server đang mở ở cổng ${PORT}`);
  startBot();
});

server.on('error', (err) => {
  console.error(`Không thể mở server ở cổng ${PORT}:`, err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});

async function startBot() {
  for (let attempt = 1; attempt <= MAX_RESTART_ATTEMPTS; attempt++) {
    try {
      await runBot();
      return;
    } catch (error) {
      botStatus = 'error';
      lastError = error.message;
      console.error(`Lỗi Bot (lần thử ${attempt}/${MAX_RESTART_ATTEMPTS}):`, error);
      if (attempt < MAX_RESTART_ATTEMPTS) {
        console.log(`Thử lại sau ${RESTART_DELAY_MS / 1000} giây...`);
        await new Promise((resolve) => setTimeout(resolve, RESTART_DELAY_MS));
      }
    }
  }
  botStatus = 'failed';
  console.error('Bot đã dừng hẳn sau khi thử lại nhiều lần. Thoát...');
  process.exit(1);
}

function parseCookies(cookiesJson) {
  let cookies;
  try {
    cookies = JSON.parse(cookiesJson);
  } catch (err) {
    throw new Error(`COOKIES_JSON không phải JSON hợp lệ: ${err.message}`);
  }
  if (!Array.isArray(cookies)) {
    throw new Error('COOKIES_JSON phải là một mảng cookie (JSON array)');
  }
  return cookies;
}

async function runBot() {
  botStatus = 'starting';
  console.log('Đang khởi động Chrome ngầm...');

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--single-process',
        '--disable-gpu'
      ]
    });

    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    const AFK_URL = process.env.AFK_URL || 'https://dash.zenix.sg/dashboard/afk';
    const COOKIES_JSON = process.env.COOKIES_JSON;

    if (COOKIES_JSON) {
      console.log('Đang nạp Cookie đăng nhập...');
      const cookies = parseCookies(COOKIES_JSON);
      await page.setCookie(...cookies);
    } else {
      console.log('CẢNH BÁO: Chưa nhập COOKIES_JSON!');
    }

    console.log(`Đang truy cập: ${AFK_URL}`);
    await page.goto(AFK_URL, { waitUntil: 'networkidle2', timeout: 60000 });

    console.log('Đã mở xong trang AFK thành công!');
    botStatus = 'running';
    lastError = null;

    await keepAlive(browser, page);
  } finally {
    if (browser) {
      await browser.close().catch((err) => {
        console.error('Lỗi khi đóng Chrome:', err.message);
      });
    }
  }
}

function keepAlive(browser, page) {
  return new Promise((_resolve, reject) => {
    let consecutiveErrors = 0;

    const interval = setInterval(async () => {
      try {
        await page.evaluate(() => window.scrollBy(0, 10));
        consecutiveErrors = 0;
        console.log(`[${new Date().toLocaleTimeString()}] Đang duy trì AFK thành công...`);
      } catch (err) {
        consecutiveErrors++;
        console.error(`Lỗi khi duy trì AFK (${consecutiveErrors}/${MAX_CONSECUTIVE_AFK_ERRORS}):`, err.message);
        if (consecutiveErrors >= MAX_CONSECUTIVE_AFK_ERRORS) {
          fail(new Error(`Duy trì AFK thất bại ${consecutiveErrors} lần liên tiếp: ${err.message}`));
        }
      }
    }, 60000);

    browser.on('disconnected', () => {
      fail(new Error('Chrome đã bị ngắt kết nối'));
    });

    function fail(err) {
      clearInterval(interval);
      reject(err);
    }
  });
}
