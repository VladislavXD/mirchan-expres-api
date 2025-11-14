const axios = require('axios');

const SOCKET_SERVICE_URL = process.env.SOCKET_SERVICE_URL || 'http://localhost:3002';

/**
 * Отправить событие конкретному пользователю через Socket.IO
 * @param {string} userId - ID пользователя
 * @param {string} event - Название события
 * @param {object} data - Данные для отправки
 */
async function emitToUser(userId, event, data) {
  try {
    const response = await axios.post(`${SOCKET_SERVICE_URL}/api/socket/emit`, {
      userId,
      event,
      data
    }, {
      timeout: 5000
    });
    
    return response.data.success;
  } catch (error) {
    console.error(`Failed to emit socket event to user ${userId}:`, error.message);
    return false;
  }
}

/**
 * Получить список онлайн пользователей
 * @returns {Promise<string[]>} Массив ID пользователей
 */
async function getOnlineUsers() {
  try {
    const response = await axios.get(`${SOCKET_SERVICE_URL}/api/socket/online-users`, {
      timeout: 5000
    });
    
    return response.data.onlineUsers || [];
  } catch (error) {
    console.error('Failed to get online users:', error.message);
    return [];
  }
}

/**
 * Проверить онлайн ли пользователь
 * @param {string} userId - ID пользователя
 * @returns {Promise<boolean>}
 */
async function isUserOnline(userId) {
  try {
    const response = await axios.get(`${SOCKET_SERVICE_URL}/api/socket/user-status/${userId}`, {
      timeout: 5000
    });
    
    return response.data.isOnline || false;
  } catch (error) {
    console.error(`Failed to check user ${userId} status:`, error.message);
    return false;
  }
}

/**
 * Проверить здоровье Socket.IO сервиса
 * @returns {Promise<object>}
 */
async function checkHealth() {
  try {
    const response = await axios.get(`${SOCKET_SERVICE_URL}/health`, {
      timeout: 5000
    });
    
    return response.data;
  } catch (error) {
    console.error('Socket service health check failed:', error.message);
    return { status: 'error', message: error.message };
  }
}

module.exports = {
  emitToUser,
  getOnlineUsers,
  isUserOnline,
  checkHealth
};
