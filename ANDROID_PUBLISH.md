# راهنمای ساخت خروجی APK / AAB برای کافه‌بازار و مایکت — «رستمانه»

پروژه با **Capacitor** و دو flavor اختصاصی **`cafebazaar`** و **`myket`** آماده شده است تا از یک کدبیس، دو خروجی مستقل و استاندارد بگیرید.

---

## ۱. پیش‌نیاز روی کامپیوتر
- **Java JDK 21** (روی سیستم شما نصب است ✅)
- **Android Studio** (برای نصب Android SDK و ساخت نهایی APK/AAB)

---

## ۲. ثبت ۴ محصول درون‌برنامه‌ای در پیشخوان کافه‌بازار و مایکت
دقیقاً با همین شناسه‌های SKU (بدون تغییر):
| شناسه (SKU) | عنوان | محتوا |
| :--- | :--- | :--- |
| `hero_pack` | صندوقِ پهلوان | ۱,۲۰۰ سکه + ۵ نوشدارو + ۵ پَرِ سیمرغ |
| `coins_small` | کیسهٔ ۶۰۰ سکه | ۶۰۰ سکه |
| `coins_medium` | صندوق ۱,۸۰۰ سکه | ۱,۸۰۰ سکه |
| `coins_mega` | گنجینهٔ ۴,۵۰۰ سکه | ۴,۵۰۰ سکه |

---

## ۳. وارد کردن کلید عمومی RSA فروشگاه‌ها
در فایل `android/app/build.gradle`:
- داخل flavor `cafebazaar`: مقدار `BAZAAR_RSA_KEY` را با کلید عمومی پیشخوان کافه‌بازار جایگزین کنید.
- داخل flavor `myket`: مقدار `MYKET_RSA_KEY` را با کلید عمومی پنل توسعه‌دهندگان مایکت جایگزین کنید.

سپس در فایل `android/app/src/main/java/ir/rostamaneh/game/IranStoreBillingPlugin.java`، پلاگین رسمی:
- **Poolakey** (کافه‌بازار) — `implementation 'com.github.cafebazaar.Poolakey:poolakey:2.2.0'`
- **Myket Billing** (مایکت) — `implementation 'com.github.myket.billing-client:billing-client:1.6.1'`
را متصل کنید تا `purchaseToken` واقعی را به فرانت‌اند و سپس اندپوینت امن `/api/purchases/verify` سرور ایران شما ارسال کند.

---

## ۴. ساخت Keystore امضای اپ (فقط یک‌بار!)
```bash
keytool -genkey -v -keystore rostamaneh-release.keystore -alias rostamaneh -keyalg RSA -keysize 2048 -validity 10000
```
> این فایل و رمزش را در جای کاملاً امن نگه دارید؛ بدون آن نمی‌توانید آپدیت‌های بعدی بازی را روی بازار و مایکت منتشر کنید!

---

## ۵. همگام‌سازی وب و ساخت فایل‌های نهایی APK / AAB
```bash
# هر بار پس از تغییر کدهای بازی:
npm run cap:sync

# باز کردن در Android Studio:
npm run android:open
```
یا مستقیم از ترمینال داخل پوشه `android/`:
```bash
# خروجی AAB کافه‌بازار:
./gradlew bundleCafebazaarRelease

# خروجی AAB مایکت:
./gradlew bundleMyketRelease

# خروجی APK تستی (Debug):
./gradlew assembleCafebazaarDebug
```
فایل‌های نهایی در مسیرهای زیر ساخته می‌شوند:
- `android/app/build/outputs/bundle/cafebazaarRelease/`
- `android/app/build/outputs/bundle/myketRelease/`

---

## ۶. اتصال به سرور ایران شما (اختیاری ولی پیشنهادی)
قبل از `npm run cap:sync` در فایل `.env` ریشه پروژه قرار دهید:
```env
VITE_API_URL=https://api-rostamaneh.yourdomain.ir
```
*(اگر این مقدار خالی باشد، بازی همچنان ۱۰۰٪ آفلاین روی اندروید اجرا می‌شود.)*
