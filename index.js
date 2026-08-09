const express = require('express');
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');

// Bật chế độ lách Cloudflare
puppeteer.use(StealthPlugin());

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('Zenix AFK Bot đang chạy ngầm!');
});

app.listen(PORT, () => {
  console.log(`Server đang mở ở cổng ${PORT}`);
  runBot();
});

async function runBot() {
  try {
    console.log('Đang khởi động Chrome ngầm...');
    
    const browser = await puppeteer.launch({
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
      const cookies = JSON.parse(COOKIES_JSON);
      await page.setCookie(...cookies);
    } else {
      console.log('CẢNH BÁO: Chưa nhập COOKIES_JSON!');
    }

    console.log(`Đang truy cập: ${AFK_URL}`);
    await page.goto(AFK_URL, { waitUntil: 'networkidle2', timeout: 60000 });

    console.log('Đã mở xong trang AFK thành công!');

    setInterval(async () => {
      try {
        await page.evaluate(() => window.scrollBy(0, 10));
        console.log(`[${new Date().toLocaleTimeString()}] Đang duy trì AFK thành công...`);
      } catch (err) {
        console.log('Lỗi khi duy trì AFK:', err.message);
      }
    }, 60000);

  } catch (error) {
    console.error('Lỗi Bot:', error);
  }
}
