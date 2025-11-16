/**
 * Скрипт импорта данных в PostgreSQL из JSON
 * 
 * Использование:
 * 1. Убедитесь что PostgreSQL DATABASE_URL активен в .env
 * 2. Убедитесь что миграции применены: npx prisma migrate dev
 * 3. Запустите: node scripts/import-to-postgres.js
 */

require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function importData() {
  try {
    console.log('🚀 Начало импорта данных в PostgreSQL...');
    
    // Читаем экспортированные данные
    const dataPath = path.join(__dirname, '..', 'migration-data.json');
    
    if (!fs.existsSync(dataPath)) {
      throw new Error('❌ Файл migration-data.json не найден! Сначала запустите migrate-mongodb-to-postgres.js');
    }
    
    console.log('📂 Чтение migration-data.json...');
    const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    
    console.log('\n📊 Статистика данных:');
    console.log(`- Пользователей: ${data.users?.length || 0}`);
    console.log(`- Подписок: ${data.follows?.length || 0}`);
    console.log(`- Постов: ${data.posts?.length || 0}`);
    console.log(`- Лайков: ${data.likes?.length || 0}`);
    console.log(`- Комментариев: ${data.comments?.length || 0}`);
    console.log(`- Чатов: ${data.chats?.length || 0}`);
    console.log(`- Сообщений: ${data.messages?.length || 0}`);
    console.log(`- Досок: ${data.boards?.length || 0}`);
    console.log(`- Категорий: ${data.categories?.length || 0}`);
    console.log(`- Тегов: ${data.tags?.length || 0}`);
    console.log(`- Тредов: ${data.threads?.length || 0}`);
    console.log(`- Ответов: ${data.replies?.length || 0}`);
    console.log(`- Медиафайлов: ${data.mediaFiles?.length || 0}`);
    console.log(`- Связей тред-тег: ${data.threadTags?.length || 0}`);
    console.log(`- Действий модераторов: ${data.modActions?.length || 0}`);
    console.log(`- Банов: ${data.bans?.length || 0}`);
    
    // Подключаемся к PostgreSQL
    await prisma.$connect();
    console.log('\n✅ Подключено к PostgreSQL');
    
    // ОЧИСТКА БАЗЫ ДАННЫХ (в обратном порядке зависимостей)
    console.log('\n🗑️  Очистка существующих данных...');
    await prisma.threadTag.deleteMany({});
    await prisma.modAction.deleteMany({});
    await prisma.ban.deleteMany({});
    await prisma.mediaFile.deleteMany({});
    await prisma.reply.deleteMany({});
    await prisma.thread.deleteMany({});
    await prisma.message.deleteMany({});
    await prisma.chat.deleteMany({});
    await prisma.comment.deleteMany({});
    await prisma.like.deleteMany({});
    await prisma.post.deleteMany({});
    await prisma.follows.deleteMany({});
    await prisma.tag.deleteMany({});
    await prisma.categories.deleteMany({});
    await prisma.board.deleteMany({});
    await prisma.user.deleteMany({});
    console.log('✅ База данных очищена');
    
    // Используем транзакцию для атомарности
    await prisma.$transaction(async (tx) => {
      
      // 1. Импорт пользователей
      if (data.users && data.users.length > 0) {
        console.log('\n👤 Импорт пользователей...');
        for (const user of data.users) {
          await tx.user.create({ data: user });
        }
        console.log(`✅ Импортировано пользователей: ${data.users.length}`);
      }
      
      // 2. Импорт подписок
      if (data.follows && data.follows.length > 0) {
        console.log('\n👥 Импорт подписок...');
        for (const follow of data.follows) {
          await tx.follows.create({ data: follow });
        }
        console.log(`✅ Импортировано подписок: ${data.follows.length}`);
      }
      
      // 3. Импорт постов
      if (data.posts && data.posts.length > 0) {
        console.log('\n📝 Импорт постов...');
        for (const post of data.posts) {
          await tx.post.create({ data: post });
        }
        console.log(`✅ Импортировано постов: ${data.posts.length}`);
      }
      
      // 4. Импорт лайков
      if (data.likes && data.likes.length > 0) {
        console.log('\n❤️ Импорт лайков...');
        for (const like of data.likes) {
          await tx.like.create({ data: like });
        }
        console.log(`✅ Импортировано лайков: ${data.likes.length}`);
      }
      
      // 5. Импорт комментариев
      if (data.comments && data.comments.length > 0) {
        console.log('\n💬 Импорт комментариев...');
        for (const comment of data.comments) {
          await tx.comment.create({ data: comment });
        }
        console.log(`✅ Импортировано комментариев: ${data.comments.length}`);
      }
      
      // 6. Импорт чатов
      if (data.chats && data.chats.length > 0) {
        console.log('\n💬 Импорт чатов...');
        for (const chat of data.chats) {
          await tx.chat.create({ data: chat });
        }
        console.log(`✅ Импортировано чатов: ${data.chats.length}`);
      }
      
      // 7. Импорт сообщений
      if (data.messages && data.messages.length > 0) {
        console.log('\n📨 Импорт сообщений...');
        for (const message of data.messages) {
          await tx.message.create({ data: message });
        }
        console.log(`✅ Импортировано сообщений: ${data.messages.length}`);
      }
      
      // 8. Импорт досок форума
      if (data.boards && data.boards.length > 0) {
        console.log('\n📋 Импорт досок...');
        for (const board of data.boards) {
          await tx.board.create({ data: board });
        }
        console.log(`✅ Импортировано досок: ${data.boards.length}`);
      }
      
      // 9. Импорт категорий
      if (data.categories && data.categories.length > 0) {
        console.log('\n📁 Импорт категорий...');
        for (const category of data.categories) {
          await tx.categories.create({ data: category });
        }
        console.log(`✅ Импортировано категорий: ${data.categories.length}`);
      }
      
      // 10. Импорт тегов
      if (data.tags && data.tags.length > 0) {
        console.log('\n🏷️ Импорт тегов...');
        for (const tag of data.tags) {
          await tx.tag.create({ data: tag });
        }
        console.log(`✅ Импортировано тегов: ${data.tags.length}`);
      }
      
      // 11. Импорт тредов форума
      if (data.threads && data.threads.length > 0) {
        console.log('\n🧵 Импорт тредов...');
        let importedCount = 0;
        let skippedCount = 0;
        for (const thread of data.threads) {
          try {
            // Проверяем что categoryId существует или null
            if (thread.categoryId) {
              const categoryExists = data.categories.find(c => c.id === thread.categoryId);
              if (!categoryExists) {
                console.log(`⚠️  Пропущен тред ${thread.shortId}: categoryId не найден`);
                thread.categoryId = null; // Устанавливаем null если категория не найдена
              }
            }
            await tx.thread.create({ data: thread });
            importedCount++;
          } catch (error) {
            console.log(`⚠️  Ошибка импорта треда ${thread.shortId}:`, error.message);
            skippedCount++;
          }
        }
        console.log(`✅ Импортировано тредов: ${importedCount}${skippedCount > 0 ? ` (пропущено: ${skippedCount})` : ''}`);
      }
      
      // 12. Импорт ответов в тредах
      if (data.replies && data.replies.length > 0) {
        console.log('\n💬 Импорт ответов...');
        for (const reply of data.replies) {
          await tx.reply.create({ data: reply });
        }
        console.log(`✅ Импортировано ответов: ${data.replies.length}`);
      }
      
      // 13. Импорт медиафайлов
      if (data.mediaFiles && data.mediaFiles.length > 0) {
        console.log('\n📷 Импорт медиафайлов...');
        for (const file of data.mediaFiles) {
          await tx.mediaFile.create({ data: file });
        }
        console.log(`✅ Импортировано медиафайлов: ${data.mediaFiles.length}`);
      }
      
      // 14. Импорт связей тред-тег
      if (data.threadTags && data.threadTags.length > 0) {
        console.log('\n🔗 Импорт связей тред-тег...');
        for (const threadTag of data.threadTags) {
          await tx.threadTag.create({ data: threadTag });
        }
        console.log(`✅ Импортировано связей: ${data.threadTags.length}`);
      }
      
      // 15. Импорт действий модераторов
      if (data.modActions && data.modActions.length > 0) {
        console.log('\n⚖️ Импорт действий модераторов...');
        for (const action of data.modActions) {
          await tx.modAction.create({ data: action });
        }
        console.log(`✅ Импортировано действий: ${data.modActions.length}`);
      }
      
      // 16. Импорт банов
      if (data.bans && data.bans.length > 0) {
        console.log('\n🚫 Импорт банов...');
        for (const ban of data.bans) {
          await tx.ban.create({ data: ban });
        }
        console.log(`✅ Импортировано банов: ${data.bans.length}`);
      }
      
    }, {
      maxWait: 60000, // 60 секунд
      timeout: 600000, // 10 минут (увеличено для большого объема данных)
    });
    
    console.log('\n✅ Импорт завершен успешно!');
    
    // Проверяем количество записей
    console.log('\n📊 Проверка данных в PostgreSQL:');
    const counts = {
      users: await prisma.user.count(),
      follows: await prisma.follows.count(),
      posts: await prisma.post.count(),
      likes: await prisma.like.count(),
      comments: await prisma.comment.count(),
      chats: await prisma.chat.count(),
      messages: await prisma.message.count(),
      boards: await prisma.board.count(),
      categories: await prisma.categories.count(),
      tags: await prisma.tag.count(),
      threads: await prisma.thread.count(),
      replies: await prisma.reply.count(),
      mediaFiles: await prisma.mediaFile.count(),
      threadTags: await prisma.threadTag.count(),
      modActions: await prisma.modAction.count(),
      bans: await prisma.ban.count()
    };
    
    console.log(`- Пользователей: ${counts.users}`);
    console.log(`- Подписок: ${counts.follows}`);
    console.log(`- Постов: ${counts.posts}`);
    console.log(`- Лайков: ${counts.likes}`);
    console.log(`- Комментариев: ${counts.comments}`);
    console.log(`- Чатов: ${counts.chats}`);
    console.log(`- Сообщений: ${counts.messages}`);
    console.log(`- Досок: ${counts.boards}`);
    console.log(`- Категорий: ${counts.categories}`);
    console.log(`- Тегов: ${counts.tags}`);
    console.log(`- Тредов: ${counts.threads}`);
    console.log(`- Ответов: ${counts.replies}`);
    console.log(`- Медиафайлов: ${counts.mediaFiles}`);
    console.log(`- Связей тред-тег: ${counts.threadTags}`);
    console.log(`- Действий модераторов: ${counts.modActions}`);
    console.log(`- Банов: ${counts.bans}`);
    
  } catch (error) {
    console.error('\n❌ Ошибка импорта:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
    console.log('\n🔌 Отключено от PostgreSQL');
  }
}

// Запуск
importData()
  .then(() => {
    console.log('\n🎉 Миграция завершена! Теперь можно использовать PostgreSQL.');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n💥 Критическая ошибка:', error);
    process.exit(1);
  });
