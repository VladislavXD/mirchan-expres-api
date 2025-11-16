/**
 * Скрипт миграции данных из MongoDB в PostgreSQL
 * 
 * Использование:
 * 1. Убедитесь что MongoDB DATABASE_URL активен в .env
 * 2. Запустите: node scripts/migrate-mongodb-to-postgres.js
 * 3. После успешной миграции обновите DATABASE_URL на PostgreSQL
 * 4. Запустите: npx prisma generate
 */

require('dotenv').config();
const { MongoClient } = require('mongodb');
const crypto = require('crypto');
const fs = require('fs');

// URL MongoDB из переменной DATABASE_URL
const mongoUrl = process.env.DATABASE_URL;

if (!mongoUrl) {
  console.error('❌ Ошибка: укажите DATABASE_URL (MongoDB) в .env');
  process.exit(1);
}

console.log('📊 Начало миграции данных из MongoDB...');
console.log('MongoDB URL:', mongoUrl.substring(0, 50) + '...');

// Подключение к MongoDB через нативный драйвер
let mongoClient;
let db;

// Для PostgreSQL нужно временно изменить схему или использовать отдельный клиент
// Будем использовать сырые SQL запросы через Prisma

// Mapping ObjectId -> UUID
const idMap = new Map();

function generateUUID() {
  return crypto.randomUUID();
}

function mapId(oldId) {
  if (!oldId) return null;
  if (!idMap.has(oldId)) {
    idMap.set(oldId, generateUUID());
  }
  return idMap.get(oldId);
}

