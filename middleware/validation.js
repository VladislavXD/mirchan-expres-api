const { body, validationResult } = require('express-validator')

// Middleware для обработки ошибок валидации
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      error: 'Ошибка валидации',
      details: errors.array() 
    })
  }
  next()
}

// Проверка на спам-слова и паттерны
const containsSpam = (text) => {
  if (!text) return false
  
  const spamPatterns = [
    /viagra|cialis|casino|lottery|jackpot/gi,
    /\b(free\s*money|click\s*here|buy\s*now)\b/gi,
    /(http|https):\/\/[^\s]+\.(ru|cn|xyz)/gi, // подозрительные домены
    /[A-Z]{10,}/, // много заглавных букв подряд
    /(.)\1{10,}/, // повторяющиеся символы (aaaaaaaaaa)
  ]
  
  return spamPatterns.some(pattern => pattern.test(text))
}

// Валидация создания поста
const validatePost = [
  body('content')
    .trim()
    .isLength({ min: 1, max: 5000 })
    .withMessage('Содержимое поста должно быть от 1 до 5000 символов')
    .custom((value) => {
      if (containsSpam(value)) {
        throw new Error('Обнаружен запрещённый контент')
      }
      return true
    }),
  
  body('boardId')
    .optional()
    .isString()
    .withMessage('Неверный формат boardId'),
  
  body('threadId')
    .optional()
    .isString()
    .withMessage('Неверный формат threadId'),
  
  handleValidationErrors
]

// Валидация создания комментария
const validateComment = [
  body('content')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Комментарий должен быть от 1 до 2000 символов')
    .custom((value) => {
      if (containsSpam(value)) {
        throw new Error('Обнаружен запрещённый контент')
      }
      return true
    }),
  
  body('postId')
    .isString()
    .notEmpty()
    .withMessage('postId обязателен'),
  
  handleValidationErrors
]

// Валидация регистрации
const validateRegister = [
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('Неверный формат email')
    .isLength({ max: 100 })
    .withMessage('Email слишком длинный'),
  
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Имя должно быть от 2 до 50 символов')
    .matches(/^[a-zA-Zа-яА-ЯёЁ0-9_-]+$/)
    .withMessage('Имя содержит недопустимые символы')
    .custom((value) => {
      if (containsSpam(value)) {
        throw new Error('Недопустимое имя пользователя')
      }
      return true
    }),
  
  body('password')
    .isLength({ min: 6, max: 100 })
    .withMessage('Пароль должен быть от 6 до 100 символов'),
  
  handleValidationErrors
]

// Валидация входа
const validateLogin = [
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('Неверный формат email'),
  
  body('password')
    .notEmpty()
    .withMessage('Пароль обязателен'),
  
  handleValidationErrors
]

// Валидация обновления профиля
const validateProfile = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Имя должно быть от 2 до 50 символов')
    .custom((value) => {
      if (containsSpam(value)) {
        throw new Error('Недопустимое имя')
      }
      return true
    }),
  
  body('bio')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Биография слишком длинная (максимум 500 символов)')
    .custom((value) => {
      if (containsSpam(value)) {
        throw new Error('Обнаружен запрещённый контент в биографии')
      }
      return true
    }),
  
  body('location')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Местоположение слишком длинное'),
  
  handleValidationErrors
]

// Защита от дублирования контента
const checkDuplicateContent = (model) => async (req, res, next) => {
  try {
    const { content } = req.body
    const userId = req.user?.userId
    
    if (!content || !userId) {
      return next()
    }
    
    // Проверяем, не создавал ли пользователь такой же контент в последние 5 минут
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)
    
    const duplicate = await model.findFirst({
      where: {
        userId,
        content,
        createdAt: {
          gte: fiveMinutesAgo
        }
      }
    })
    
    if (duplicate) {
      return res.status(429).json({ 
        error: 'Вы уже отправляли такое сообщение. Подождите немного' 
      })
    }
    
    next()
  } catch (error) {
    console.error('Ошибка проверки дубликатов:', error)
    next()
  }
}

module.exports = {
  validatePost,
  validateComment,
  validateRegister,
  validateLogin,
  validateProfile,
  checkDuplicateContent,
  handleValidationErrors,
}
