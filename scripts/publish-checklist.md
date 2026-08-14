# Чеклист публикации

## 1. Создать репозиторий на GitHub

1. https://github.com/new  
2. Имя: `visual-project-creator`  
3. Public  
4. Create repository  

## 2. Залить код

```bash
cd dist-ready
git init
git add .
git commit -m "Initial release: Visual Project Creator"
git branch -M main
git remote add origin https://github.com/Dibrik1202/visual-project-creator.git
git push -u origin main
```

## 3. GitHub Pages (сайт загрузок)

1. Settings → Pages  
2. Source: Deploy from branch  
3. Branch: `main` / folder: `/docs`  
4. Save → сайт: `https://dibrik1202.github.io/visual-project-creator/`

## 4. Windows-установщик

На **Windows**:

```bash
npm install
npm run dist:win
```

Файлы в `dist/*.exe`.

Или: создайте tag `v1.0.0` и push — GitHub Actions соберёт Windows автоматически:

```bash
git tag v1.0.0
git push origin v1.0.0
```

## 5. Android APK

```bash
npx cap add android
npx cap sync android
npx cap open android
```

В Android Studio: Build → Build APK(s).  
Скопируйте `app-debug.apk` или signed release.

## 6. Release на GitHub

1. Releases → Draft a new release  
2. Tag: `v1.0.0`  
3. Title: `v1.0.0`  
4. Прикрепить:
   - Windows `.exe`
   - Android `.apk`
5. Publish release  

Сайт в `/docs` подхватит файлы с latest release.
