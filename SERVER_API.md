# Опциональный свой сервер

Приложение **полностью работает офлайн**. Сервер нужен только если пользователь сам укажет URL.

## Auth

- `POST /api/auth/register` body: `{ "email", "password", "name" }`
- `POST /api/auth/login` body: `{ "email", "password" }`
- Ответ: `{ "user": { "id", "email", "name" }, "token": "..." }`

## Projects (синхронизация / шаринг)

- `GET /api/projects` — список проектов пользователя  
  Header: `Authorization: Bearer <token>`
- `PUT /api/projects/:id` — сохранить проект  
  body: `{ "name", "nodes", "connections", "nextId", "view", "updated" }`
- `GET /api/projects/:id` — загрузить проект
- `POST /api/share` — создать ссылку на снимок  
  body: `{ "project": { ... } }` → `{ "id", "url" }`
- `GET /api/share/:id` — публичный снимок доски

Все эндпоинты опциональны. Если сервер недоступен — локальный режим без ошибок блокировки работы.

---

## Готовый пример сервера

В репозитории: папка [`server/`](./server/)

```bash
cd server
node server.js
# → http://127.0.0.1:8787
```

Без npm-зависимостей (только Node 18+). Подробности: `server/README.md`.
