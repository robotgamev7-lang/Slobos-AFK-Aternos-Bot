const express = require('express');
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');

 Bật chế độ lách Cloudflare
puppeteer.use(StealthPlugin());

const app = express();
const PORT = process.env.PORT  3000;

 Web server nhỏ để Render không bị báo lỗi ngắt kết nối
app.get('', (req, res) = {
  res.send('Zenix AFK Bot đang chạy ngầm!');
});

app.listen(PORT, () = {
  console.log(`Server đang mở ở cổng ${PORT}`);
  runBot();
});

async function runBot() {
  try {
    console.log('Đang khởi động Chrome ngầm...');
    
     Khai báo cấu hình Chrome để chạy được trên Render (tiết kiệm RAM)
    const browser = await puppeteer.launch({
      headless 'new',
      args [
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

     Giả lập giao diện Chrome thật
    await page.setUserAgent('Mozilla5.0 (Windows NT 10.0; Win64; x64) AppleWebKit537.36 (KHTML, like Gecko) Chrome120.0.0.0 Safari537.36');

     Lấy link AFK và Cookie từ Biến môi trường (Environment Variables)
    const AFK_URL = process.env.AFK_URL  'httpsdash.zenix.sgafk';
    const COOKIES_JSON = process.env.COOKIES_JSON;

    if (COOKIES_JSON) {
      console.log('Đang nạp Cookie đăng nhập...');
      const cookies = JSON.parse(COOKIES_JSON);
      await page.setCookie(...cookies);
    } else {
      console.log('CẢNH BÁO Chưa nhập COOKIES_JSON, bot có thể bị văng ra trang Login!');
    }

    console.log(`Đang truy cập ${AFK_URL}`);
    await page.goto(AFK_URL, { waitUntil 'networkidle2', timeout 60000 });

    console.log('Đã mở xong trang AFK! Đang treo...');

     Nhúc nhích trang web mỗi 1 phút để giữ kết nối active
    setInterval(async () = {
      try {
        await page.evaluate(() = window.scrollBy(0, 10));
        console.log(`[${new Date().toLocaleTimeString()}] Đang duy trì AFK thành công...`);
      } catch (err) {
        console.log('Lỗi khi duy trì AFK', err.message);
      }
    }, 60000);

  } catch (error) {
    console.error('Lỗi Bot', error);
  }
}