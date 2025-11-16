const rateLimit = require('express-rate-limit')

// Общий лимит для всех запросов
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 1000, // максимум 100 запросов с одного IP
  message: { error: 'Слишком много запросов с вашего IP, попробуйте позже' },
  standardHeaders: true,
  legacyHeaders: false,
})

// Строгий лимит для создания постов
const createPostLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 час
  max: 10, // максимум 10 постов в час
  message: { error: 'Вы создали слишком много постов. Подождите немного' },
  skipSuccessfulRequests: false,
})

// Лимит для комментариев
const createCommentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 30, // максимум 30 комментариев за 15 минут
  message: { error: 'Слишком много комментариев. Пожалуйста, подождите' },
})

// Лимит для лайков/дизлайков
const likeLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 минут
  max: 50, // максимум 50 лайков за 5 минут
  message: { error: 'Слишком много действий с лайками. Попробуйте через 15 мин' },
})

// Строгий лимит для аутентификации (защита от брутфорса)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 100, // максимум 5 попыток входа
  message: { error: 'Слишком много попыток входа. Попробуйте через 15 минут' },
  skipSuccessfulRequests: true, // не считать успешные попытки
})

// Лимит для регистрации
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 час
  max: 50, // максимум 10 регистраций с одного IP
  message: { error: 'Слишком много попыток регистрации' },
})

// Лимит для загрузки файлов
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 час
  max: 20, // максимум 20 загрузок в час
  message: { error: 'Слишком много загрузок файлов' },
})

// Лимит для подписок/отписок
const followLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 30, // максимум 30 действий за 15 минут
  message: { error: 'Слишком много действий с подписками' },
})

module.exports = {
  generalLimiter,
  createPostLimiter,
  createCommentLimiter,
  likeLimiter,
  authLimiter,
  registerLimiter,
  uploadLimiter,
  followLimiter,
}
