# Руководство по миграции MongoDB → PostgreSQL

## 📋 Предварительные требования

1. **Резервная копия MongoDB** (обязательно!)
   ```bash
   mongodump --uri="mongodb://..." --out=./backup
   ```

2. **PostgreSQL DATABASE_URL** готов в `.env`
   ```bash
   # express-api/.env
   DATABASE_URL="postgres://0223a985e316690b5e81479fbfb6ac81b54b398c2a66341ad2f563a42ee04967:sk_a9W9Bed0xMqSAg6mjyHf7@db.prisma.io:5432/postgres?sslmode=require"
   ```

3. **Prisma CLI** установлен
   ```bash
   cd express-api
   npm install
   ```

---

## 🚀 Пошаговая миграция

### Шаг 1: Экспорт данных из MongoDB

**Действие:**
```bash
cd express-api
node scripts/migrate-mongodb-to-postgres.js
```

**Результат:**
- ✅ Создан файл `id-mapping.json` (карта ObjectId → UUID)
- ✅ Создан файл `migration-data.json` (все данные с новыми UUID)
- ✅ Консоль покажет количество экспортированных записей

**Проверка:**
```bash
# Убедитесь что файлы созданы
ls -lh migration-data.json id-mapping.json

# Посмотрите первые строки
head -n 20 migration-data.json
```

**⚠️ Важно:**
- Этот скрипт **НЕ** изменяет MongoDB (только читает)
- Убедитесь что все записи экспортированы (проверьте количество в консоли)
- Сохраните файлы `migration-data.json` и `id-mapping.json` (backup)

---

### Шаг 2: Подготовка PostgreSQL

**Действие 1: Убедитесь что DATABASE_URL указывает на PostgreSQL**
```bash
# В express-api/.env должно быть:
DATABASE_URL="postgres://..."

# НЕ должно быть:
# DATABASE_URL="mongodb://..."
```

**Действие 2: Регенерируйте Prisma Client**
```bash
cd express-api
npx prisma generate
```

**Результат:**
```
✔ Generated Prisma Client (v5.17.0) to ./node_modules/@prisma/client
```

**Действие 3: Создайте таблицы в PostgreSQL**
```bash
# Вариант 1: Миграция (рекомендуется для production)
npx prisma migrate dev --name init_postgresql

# Вариант 2: Прямое применение схемы (быстрее для dev)
npx prisma db push
```

**Проверка:**
```bash
# Откройте Prisma Studio и убедитесь что таблицы созданы (но пустые)
npx prisma studio
# Перейдите на localhost:5555 - должны видеть пустые таблицы
```

---

### Шаг 3: Импорт данных в PostgreSQL

**Действие:**
```bash
node scripts/import-to-postgres.js
```

**Процесс:**
```
🚀 Начало импорта данных в PostgreSQL...
📂 Чтение migration-data.json...

📊 Статистика данных:
- Пользователей: 150
- Подписок: 430
- Постов: 1240
...

✅ Подключено к PostgreSQL

👤 Импорт пользователей...
✅ Импортировано пользователей: 150

📝 Импорт постов...
✅ Импортировано постов: 1240

...

✅ Импорт завершен успешно!
```

**Результат:**
- ✅ Все данные импортированы в PostgreSQL
- ✅ ID конвертированы из ObjectId в UUID
- ✅ Все связи (foreign keys) сохранены
- ✅ Массивы (participants, views) корректно мигрированы

**Проверка:**
```bash
# Откройте Prisma Studio
npx prisma studio

# Проверьте:
# 1. Количество записей в каждой таблице
# 2. ID имеют формат UUID (например: 550e8400-e29b-41d4-a716-446655440000)
# 3. Связи работают (откройте пост → видите userId автора)
# 4. Массивы заполнены (откройте пост → views должен быть массив UUID)
```

---

### Шаг 4: Тестирование приложения

**Действие 1: Запустите сервер**
```bash
cd express-api
npm run dev
```

**Действие 2: Проверьте основные операции**

1. **Регистрация нового пользователя:**
   ```bash
   curl -X POST http://localhost:5000/api/users/register \
     -H "Content-Type: application/json" \
     -d '{"username":"testuser","email":"test@example.com","password":"Test123!"}'
   ```

2. **Логин:**
   ```bash
   curl -X POST http://localhost:5000/api/users/login \
     -H "Content-Type: application/json" \
     -d '{"email":"test@example.com","password":"Test123!"}'
   ```

3. **Получение постов:**
   ```bash
   curl http://localhost:5000/api/posts
   ```

4. **Создание поста** (требует токен):
   ```bash
   TOKEN="your_jwt_token_from_login"
   curl -X POST http://localhost:5000/api/posts \
     -H "Authorization: Bearer $TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"content":"Test post from PostgreSQL"}'
   ```

**Действие 3: Запустите фронтенд и протестируйте UI**
```bash
cd client-next
npm run dev
# Откройте http://localhost:3000
# Попробуйте: логин, создание поста, лайки, комментарии, чат
```

---

### Шаг 5: Обновление Socket.IO сервиса (chat-socket-service)

**⚠️ Важно:** Socket.IO сервис на Render также использует Prisma

**Действие 1: Обновите schema.prisma в chat-socket-service**
```bash
# Скопируйте новую схему PostgreSQL
cp express-api/prisma/schema.prisma chat-socket-service/prisma/schema.prisma
```

