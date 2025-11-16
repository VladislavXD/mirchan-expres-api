/**
 * Скрипт экспорта данных из MongoDB
 * Использует нативный MongoDB драйвер (не Prisma)
 * 
 * Использование:
 * 1. Убедитесь что DATABASE_URL указывает на MongoDB в .env
 * 2. Запустите: node scripts/export-from-mongodb.js
 */

require('dotenv').config();
const { MongoClient } = require('mongodb');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// URL MongoDB
const mongoUrl = process.env.DATABASE_URL;

if (!mongoUrl || !mongoUrl.includes('mongodb')) {
  console.error('❌ Ошибка: DATABASE_URL должен указывать на MongoDB');
  console.error('Текущий DATABASE_URL:', mongoUrl?.substring(0, 30) + '...');
  process.exit(1);
}

console.log('📊 Начало экспорта данных из MongoDB...');
console.log('MongoDB URL:', mongoUrl.substring(0, 50) + '...\n');

// Mapping ObjectId -> UUID
const idMap = new Map();

function generateUUID() {
  return crypto.randomUUID();
}

function mapId(oldId) {
  if (!oldId) return null;
  const idStr = oldId.toString();
  if (!idMap.has(idStr)) {
    idMap.set(idStr, generateUUID());
  }
  return idMap.get(idStr);
}

