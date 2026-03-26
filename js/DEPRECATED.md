# DEPRECATED — هذا المجلد قديم ومهجور

هذا المجلد `js/` يحتوي على النسخة الأولى من كود المشروع قبل إعادة هيكلة المعمارية.
**لا تضف كود جديد هنا أبدًا.**

## الحالة الحالية

| الملف | الحالة | البديل |
|-------|--------|--------|
| `api.js` | ❌ مهجور | `src/api/ApiClient.js` |
| `app.js` | ❌ مهجور | Inline script in `index.html` |
| `router.js` | ❌ مهجور | `src/core/Router.js` |
| `cart.js` | ❌ مهجور | `src/services/cart.service.js` + `src/core/AppState.js` |
| `wishlist.js` | ❌ مهجور | `src/services/wishlist.service.js` |
| `loyalty.js` | ❌ مهجور | `src/services/user.service.js` |
| `notifications.js` | ❌ مهجور | `src/services/analytics.service.js` |
| `config.js` | ❌ مهجور | `src/config/env.js` |
| `size-advisor.js` | ❌ مهجور | `src/services/recommendation.service.js` |

## لماذا تُركت هذه الملفات؟

للحفاظ على استمرارية عمل أي أجزاء قديمة من `pages/` و `components/`
التي تستورد منها مباشرة. غير أن أي تطوير جديد يجب أن يتم في `src/` فقط.

## خطة الإزالة

1. نقل كل صفحات `pages/` التي تستخدم هذه الملفات إلى `src/views/`
2. تحديث `components/` القديمة لتستخدم `src/ui/`
3. حذف مجلد `js/` بالكامل بعد ذلك
