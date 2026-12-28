# مَجَرّتي المهني | MAJARATI AL-MIHANI

**تعلم، اجتهد، ابنِ عالمك.**

منصة تعليمية لطلاب السادس المهني، تجمع المواد الدراسية والاختبارات وجلسات التركيز ونظام النجوم وعالماً شخصياً ثلاثي الأبعاد يضم بيت الطالب ومزرعته.

## المزايا
- تسجيل حسابات الطلاب بالبريد الإلكتروني وكلمة المرور عبر Firebase Authentication.
- مواد دراسية واختبارات وبنوك أسئلة.
- نظام نجوم افتراضي، دون اشتراكات مدفوعة.
- حساب مطور منفصل بصلاحيات إدارية، مع رصيد غير محدود وإهداء النجوم للطلاب.
- بيت ومزرعة ثلاثية الأبعاد باستخدام Three.js، مع تدوير المشهد باللمس.
- حفظ ملف الطالب وتطويرات العالم في Cloud Firestore.
- تطبيق Android مبني بواسطة Capacitor.

## إعداد Firebase
1. افتح مشروع Firebase المرتبط بالتطبيق: `majarati-al-mihani-v2`.
2. تأكد من تفعيل **Authentication → Email/Password**.
3. أنشئ قاعدة **Cloud Firestore**.
4. انشر قواعد الأمان الموجودة في `firestore.rules` من تبويب Firestore → Rules، أو باستخدام Firebase CLI بعد تسجيل الدخول:
   `firebase deploy --only firestore:rules`
5. صلاحية المطور مرتبطة بعنوان البريد المحدد داخل `firestore.rules`. لا تغيّر هذا العنوان إلا إلى البريد الذي تملكه وتريد تخصيصه لحساب المطور.
6. لا تضع كلمات مرور أو مفاتيح خادم أو service account داخل ملفات الواجهة. ملف `config.js` يحتوي فقط إعدادات Firebase العامة الخاصة بتطبيق الويب.

## بناء تطبيق Android
يُنشئ GitHub Actions ملف APK تجريبياً عند كل تحديث مناسب على فرع `main`، أو عند تشغيل Workflow يدوياً.

1. افتح تبويب **Actions** في مستودع GitHub.
2. اختر **Build Android APK**.
3. افتح أحدث عملية بناء بعد اكتمالها.
4. من قسم **Artifacts** نزّل `majarati-al-mihani-debug-apk`.
5. فك ضغط الملف، ثم ثبّت `app-debug.apk` على جهاز Android.

## بناء الويب محلياً
```bash
npm install
npm run build
```

تُنسخ ملفات الويب إلى مجلد `www` ليستخدمها Capacitor عند بناء تطبيق Android.

## ملفات المشروع
- `index.html`: واجهة المنصة.
- `styles.css`: التصميم المتجاوب.
- `app.js`: تسجيل الدخول، المواد، الاختبارات، النجوم والعالم التفاعلي.
- `config.js`: إعدادات Firebase العامة.
- `firestore.rules`: قواعد صلاحيات Firestore.
- `scripts/build.mjs`: تجهيز ملفات الويب.
- `.github/workflows/android-apk.yml`: بناء APK آلياً.
- `capacitor.config.json`: إعدادات تطبيق Android.

> ملاحظة: نسخة APK التي ينتجها هذا المسار هي نسخة Debug للاختبار والتثبيت المباشر، وليست نسخة Release موقّعة للنشر على Google Play.