async function exportData() {
  const client = new MongoClient(mongoUrl);
  
  try {
    await client.connect();
    console.log('✅ Подключено к MongoDB\n');
    
    const db = client.db();
    const exportData = {};
    
    // 1. Users
    console.log('👤 Экспорт пользователей...');
    const users = await db.collection('User').find({}).toArray();
    console.log(`Найдено: ${users.length}`);
    exportData.users = users.map(user => ({
      id: mapId(user._id),
      email: user.email,
      password: user.password,
      name: user.name,
      username: user.username,
      status: user.status,
      avatarUrl: user.avatarUrl,
      avatarFrameUrl: user.avatarFrameUrl,
      backgroundUrl: user.backgroundUrl,
      usernameFrameUrl: user.usernameFrameUrl,
      dateOfBirth: user.dateOfBirth,
      role: user.role || 'user',
      isActive: user.isActive !== undefined ? user.isActive : true,
      createdAt: user.createdAt || new Date(),
      updated: user.updated || new Date(),
      bio: user.bio,
      location: user.location,
      lastSeen: user.lastSeen,
      googleId: user.googleId,
      provider: user.provider
    }));
    
    // 2. Follows
    console.log('\n👥 Экспорт подписок...');
    const follows = await db.collection('Follows').find({}).toArray();
    console.log(`Найдено: ${follows.length}`);
    exportData.follows = follows.map(follow => ({
      id: mapId(follow._id),
      followerId: mapId(follow.followerId),
      followingId: mapId(follow.followingId),
      createdAt: follow.createdAt || new Date()
    }));
    
    // 3. Posts
    console.log('\n📝 Экспорт постов...');
    const posts = await db.collection('Post').find({}).toArray();
    console.log(`Найдено: ${posts.length}`);
    exportData.posts = posts.map(post => ({
      id: mapId(post._id),
      content: post.content,
      imageUrl: post.imageUrl,
      emojiUrls: post.emojiUrls || [],
      authorId: mapId(post.authorId),
      views: (post.views || []).map(id => mapId(id)),
      createdAt: post.createdAt || new Date()
    }));
    
    // 4. Likes
    console.log('\n❤️ Экспорт лайков...');
    const likes = await db.collection('Like').find({}).toArray();
    console.log(`Найдено: ${likes.length}`);
    exportData.likes = likes.map(like => ({
      id: mapId(like._id),
      userId: mapId(like.userId),
      postId: mapId(like.postId),
      createdAt: like.createdAt || new Date()
    }));
    
    // 5. Comments
    console.log('\n💬 Экспорт комментариев...');
    const comments = await db.collection('Comment').find({}).toArray();
    console.log(`Найдено: ${comments.length}`);
    exportData.comments = comments.map(comment => ({
      id: mapId(comment._id),
      content: comment.content,
      userId: mapId(comment.userId),
      postId: mapId(comment.postId),
      createdAt: comment.createdAt || new Date()
    }));
    
    // 6. Chats
    console.log('\n💬 Экспорт чатов...');
    const chats = await db.collection('Chat').find({}).toArray();
    console.log(`Найдено: ${chats.length}`);
    exportData.chats = chats.map(chat => ({
      id: mapId(chat._id),
      participants: (chat.participants || []).map(id => mapId(id)),
      lastMessage: chat.lastMessage,
      lastMessageAt: chat.lastMessageAt,
      createdAt: chat.createdAt || new Date(),
      updatedAt: chat.updatedAt || new Date()
    }));
    
    // 7. Messages
    console.log('\n📨 Экспорт сообщений...');
    const messages = await db.collection('Message').find({}).toArray();
    console.log(`Найдено: ${messages.length}`);
    exportData.messages = messages.map(message => ({
      id: mapId(message._id),
      content: message.content,
      senderId: mapId(message.senderId),
      chatId: mapId(message.chatId),
      isRead: message.isRead || false,
      createdAt: message.createdAt || new Date()
    }));
    
    // 8. Boards
    console.log('\n📋 Экспорт досок форума...');
    const boards = await db.collection('Board').find({}).toArray();
    console.log(`Найдено: ${boards.length}`);
    exportData.boards = boards.map(board => ({
      id: mapId(board._id),
      name: board.name,
      title: board.title,
      description: board.description,
      isNsfw: board.isNsfw || false,
      maxFileSize: board.maxFileSize || 5242880,
      allowedFileTypes: board.allowedFileTypes || ["jpg", "jpeg", "png", "gif", "webp", "webm", "mp4"],
      postsPerPage: board.postsPerPage || 15,
      threadsPerPage: board.threadsPerPage || 10,
      bumpLimit: board.bumpLimit || 500,
      imageLimit: board.imageLimit || 150,
      isActive: board.isActive !== undefined ? board.isActive : true,
      createdAt: board.createdAt || new Date()
    }));
    
    // 9. Categories
    console.log('\n📁 Экспорт категорий...');
    const categories = await db.collection('Categories').find({}).toArray();
    console.log(`Найдено: ${categories.length}`);
    exportData.categories = categories.map(category => ({
      id: mapId(category._id),
      name: category.name,
      slug: category.slug,
      imageUrl: category.imageUrl,
      icon: category.icon,
      color: category.color,
      description: category.description,
      parentId: category.parentId ? mapId(category.parentId) : null,
      group: category.group
    }));
    
    // 10. Tags
    console.log('\n🏷️ Экспорт тегов...');
    const tags = await db.collection('Tag').find({}).toArray();
    console.log(`Найдено: ${tags.length}`);
    exportData.tags = tags.map(tag => ({
      id: mapId(tag._id),
      name: tag.name,
      slug: tag.slug,
      icon: tag.icon,
      color: tag.color,
      description: tag.description,
      createdAt: tag.createdAt || new Date()
    }));
    
    // 11. Threads
    console.log('\n🧵 Экспорт тредов форума...');
    const threads = await db.collection('Thread').find({}).toArray();
    console.log(`Найдено: ${threads.length}`);
    exportData.threads = threads.map(thread => ({
      id: mapId(thread._id),
      shortId: thread.shortId,
      slug: thread.slug,
      boardId: mapId(thread.boardId),
      subject: thread.subject,
      content: thread.content,
      authorName: thread.authorName,
      authorTrip: thread.authorTrip,
      posterHash: thread.posterHash,
      imageUrl: thread.imageUrl,
      imagePublicId: thread.imagePublicId,
      imageName: thread.imageName,
      imageSize: thread.imageSize,
      thumbnailUrl: thread.thumbnailUrl,
      isPinned: thread.isPinned || false,
      isLocked: thread.isLocked || false,
      isClosed: thread.isClosed || false,
      isArchived: thread.isArchived || false,
      replyCount: thread.replyCount || 0,
      imageCount: thread.imageCount || 0,
      uniquePosters: thread.uniquePosters || 1,
      lastBumpAt: thread.lastBumpAt || thread.createdAt || new Date(),
      createdAt: thread.createdAt || new Date(),
      categoryId: thread.categoryId ? mapId(thread.categoryId) : null
    }));
    
    // 12. Replies
    console.log('\n💬 Экспорт ответов в тредах...');
    const replies = await db.collection('Reply').find({}).toArray();
    console.log(`Найдено: ${replies.length}`);
    exportData.replies = replies.map(reply => ({
      id: mapId(reply._id),
      shortId: reply.shortId,
      threadId: mapId(reply.threadId),
      content: reply.content,
      authorName: reply.authorName,
      authorTrip: reply.authorTrip,
      posterHash: reply.posterHash,
      postNumber: reply.postNumber,
      imageCount: reply.imageCount || 0,
      imageUrl: reply.imageUrl,
      imagePublicId: reply.imagePublicId,
      imageName: reply.imageName,
      imageSize: reply.imageSize,
      thumbnailUrl: reply.thumbnailUrl,
      replyTo: reply.replyTo || [],
      quotedBy: reply.quotedBy || [],
      isDeleted: reply.isDeleted || false,
      deletedAt: reply.deletedAt,
      createdAt: reply.createdAt || new Date()
    }));
    
    // 13. MediaFiles
    console.log('\n📷 Экспорт медиафайлов...');
    const mediaFiles = await db.collection('MediaFile').find({}).toArray();
    console.log(`Найдено: ${mediaFiles.length}`);
    exportData.mediaFiles = mediaFiles.map(file => ({
      id: mapId(file._id),
      url: file.url,
      publicId: file.publicId,
      name: file.name,
      size: file.size,
      type: file.type,
      mimeType: file.mimeType,
      thumbnailUrl: file.thumbnailUrl,
      width: file.width,
      height: file.height,
      duration: file.duration,
      threadId: file.threadId ? mapId(file.threadId) : null,
      replyId: file.replyId ? mapId(file.replyId) : null,
      createdAt: file.createdAt || new Date()
    }));
    
    // 14. ThreadTags
    console.log('\n🔗 Экспорт связей тред-тег...');
    const threadTags = await db.collection('ThreadTag').find({}).toArray();
    console.log(`Найдено: ${threadTags.length}`);
    exportData.threadTags = threadTags.map(tt => ({
      id: mapId(tt._id),
      threadId: mapId(tt.threadId),
      tagId: mapId(tt.tagId)
    }));
    
    // 15. ModActions
    console.log('\n⚖️ Экспорт действий модераторов...');
    const modActions = await db.collection('ModAction').find({}).toArray();
    console.log(`Найдено: ${modActions.length}`);
    exportData.modActions = modActions.map(action => ({
      id: mapId(action._id),
      moderatorId: mapId(action.moderatorId),
      action: action.action,
      targetType: action.targetType,
      targetId: action.targetId,
      reason: action.reason,
      duration: action.duration,
      createdAt: action.createdAt || new Date()
    }));
    
    // 16. Bans
    console.log('\n🚫 Экспорт банов...');
    const bans = await db.collection('Ban').find({}).toArray();
    console.log(`Найдено: ${bans.length}`);
    exportData.bans = bans.map(ban => ({
      id: mapId(ban._id),
      ipHash: ban.ipHash,
      boardId: ban.boardId ? mapId(ban.boardId) : null,
      reason: ban.reason,
      moderatorId: mapId(ban.moderatorId),
      expiresAt: ban.expiresAt,
      isActive: ban.isActive !== undefined ? ban.isActive : true,
      createdAt: ban.createdAt || new Date()
    }));
    
    // Сохранение данных
    const dataPath = path.join(__dirname, '..', 'migration-data.json');
    const mappingPath = path.join(__dirname, '..', 'id-mapping.json');
    
    const mappingData = {};
    idMap.forEach((uuid, objectId) => {
      mappingData[objectId] = uuid;
    });
    
    fs.writeFileSync(dataPath, JSON.stringify(exportData, null, 2));
    fs.writeFileSync(mappingPath, JSON.stringify(mappingData, null, 2));
    
    console.log('\n✅ Экспорт завершен успешно!');
    console.log('\n📊 Статистика:');
    console.log(`- Пользователей: ${exportData.users.length}`);
    console.log(`- Подписок: ${exportData.follows.length}`);
    console.log(`- Постов: ${exportData.posts.length}`);
    console.log(`- Лайков: ${exportData.likes.length}`);
    console.log(`- Комментариев: ${exportData.comments.length}`);
    console.log(`- Чатов: ${exportData.chats.length}`);
    console.log(`- Сообщений: ${exportData.messages.length}`);
    console.log(`- Досок: ${exportData.boards.length}`);
    console.log(`- Категорий: ${exportData.categories.length}`);
    console.log(`- Тегов: ${exportData.tags.length}`);
    console.log(`- Тредов: ${exportData.threads.length}`);
    console.log(`- Ответов: ${exportData.replies.length}`);
    console.log(`- Медиафайлов: ${exportData.mediaFiles.length}`);
    console.log(`- Связей тред-тег: ${exportData.threadTags.length}`);
    console.log(`- Действий модераторов: ${exportData.modActions.length}`);
    console.log(`- Банов: ${exportData.bans.length}`);
    
    console.log('\n💾 Файлы сохранены:');
    console.log(`- ${dataPath}`);
    console.log(`- ${mappingPath}`);
    
  } catch (error) {
    console.error('\n❌ Ошибка экспорта:', error);
    throw error;
  } finally {
    await client.close();
    console.log('\n🔌 Отключено от MongoDB');
  }
}

exportData()
  .then(() => {
    console.log('\n🎉 Готово! Теперь можно импортировать в PostgreSQL:');
    console.log('1. Переключите DATABASE_URL на PostgreSQL в .env');
    console.log('2. Запустите: node scripts/import-to-postgres.js');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n💥 Критическая ошибка:', error);
    process.exit(1);
  });