async function migrateUsers() {
  console.log('\n👤 Миграция пользователей...');
  
  const users = await db.collection('User').find({}).toArray();
  console.log(`Найдено пользователей: ${users.length}`);
  
  const mappedUsers = users.map(user => ({
    id: mapId(user.id),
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
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updated: user.updated,
    bio: user.bio,
    location: user.location,
    lastSeen: user.lastSeen,
    googleId: user.googleId,
    provider: user.provider
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedUsers.length} пользователей`);
  return { users, mappedUsers };
}

async function migrateFollows() {
  console.log('\n👥 Миграция подписок...');
  
  const follows = await mongoClient.follows.findMany();
  console.log(`Найдено подписок: ${follows.length}`);
  
  const mappedFollows = follows.map(follow => ({
    id: mapId(follow.id),
    followerId: mapId(follow.followerId),
    followingId: mapId(follow.followingId),
    createdAt: follow.createdAt || new Date()
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedFollows.length} подписок`);
  return { follows, mappedFollows };
}

async function migratePosts() {
  console.log('\n📝 Миграция постов...');
  
  const posts = await mongoClient.post.findMany();
  console.log(`Найдено постов: ${posts.length}`);
  
  const mappedPosts = posts.map(post => ({
    id: mapId(post.id),
    content: post.content,
    imageUrl: post.imageUrl,
    emojiUrls: post.emojiUrls || [],
    authorId: mapId(post.authorId),
    views: (post.views || []).map(id => mapId(id)),
    createdAt: post.createdAt
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedPosts.length} постов`);
  return { posts, mappedPosts };
}

async function migrateLikes() {
  console.log('\n❤️ Миграция лайков...');
  
  const likes = await mongoClient.like.findMany();
  console.log(`Найдено лайков: ${likes.length}`);
  
  const mappedLikes = likes.map(like => ({
    id: mapId(like.id),
    userId: mapId(like.userId),
    postId: mapId(like.postId),
    createdAt: like.createdAt || new Date()
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedLikes.length} лайков`);
  return { likes, mappedLikes };
}

async function migrateComments() {
  console.log('\n💬 Миграция комментариев...');
  
  const comments = await mongoClient.comment.findMany();
  console.log(`Найдено комментариев: ${comments.length}`);
  
  const mappedComments = comments.map(comment => ({
    id: mapId(comment.id),
    content: comment.content,
    userId: mapId(comment.userId),
    postId: mapId(comment.postId),
    createdAt: comment.createdAt || new Date()
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedComments.length} комментариев`);
  return { comments, mappedComments };
}

async function migrateChats() {
  console.log('\n💬 Миграция чатов...');
  
  const chats = await mongoClient.chat.findMany();
  console.log(`Найдено чатов: ${chats.length}`);
  
  const mappedChats = chats.map(chat => ({
    id: mapId(chat.id),
    participants: (chat.participants || []).map(id => mapId(id)),
    lastMessage: chat.lastMessage,
    lastMessageAt: chat.lastMessageAt,
    createdAt: chat.createdAt,
    updatedAt: chat.updatedAt
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedChats.length} чатов`);
  return { chats, mappedChats };
}

async function migrateMessages() {
  console.log('\n📨 Миграция сообщений...');
  
  const messages = await mongoClient.message.findMany();
  console.log(`Найдено сообщений: ${messages.length}`);
  
  const mappedMessages = messages.map(message => ({
    id: mapId(message.id),
    content: message.content,
    senderId: mapId(message.senderId),
    chatId: mapId(message.chatId),
    isRead: message.isRead,
    createdAt: message.createdAt
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedMessages.length} сообщений`);
  return { messages, mappedMessages };
}

async function migrateBoards() {
  console.log('\n📋 Миграция досок форума...');
  
  const boards = await mongoClient.board.findMany();
  console.log(`Найдено досок: ${boards.length}`);
  
  const mappedBoards = boards.map(board => ({
    id: mapId(board.id),
    name: board.name,
    title: board.title,
    description: board.description,
    isNsfw: board.isNsfw,
    maxFileSize: board.maxFileSize,
    allowedFileTypes: board.allowedFileTypes || [],
    postsPerPage: board.postsPerPage,
    threadsPerPage: board.threadsPerPage,
    bumpLimit: board.bumpLimit,
    imageLimit: board.imageLimit,
    isActive: board.isActive,
    createdAt: board.createdAt
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedBoards.length} досок`);
  return { boards, mappedBoards };
}

async function migrateCategories() {
  console.log('\n📁 Миграция категорий...');
  
  const categories = await mongoClient.categories.findMany();
  console.log(`Найдено категорий: ${categories.length}`);
  
  const mappedCategories = categories.map(category => ({
    id: mapId(category.id),
    name: category.name,
    slug: category.slug,
    imageUrl: category.imageUrl,
    icon: category.icon,
    color: category.color,
    description: category.description,
    parentId: category.parentId ? mapId(category.parentId) : null,
    group: category.group
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedCategories.length} категорий`);
  return { categories, mappedCategories };
}

async function migrateTags() {
  console.log('\n🏷️ Миграция тегов...');
  
  const tags = await mongoClient.tag.findMany();
  console.log(`Найдено тегов: ${tags.length}`);
  
  const mappedTags = tags.map(tag => ({
    id: mapId(tag.id),
    name: tag.name,
    slug: tag.slug,
    icon: tag.icon,
    color: tag.color,
    description: tag.description,
    createdAt: tag.createdAt
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedTags.length} тегов`);
  return { tags, mappedTags };
}

async function migrateThreads() {
  console.log('\n🧵 Миграция тредов форума...');
  
  const threads = await mongoClient.thread.findMany();
  console.log(`Найдено тредов: ${threads.length}`);
  
  const mappedThreads = threads.map(thread => ({
    id: mapId(thread.id),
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
    isPinned: thread.isPinned,
    isLocked: thread.isLocked,
    isClosed: thread.isClosed,
    isArchived: thread.isArchived,
    replyCount: thread.replyCount,
    imageCount: thread.imageCount,
    uniquePosters: thread.uniquePosters,
    lastBumpAt: thread.lastBumpAt,
    createdAt: thread.createdAt,
    categoryId: thread.categoryId ? mapId(thread.categoryId) : null
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedThreads.length} тредов`);
  return { threads, mappedThreads };
}

async function migrateReplies() {
  console.log('\n💬 Миграция ответов в тредах...');
  
  const replies = await mongoClient.reply.findMany();
  console.log(`Найдено ответов: ${replies.length}`);
  
  const mappedReplies = replies.map(reply => ({
    id: mapId(reply.id),
    shortId: reply.shortId,
    threadId: mapId(reply.threadId),
    content: reply.content,
    authorName: reply.authorName,
    authorTrip: reply.authorTrip,
    posterHash: reply.posterHash,
    postNumber: reply.postNumber,
    imageCount: reply.imageCount,
    imageUrl: reply.imageUrl,
    imagePublicId: reply.imagePublicId,
    imageName: reply.imageName,
    imageSize: reply.imageSize,
    thumbnailUrl: reply.thumbnailUrl,
    replyTo: reply.replyTo || [],
    quotedBy: reply.quotedBy || [],
    isDeleted: reply.isDeleted,
    deletedAt: reply.deletedAt,
    createdAt: reply.createdAt
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedReplies.length} ответов`);
  return { replies, mappedReplies };
}

async function migrateMediaFiles() {
  console.log('\n📷 Миграция медиафайлов...');
  
  const mediaFiles = await mongoClient.mediaFile.findMany();
  console.log(`Найдено медиафайлов: ${mediaFiles.length}`);
  
  const mappedMediaFiles = mediaFiles.map(file => ({
    id: mapId(file.id),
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
    createdAt: file.createdAt
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedMediaFiles.length} медиафайлов`);
  return { mediaFiles, mappedMediaFiles };
}

async function migrateThreadTags() {
  console.log('\n🔗 Миграция связей тред-тег...');
  
  const threadTags = await mongoClient.threadTag.findMany();
  console.log(`Найдено связей: ${threadTags.length}`);
  
  const mappedThreadTags = threadTags.map(tt => ({
    id: mapId(tt.id),
    threadId: mapId(tt.threadId),
    tagId: mapId(tt.tagId)
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedThreadTags.length} связей`);
  return { threadTags, mappedThreadTags };
}

async function migrateModActions() {
  console.log('\n⚖️ Миграция действий модераторов...');
  
  const modActions = await mongoClient.modAction.findMany();
  console.log(`Найдено действий: ${modActions.length}`);
  
  const mappedModActions = modActions.map(action => ({
    id: mapId(action.id),
    moderatorId: mapId(action.moderatorId),
    action: action.action,
    targetType: action.targetType,
    targetId: action.targetId,
    reason: action.reason,
    duration: action.duration,
    createdAt: action.createdAt
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedModActions.length} действий`);
  return { modActions, mappedModActions };
}

async function migrateBans() {
  console.log('\n🚫 Миграция банов...');
  
  const bans = await mongoClient.ban.findMany();
  console.log(`Найдено банов: ${bans.length}`);
  
  const mappedBans = bans.map(ban => ({
    id: mapId(ban.id),
    ipHash: ban.ipHash,
    boardId: ban.boardId ? mapId(ban.boardId) : null,
    reason: ban.reason,
    moderatorId: mapId(ban.moderatorId),
    expiresAt: ban.expiresAt,
    isActive: ban.isActive,
    createdAt: ban.createdAt
  }));
  
  console.log(`✅ Маппинг завершён. Сохранено ${mappedBans.length} банов`);
  return { bans, mappedBans };
}

// Главная функция миграции
async function migrate() {
  try {
    console.log('\n🚀 Подключение к MongoDB...');
    await mongoClient.$connect();
    console.log('✅ Подключено к MongoDB');
    
    // Шаг 1: Миграция пользователей (без зависимостей)
    const usersData = await migrateUsers();
    
    // Шаг 2: Миграция подписок (зависит от пользователей)
    const followsData = await migrateFollows();
    
    // Шаг 3: Миграция постов (зависит от пользователей)
    const postsData = await migratePosts();
    
    // Шаг 4: Миграция лайков (зависит от пользователей и постов)
    const likesData = await migrateLikes();
    
    // Шаг 5: Миграция комментариев (зависит от пользователей и постов)
    const commentsData = await migrateComments();
    
    // Шаг 6: Миграция чатов
    const chatsData = await migrateChats();
    
    // Шаг 7: Миграция сообщений (зависит от чатов)
    const messagesData = await migrateMessages();
    
    // Шаг 8: Миграция досок форума
    const boardsData = await migrateBoards();
    
    // Шаг 9: Миграция категорий
    const categoriesData = await migrateCategories();
    
    // Шаг 10: Миграция тегов
    const tagsData = await migrateTags();
    
    // Шаг 11: Миграция тредов (зависит от досок и категорий)
    const threadsData = await migrateThreads();
    
    // Шаг 12: Миграция ответов (зависит от тредов)
    const repliesData = await migrateReplies();
    
    // Шаг 13: Миграция медиафайлов (зависит от тредов и ответов)
    const mediaFilesData = await migrateMediaFiles();
    
    // Шаг 14: Миграция связей тред-тег (зависит от тредов и тегов)
    const threadTagsData = await migrateThreadTags();
    
    // Шаг 15: Миграция действий модераторов (зависит от пользователей)
    const modActionsData = await migrateModActions();
    
    // Шаг 16: Миграция банов (зависит от пользователей и досок)
    const bansData = await migrateBans();
    
    // Сохранение маппинга в файл для справки
    const mappingFile = './id-mapping.json';
    const mappingData = {};
    idMap.forEach((uuid, objectId) => {
      mappingData[objectId] = uuid;
    });
    
    const fs = require('fs');
    fs.writeFileSync(mappingFile, JSON.stringify(mappingData, null, 2));
    console.log(`\n💾 Маппинг ID сохранён в ${mappingFile}`);
    
    // Вывод JSON для импорта в PostgreSQL
    const exportData = {
      users: usersData.mappedUsers,
      follows: followsData.mappedFollows,
      posts: postsData.mappedPosts,
      likes: likesData.mappedLikes,
      comments: commentsData.mappedComments,
      chats: chatsData.mappedChats,
      messages: messagesData.mappedMessages,
      boards: boardsData.mappedBoards,
      categories: categoriesData.mappedCategories,
      tags: tagsData.mappedTags,
      threads: threadsData.mappedThreads,
      replies: repliesData.mappedReplies,
      mediaFiles: mediaFilesData.mappedMediaFiles,
      threadTags: threadTagsData.mappedThreadTags,
      modActions: modActionsData.mappedModActions,
      bans: bansData.mappedBans
    };
    
    const exportFile = './migration-data.json';
    fs.writeFileSync(exportFile, JSON.stringify(exportData, null, 2));
    console.log(`\n💾 Данные экспортированы в ${exportFile}`);
    
    console.log('\n✅ Миграция завершена успешно!');
    console.log('\n📋 Следующие шаги:');
    console.log('1. Обновите DATABASE_URL на PostgreSQL в .env');
    console.log('2. Запустите: npx prisma migrate dev --name init');
    console.log('3. Запустите: node scripts/import-to-postgres.js');
    
  } catch (error) {
    console.error('\n❌ Ошибка миграции:', error);
    throw error;
  } finally {
    await mongoClient.$disconnect();
    console.log('\n🔌 Отключено от MongoDB');
  }
}

// Запуск
migrate()
  .then(() => {
    console.log('\n🎉 Готово!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n💥 Критическая ошибка:', error);
    process.exit(1);
  });
