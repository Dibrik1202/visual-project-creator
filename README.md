# Visual Project Creator

Визуальная доска проектов (блоки, связи, статусы, AI, экспорт, WebDAV, опциональный сервер).  
**Local-first:** данные на устройстве. Сервер и облако — только по желанию пользователя.

**Версия:** 1.0.1

## Скачать

| Платформа | Где |
|-----------|-----|
| **Windows** | [Releases](https://github.com/Dibrik1202/visual-project-creator/releases/latest) → `.exe` |
| **Android APK** | [Releases](https://github.com/Dibrik1202/visual-project-creator/releases/latest) → `.apk` |
| **Сайт / PWA** | https://dibrik1202.github.io/visual-project-creator/ |
| **Веб в браузере** | https://dibrik1202.github.io/visual-project-creator/app/ |

## Быстрый старт без сборки

Откройте `www/index.html` в браузере → «Продолжить без аккаунта» или регистрация  
(пароль ≥ 8 символов, буква + цифра).

## Сборка

```bash
npm install
npm run sync-www          # скопировать HTML в www/
npm start                 # Electron (dev)
npm run dist:win          # Windows portable + NSIS → dist/*.exe
```

### Android APK

```bash
npx cap add android       # один раз
# скопируйте android-templates/network_security_config.xml в
# android/app/src/main/res/xml/ и укажите в AndroidManifest
npx cap sync android
npx cap open android      # Build → Build APK(s)
```

### Публикация релиза на GitHub

```bash
git tag v1.0.1
git push origin v1.0.1
# или вручную: Releases → Draft → прикрепить .exe и .apk
```

Сайт (`docs/`) подхватывает **latest** release автоматически.

## Структура

```
www/              — приложение + PWA
docs/             — сайт загрузок (GitHub Pages)
electron/         — оболочка Windows
server/           — опциональный backend (+ AI proxy)
android-templates/ — network_security_config.xml
build/icon.ico    — иконка установщика
```

## Лицензия

MIT — см. [LICENSE](./LICENSE)
