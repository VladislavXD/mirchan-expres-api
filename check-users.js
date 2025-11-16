const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkUsers() {
  try {
    const count = await prisma.user.count();
    console.log(`📊 Всего пользователей в PostgreSQL: ${count}`);

    if (count > 0) {
      const users = await prisma.user.findMany({
        take: 5,
        select: {
          id: true,
          email: true,
          username: true,
          createdAt: true
        }
      });
      console.log('\n📝 Первые 5 пользователей:');
      console.table(users);
    } else {
      console.log('\n⚠️  База данных пустая! Нужно:');
      console.log('1. Создать нового пользователя через /register');
      console.log('2. Или мигрировать данные из MongoDB');
    }
  } catch (error) {
    console.error('❌ Ошибка:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkUsers();
