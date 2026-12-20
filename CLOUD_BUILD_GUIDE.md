# راهنمای بیلد ابری اندروید «رستمانه: هفت‌خوان» (بدون نیاز به Android SDK روی ویندوز)

با این راهنما، **سرورهای رایگان GitHub Actions** به‌جای کامپیوتر شما، فایل‌های آمادهٔ نصب **کافه‌بازار** و **مایکت** (`.apk` و `.aab`) را در ۲ تا ۳ دقیقه می‌سازند.

---

## ۱. ساخت مخزن خصوصی (Private) در GitHub و آپلود پروژه

۱. وارد حساب کاربری خود در [github.com](https://github.com) شوید و یک مخزن جدید (**New Repository**) با وضعیت **Private** (خصوصی) بسازید — مثلاً `rostamaneh-game`.
۲. مطمئن شوید فایل `.gitignore` موجود در پروژه فایل‌های حساس (`.env`، `server/.env`، `server/data/` و `*.keystore`) را از آپلود شدن محافظت می‌کند (از قبل تنظیم شده است).
۳. در PowerShell ویندوز، دستورات زیر را اجرا کنید:

```powershell
cd "C:\Users\11\.gemini\antigravity\scratch\chrono-slash"
git init
git add .
git commit -m "Rostamaneh v1.0.0 ready for cloud build"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/rostamaneh-game.git
git push -u origin main
```

---

## ۲. گرفتن اولین APK قابل نصب برای تست روی گوشی (با یک کلیک!)

حتی **قبل از ساخت کلید امضای انتشار** هم می‌توانید نسخهٔ تست قابل نصب بگیرید:

۱. در مخزن گیت‌هاب خود به تب **Actions** بروید.
۲. از منوی سمت چپ **Build Rostamaneh Android (CafeBazaar & Myket)** را انتخاب کنید.
۳. روی دکمهٔ **Run workflow** بزنید (`build_mode` روی `auto` یا `debug` بماند).
۴. پس از حدود ۲–۳ دقیقه تیک سبز می‌خورد. روی همان اجرا کلیک کنید و از بخش **Artifacts** فایل زیپ را دانلود کنید:
   - `rostamaneh-cafebazaar-v1.0.0-debug.apk`
   - `rostamaneh-myket-v1.0.0-debug.apk`

این فایل‌ها را مستقیم روی گوشی اندرویدی نصب و بازی را تست کنید!

---

## ۳. ساخت کلید امضای رسمی (`release.keystore`) برای انتشار در کافه‌بازار و مایکت

بدون نیاز به Android Studio، با همان **Java 21** نصب‌شده روی کامپیوترتان کلید را بسازید:

```powershell
keytool -genkey -v -keystore "C:\rostamaneh-release.keystore" -alias rostamaneh -keyalg RSA -keysize 2048 -validity 10000
```

> **بسیار مهم:** فایل `rostamaneh-release.keystore` و رمزهایش را در یک جای امن (مثل گوگل‌درایو خصوصی یا فلش) نگه دارید. اگر گم شود دیگر نمی‌توانید آپدیت بازی را روی کافه‌بازار و مایکت منتشر کنید!

سپس در PowerShell کد Base64 کلید را کپی کنید:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\rostamaneh-release.keystore")) | Set-Clipboard
```

حالا در گیت‌هاب به مسیر زیر بروید:
**Settings → Secrets and variables → Actions → New repository secret**

و این کلیدها را اضافه کنید:

| نام Secret | مقدار |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | متن Base64 که در کلیپ‌بورد کپی شد |
| `ANDROID_KEYSTORE_PASSWORD` | رمز فروشگاه کلید (keystore password) |
| `ANDROID_KEY_ALIAS` | `rostamaneh` |
| `ANDROID_KEY_PASSWORD` | رمز کلید (key password) |
| `VITE_API_URL` *(اختیاری تا راه‌اندازی VPS)* | آدرس HTTPS بک‌اند ایزوله شما (مثلاً `https://api.yourdomain.ir`) |
| `BAZAAR_RSA_KEY` *(هنگام اتصال نهایی پرداخت)* | کلید RSA پنل توسعه‌دهندگان کافه‌بازار |
| `MYKET_RSA_KEY` *(هنگام اتصال نهایی پرداخت)* | کلید RSA پنل توسعه‌دهندگان مایکت |

بعد از ثبت این ۴ کلید امضا، با اجرای دوبارهٔ **Run workflow** (با `build_mode: auto` یا `release`)، هر ۴ فایل نهایی رسمی ساخته می‌شوند:
- `rostamaneh-cafebazaar-v1.0.0-release.apk`
- `rostamaneh-cafebazaar-v1.0.0-release.aab`
- `rostamaneh-myket-v1.0.0-release.apk`
- `rostamaneh-myket-v1.0.0-release.aab`

*(برای آپدیت‌های بعدی فقط کافی است `version_code` را یک عدد بالا ببرید: `2`, `3`, ... یا یک تگ مثل `v1.0.1` روی گیت‌هاب push کنید.)*

---

## ۴. چک‌لیست ۹ شناسه محصول (SKU) برای تعریف در پنل کافه‌بازار و مایکت

دقیقاً با همین نام‌های انگلیسی در هر دو مارکت ثبت کنید:

| SKU | عنوان محصول | قیمت پیشنهادی |
| --- | --- | --- |
| `rescue_pack` | بستهٔ نجات سریع | ۱۲,۰۰۰ تومان |
| `khan_welcome_pack` | پیشنهاد ویژهٔ ورود به خوان | ۱۹,۰۰۰ تومان |
| `khan_armory_chest` | صندوق ویژهٔ فتحِ خوان | ۳۹,۰۰۰ تومان |
| `hero_pack` | صندوقِ پهلوان | ۴۹,۰۰۰ تومان |
| `hero_unlock_esfandiar` | پکیج مستقیم اسفندیار رویین‌تن | ۷۹,۰۰۰ تومان |
| `hero_unlock_zal` | پکیج افسانه‌ای زال و سیمرغ | ۹۹,۰۰۰ تومان |
| `coins_small` | کیسهٔ ۶۰۰ سکه | ۲۵,۰۰۰ تومان |
| `coins_medium` | صندوق ۱,۸۰۰ سکه | ۵۹,۰۰۰ تومان |
| `coins_mega` | گنجینهٔ ۲,۲۰۰ سکه | ۷۵,۰۰۰ تومان |
