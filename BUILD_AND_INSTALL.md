# Visual Project Creator — сборка и установка

Приложение — **одна HTML-доска** + оболочки:

| Платформа | Технология | Результат |
|-----------|------------|-----------|
| Windows   | Electron   | `.exe` (portable) или установщик NSIS |
| Android   | Capacitor  | `.apk` / `.aab` |
| iOS       | Capacitor  | Xcode → TestFlight / устройство |
| Любая     | PWA        | «Установить» из браузера |

---

## 0. Подготовка (один раз)

```bash
cd app-shell
npm install
```

Нужны: **Node.js 18+**, npm.

---

## 1. Windows (Electron)

На **Windows-ПК**:

```bash
cd app-shell
npm install
npm run dist:win
```

Готовые файлы: папка `app-shell/dist/`

- `VPC-1.0.0-win-x64.exe` — **portable** (можно на флешку, без установки)
- NSIS-установщик — ставит ярлык в меню Пуск

**Установка portable:** скачали → запустили `.exe`.

> Сборка Windows **на Linux/Mac** возможна, но для NSIS иногда нужны доп. пакеты. Надёжнее собирать на Windows.

Запуск без сборки (разработка):

```bash
npm start
```

---

## 2. Android (Capacitor)

### Что нужно
- Android Studio (с SDK)
- JDK 17+

### Шаги

```bash
cd app-shell
npm install
npx cap add android          # один раз
npx cap sync android
npx cap open android         # откроется Android Studio
```

В Android Studio:

1. Дождаться Gradle Sync  
2. **Build → Build Bundle(s) / APK(s) → Build APK(s)**  
3. APK: `app-shell/android/app/build/outputs/apk/debug/app-debug.apk`

Установка на телефон:

1. Включить «Установку из неизвестных источников»  
2. Скопировать APK на телефон → открыть → Установить  

Для Google Play нужен **release**-ключ и `.aab` (Build → Generate Signed Bundle).

---

## 3. iOS (Capacitor) — только Mac

### Что нужно
- Mac + Xcode
- Apple ID (бесплатно для своего iPhone; для App Store — платный Developer)

```bash
cd app-shell
npm install
npx cap add ios              # один раз
npx cap sync ios
npx cap open ios             # Xcode
```

В Xcode:

1. Выбрать Team (свой Apple ID)  
2. Подключить iPhone  
3. **Product → Run**  

Или Archive → Distribute для TestFlight / App Store.

---

## 4. PWA (без магазинов)

1. Выложить `www/` (или весь `artifacts/`) на **HTTPS**  
   (GitHub Pages, Netlify, Vercel, свой хостинг)  
2. Открыть сайт в Chrome / Safari / Edge  
3. Меню → **Установить приложение** / **На экран «Домой»**

Работает на Windows, Android, iOS (Safari).

---

## 5. Обновление контента приложения

После правок `visual-project-creator.html`:

```bash
cp ../visual-project-creator.html www/index.html
# Windows Electron — пересобрать:
npm run dist:win
# Mobile:
npx cap sync
```

---

## Ограничения

| Платформа | Ограничение |
|-----------|-------------|
| iOS | Сборка только на Mac; публикация в Store — аккаунт Apple Developer |
| Android | Debug APK без подписи не для Play Market |
| Облако WebDAV | В WebView иногда CORS; Electron обычно лучше |
| AI Anthropic | В браузере/WebView может мешать CORS; Electron проще |

---

## Быстрый выбор

- **Нужен Windows сейчас** → `npm run dist:win` на Windows  
- **Нужен Android** → Android Studio + `cap open android`  
- **Нужен iPhone** → Mac + Xcode  
- **Без сборки** → PWA с HTTPS  

Готовой подписанной IPA/APK из этого чата **выдать нельзя** (нужны ваши ключи Apple/Google и сборка на вашей машине). Структура проекта `app-shell/` — готовая основа под все три платформы.
