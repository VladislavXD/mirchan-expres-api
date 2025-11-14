const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const ChatController = require('../controllers/chat_controller');

// Все роуты требуют аутентификации
router.use(authenticateToken);

// Получить все чаты пользователя
router.get('/user/:userId', ChatController.getUserChats);

// Создать или получить чат с пользователем
router.post('/', ChatController.createOrGetChat);

// Получить конкретный чат
router.get('/:chatId', ChatController.getChatById);

// Проверить доступ к чату (для Socket.IO сервиса)
router.get('/:chatId/verify', ChatController.verifyAccess);

// Создать сообщение в чате
router.post('/:chatId/messages', ChatController.createMessage);

// Отметить сообщения как прочитанные
router.post('/messages/read', ChatController.markAsRead);

// Удалить чат
router.delete('/:chatId', ChatController.deleteChat);

module.exports = router;
