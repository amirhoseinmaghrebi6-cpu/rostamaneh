# راهنمای استقرار امن و کاملاً ایزولهٔ بک‌اند «رستمانه» روی VPS ایران (MobinIDC)

این بک‌اند با **`Node.js + SQLite (WASM)`** طراحی شده تا:
- کمتر از **۴۰ مگابایت رم** مصرف کند؛
- هیچ پکیج سیستمی یا دیتابیس مشترک با ۲ سایت حیاتی شما نداشته باشد؛
- فقط روی **`127.0.0.1:4173`** گوش دهد و هیچ تداخلی با پورت‌ها یا سرویس‌های فعلی ایجاد نکند.

---

## ۱. ساخت پوشهٔ کاملاً جداگانه
فقط پوشهٔ `server/` را در یک مسیر جدید آپلود کنید (هیچ فایل دیگری را لمس نکنید):
```bash
sudo mkdir -p /opt/rostamaneh-api
# فایل‌های server/index.mjs ، server/package.json و server/.env.example را اینجا کپی کنید
cd /opt/rostamaneh-api
npm install --omit=dev
```

## ۲. ساخت فایل `.env` اختصاصی
```bash
cp .env.example .env
# یک کلید امن تصادفی بسازید و داخل JWT_SECRET قرار دهید:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
nano .env
```
- `ALLOWED_ORIGIN` را روی دامنهٔ واقعی بازی بگذارید (مثلاً `https://game.yourdomain.ir`).
- پس از انتشار در کافه‌بازار / مایکت، `BAZAAR_ACCESS_TOKEN` و `MYKET_ACCESS_TOKEN` را هم پر کنید.

## ۳. اجرای ایزوله با `systemd` (با سقف رم امن ۱۵۰ مگابایت)
فایل `/etc/systemd/system/rostamaneh-api.service`:
```ini
[Unit]
Description=Rostamaneh Game API (Isolated)
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/rostamaneh-api
ExecStart=/usr/bin/node /opt/rostamaneh-api/index.mjs
Restart=always
RestartSec=5
MemoryMax=150M
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```
فعال‌سازی سرویس:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now rostamaneh-api
curl http://127.0.0.1:4173/api/health
```

## ۴. افزودن یک فایل Nginx کاملاً جداگانه (بدون دست زدن به فایل ۲ سایت دیگر!)
یک ساب‌دامین جدید مثل `api-rostamaneh.yourdomain.ir` بسازید و فقط فایل `/etc/nginx/sites-available/rostamaneh-api` را ایجاد کنید:
```nginx
server {
    listen 80;
    server_name api-rostamaneh.yourdomain.ir;

    location /api/ {
        proxy_pass http://127.0.0.1:4173;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
> **ایمنی ۱۰۰٪:** قبل از reload حتماً `sudo nginx -t` را اجرا کنید. فقط اگر `syntax is ok` بود `sudo systemctl reload nginx` را بزنید.

```bash
sudo ln -s /etc/nginx/sites-available/rostamaneh-api /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
# سپس فقط برای همین ساب‌دامین SSL بگیرید:
sudo certbot --nginx -d api-rostamaneh.yourdomain.ir
```

## ۵. متصل کردن فرانت‌اند بازی
در فایل `.env` ریشهٔ پروژه فرانت‌اند مقدار زیر را قرار دهید و `npm run build` بگیرید:
```env
VITE_API_URL=https://api-rostamaneh.yourdomain.ir
```
> کلیدهای `BAZAAR_ACCESS_TOKEN`، `MYKET_ACCESS_TOKEN` و `JWT_SECRET` **هرگز** در فرانت‌اند قرار نمی‌گیرند.
