# Раздача: GitHub + APK + установщик с сайта

Пошагово с нуля. Аккаунт GitHub: **Dibrik1202**.

---

## 1. Создать репозиторий

1. https://github.com/new  
2. Name: `visual-project-creator`  
3. **Public**  
4. Create (без README, если заливаетe этот архив целиком)

## 2. Залить код

```bash
cd dist-ready
git init
git add .
git commit -m "Release v1.0.1 — Visual Project Creator"
git branch -M main
git remote add origin https://github.com/Dibrik1202/visual-project-creator.git
git push -u origin main
```

## 3. Сайт загрузок (GitHub Pages)

1. Settings → **Pages**  
2. Source: Deploy from branch  
3. Branch: `main`, folder: **/docs**  
4. Save  

Сайт: **https://dibrik1202.github.io/visual-project-creator/**

На сайте:
- кнопки Windows / APK (из Releases)
- веб-версия `/app/`
- политика конфиденциальности

## 4. Windows-установщик

На **Windows**:

```bash
npm install
npm run dist:win
```

В `dist/` появятся:
- portable `.exe`
- NSIS Setup `.exe`

Либо тег для CI:

```bash
git tag v1.0.1
git push origin v1.0.1
```

(workflow `.github/workflows/release-windows.yml`)

## 5. Android APK

```bash
npm install
npx cap add android
npx cap sync android
npx cap open android
```

Android Studio → **Build → Build APK(s)**  
Файл: `android/app/build/outputs/apk/debug/app-debug.apk`  
(для публикации в Play — signed **AAB**).

## 6. Release (чтобы сайт отдавал файлы)

1. GitHub → **Releases** → **Draft a new release**  
2. Tag: `v1.0.1`  
3. Прикрепить:
   - Windows `*.exe`
   - Android `*.apk`
4. **Publish release**

Кнопки на сайте начнут вести на эти файлы.

## 7. Проверка перед раздачей ссылки

- [ ] Сайт Pages открывается по HTTPS  
- [ ] `/app/` запускает доску  
- [ ] Release содержит `.exe` и `.apk`  
- [ ] Установка Windows на чистой машине  
- [ ] Установка APK на Android (неизвестные источники)  
- [ ] Гостевой вход и регистрация работают  

## Схема

```
Пользователь
    │
    ├─► Сайт Pages ──► веб / PWA
    │
    ├─► Сайт «Скачать Windows» ──► GitHub Release .exe
    │
    └─► Сайт «Скачать APK» ──► GitHub Release .apk
```