**Действие 2: Обновите DATABASE_URL на Render**
```bash
# В Render Dashboard → chat-socket-service → Environment
# Обновите переменную:
DATABASE_URL=postgres://0223a985e316690b5e81479fbfb6ac81b54b398c2a66341ad2f563a42ee04967:sk_a9W9Bed0xMqSAg6mjyHf7@db.prisma.io:5432/postgres?sslmode=require
```

**Действие 3: Передеплойте сервис**
```bash
# В Render Dashboard → chat-socket-service → Manual Deploy
# ИЛИ через Git:
git add .
git commit -m "Migrate to PostgreSQL"
git push origin main  # Render автоматически задеплоит
```

---

## 🔍 Проверка целостности данных

### Проверка 1: Количество записей

**Сравните с MongoDB:**
```javascript
// В MongoDB shell:
db.users.count()
db.posts.count()
db.likes.count()
db.comments.count()
db.chats.count()
db.messages.count()
```

**Сравните с PostgreSQL:**
```javascript
// В Prisma Studio или через Node.js:
const prisma = require('@prisma/client').PrismaClient();
const client = new prisma();

const counts = {
  users: await client.user.count(),
  posts: await client.post.count(),
  likes: await client.like.count(),
  comments: await client.comment.count(),
  chats: await client.chat.count(),
  messages: await client.message.count()
};
console.log(counts);
```

### Проверка 2: Связи (Foreign Keys)

```javascript
// Проверьте что связи работают
const postWithAuthor = await prisma.post.findFirst({
  include: { user: true }
});
console.log('Post author:', postWithAuthor.user.username);

const userWithPosts = await prisma.user.findFirst({
  include: { posts: true }
});
console.log('User posts count:', userWithPosts.posts.length);
```

### Проверка 3: Массивы

```javascript
// Проверьте массивы
const postWithViews = await prisma.post.findFirst({
  where: { views: { isEmpty: false } }
});
console.log('Post views:', postWithViews.views); // Должен быть массив UUID

const chatWithParticipants = await prisma.chat.findFirst();
console.log('Chat participants:', chatWithParticipants.participants); // Массив UUID
```

---

## ⚠️ Возможные проблемы

### Проблема 1: "Foreign key constraint failed"

**Причина:** Не все связанные записи были импортированы

**Решение:**
```bash
# 1. Очистите PostgreSQL
npx prisma migrate reset --force

# 2. Пересоздайте таблицы
npx prisma db push

# 3. Повторите импорт
node scripts/import-to-postgres.js
```

### Проблема 2: "Cannot read property 'views' of undefined"

**Причина:** В скрипте миграции не найден пост для обновления views

**Решение:**
Проверьте что в MongoDB есть все записи, запустите экспорт заново.

### Проблема 3: Импорт зависает

**Причина:** Транзакция слишком большая

**Решение:**
Откройте `import-to-postgres.js` и добавьте батч-импорт:
```javascript
// Вместо:
for (const user of data.users) {
  await tx.user.create({ data: user });
}

// Используйте:
const batchSize = 100;
for (let i = 0; i < data.users.length; i += batchSize) {
  const batch = data.users.slice(i, i + batchSize);
  await tx.user.createMany({ data: batch, skipDuplicates: true });
}
```

---

## 🎉 Финальная проверка

После успешной миграции убедитесь:

- ✅ Сервер запускается без ошибок
- ✅ Все API эндпоинты отвечают корректно
- ✅ Фронтенд работает (логин, посты, лайки, комментарии)
- ✅ Чат работает (реальное время через Socket.IO)
- ✅ Количество записей совпадает с MongoDB
- ✅ Foreign keys работают (можно получить связанные данные)
- ✅ Массивы работают (views, participants)

---

## 📦 Откат (если что-то пошло не так)

### Быстрый откат к MongoDB:

```bash
# 1. Измените DATABASE_URL обратно на MongoDB
# В express-api/.env:
DATABASE_URL="mongodb://..."

# 2. Регенерируйте Prisma Client
cd express-api
npx prisma generate

# 3. Перезапустите сервер
npm run dev

# Готово! Вы вернулись к MongoDB
```

---

## 📝 После миграции

1. **Удалите старые файлы** (после проверки):
   ```bash
   rm migration-data.json id-mapping.json
   ```

2. **Обновите документацию:**
   - Обновите README.md (укажите PostgreSQL)
   - Обновите .env.example (укажите PostgreSQL DATABASE_URL)
   - Обновите copilot-instructions.md (замените MongoDB на PostgreSQL)

3. **Настройте бэкапы PostgreSQL:**
   ```bash
   # Бэкап через pg_dump
   pg_dump $DATABASE_URL > backup.sql
   
   # ИЛИ через Prisma (если используется Prisma Accelerate)
   # Бэкапы создаются автоматически
   ```

---

## 📚 Дополнительные ресурсы

- [Prisma PostgreSQL Docs](https://www.prisma.io/docs/concepts/database-connectors/postgresql)
- [Prisma Migration Guide](https://www.prisma.io/docs/guides/migrate-to-prisma/migrate-from-mongodb)
- [PostgreSQL Arrays](https://www.postgresql.org/docs/current/arrays.html)

---

**Удачи с миграцией! 🚀**
