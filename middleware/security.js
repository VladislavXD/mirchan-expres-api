const mongoSanitize = require('express-mongo-sanitize')
const helmet = require('helmet')

// Настройка Helmet для безопасности заголовков
const helmetConfig = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:", "http:"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
})

// Защита от NoSQL injection
const sanitizeData = mongoSanitize({
  replaceWith: '_',
  onSanitize: ({ req, key }) => {
    console.warn(`Попытка injection в ${req.path}: ключ ${key}`)
  },
})

// Защита от избыточных данных в запросе
const requestSizeLimit = (req, res, next) => {
  const maxSize = 10 * 1024 * 1024 // 10MB
  
  if (req.headers['content-length'] && parseInt(req.headers['content-length']) > maxSize) {
    return res.status(413).json({ 
      error: 'Размер запроса превышает допустимый лимит' 
    })
  }
  
  next()
}

// Защита от Bot/Crawler спама
const botProtection = (req, res, next) => {
  const userAgent = req.headers['user-agent'] || ''
  
  // Список подозрительных user-agents
  const suspiciousBots = [
    /bot/i,
    /crawler/i,
    /spider/i,
    /scraper/i,
  ]
  
  // Если это подозрительный бот и он пытается делать POST/PUT/DELETE
  if (req.method !== 'GET' && suspiciousBots.some(pattern => pattern.test(userAgent))) {
    console.warn(`Подозрительный бот заблокирован: ${userAgent}`)
    return res.status(403).json({ error: 'Доступ запрещён' })
  }
  
  next()
}

// Ограничение на количество параметров в запросе
const parameterPollutionProtection = (req, res, next) => {
  const maxParams = 50
  
  const totalParams = Object.keys(req.query).length + 
                      Object.keys(req.body || {}).length +
                      Object.keys(req.params).length
  
  if (totalParams > maxParams) {
    return res.status(400).json({ 
      error: 'Слишком много параметров в запросе' 
    })
  }
  
  next()
}

// IP-based временная блокировка
const ipBlockList = new Map() // В production использовать Redis

const checkIpBlock = (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress
  const blockInfo = ipBlockList.get(ip)
  
  if (blockInfo && blockInfo.until > Date.now()) {
    const minutesLeft = Math.ceil((blockInfo.until - Date.now()) / 60000)
    return res.status(403).json({ 
      error: `Ваш IP временно заблокирован. Подождите ${minutesLeft} минут`,
      reason: blockInfo.reason
    })
  }
  
  // Удаляем истёкшие блокировки
  if (blockInfo && blockInfo.until <= Date.now()) {
    ipBlockList.delete(ip)
  }
  
  next()
}

// Функция для блокировки IP
const blockIp = (ip, durationMinutes = 60, reason = 'Подозрительная активность') => {
  ipBlockList.set(ip, {
    until: Date.now() + (durationMinutes * 60000),
    reason
  })
  console.warn(`IP ${ip} заблокирован на ${durationMinutes} минут: ${reason}`)
}

// Очистка старых блокировок каждые 10 минут
setInterval(() => {
  const now = Date.now()
  for (const [ip, blockInfo] of ipBlockList.entries()) {
    if (blockInfo.until <= now) {
      ipBlockList.delete(ip)
    }
  }
}, 10 * 60 * 1000)

module.exports = {
  helmetConfig,
  sanitizeData,
  requestSizeLimit,
  botProtection,
  parameterPollutionProtection,
  checkIpBlock,
  blockIp,
}
