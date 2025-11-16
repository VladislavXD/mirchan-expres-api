const { prisma } = require("../prisma/prisma-client");
const bcrypt = require("bcryptjs");
const Jdenticon = require("jdenticon");
const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const { error } = require("console");
const {
  cloudinary,
  getPublicIdFromUrl,
  deleteFromCloudinary,
} = require("../utils/cloudinary");
const streamifier = require("streamifier");

async function uploadBufferToCloudinary(
  buffer,
  filename,
  folder = "mirchanAvatars"
) {
  const { cloudinary } = require("../utils/cloudinary");

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder, // папка, куда сохраняется файл
        public_id: filename,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
}

const UserController = {
  register: async (req, res) => {
    const { name, password, email } = req.body;
    const errors = []

    if (!email || !password || !name) {
      errors.push("Заполните все поля");

    }

    if (req.validationErrors && req.validationErrors.length > 0) {
        errors.push(...req.validationErrors)
    }

    try {
      const userExists = await prisma.user.findUnique({ where: { email } });

      if (userExists) {
        errors.push("Данный пользователь существует");
      }
      if (errors.length > 0) {
        return res.status(400).json({
          errors: errors,
          error: errors[0]
        })
      }

      const passHash = await bcrypt.hash(password, 10);

      const avatarName = `${name}_${Date.now()}`;
      const png = Jdenticon.toPng(avatarName, 200);

      const uploadResult = await uploadBufferToCloudinary(png, avatarName);

      const user = await prisma.user.create({
        data: {
          email,
          password: passHash,
          name,
          avatarUrl: uploadResult.secure_url, // URL загруженного изображения
        },
      });

      res.json(user);
    } catch (err) {
      console.error("Register Error", err);
      res.status(500).json({ error: "Internal server error" });
    }
  },

  // Новый метод для Google OAuth синхронизации
  googleSync: async (req, res) => {
    const { email, name, avatarUrl, googleId } = req.body;

    if (!email || !googleId) {
      return res.status(400).json({ error: "Email и Google ID обязательны" });
    }

    try {
      // Проверяем, существует ли пользователь с таким email или googleId
      let user = await prisma.user.findFirst({
        where: {
          OR: [{ email }, { googleId }],
        },
      });

      if (user) {
        // Обновляем существующего пользователя
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            googleId,
            provider: "google",
            name: name || user.name,
            avatarUrl: avatarUrl || user.avatarUrl,
            lastSeen: new Date(),
          },
        });
      } else {
        // Создаем нового пользователя
        user = await prisma.user.create({
          data: {
            email,
            name: name || email.split("@")[0],
            avatarUrl,
            googleId,
            provider: "google",
            lastSeen: new Date(),
          },
        });
      }

      // Создаем JWT токен
      const token = jwt.sign({ userId: user.id }, process.env.SECRET_KEY, {
        expiresIn: "30d",
      });

      res.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          avatarUrl: user.avatarUrl,
          provider: user.provider,
        },
        token,
      });
    } catch (err) {
      console.error("Google sync error:", err);
      res.status(500).json({ error: "Ошибка синхронизации с Google" });
    }
  },

  login: async (req, res) => {
    const { email, password } = req.body;
    const errors = []

    if (!email || !password) {
      errors.push("Заполните все поля");
    }

    try {
      // проверка почты
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return res.status(400).json({
          errors: ["Неверный логин или пароль"],
          error: "Неверный логин или пароль"
        });
      }

      // проверка пароля
      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        return res.status(400).json({
          errors: ["Неверный логин или пароль"],
          error: "Неверный логин или пароль"
        });
      }
      // jwt token
      const token = jwt.sign({ userId: user.id }, process.env.SECRET_KEY);

      res.json({ token });
    } catch (err) {
      console.log("Login Error", err);

      res.status(500).json({ error: "Internal server error" });
    }
  },
  getUserById: async (req, res) => {
    const { id } = req.params;
    const userId = req.user?.userId || null;

    try {
      const user = await prisma.user.findUnique({
        where: { id },
        include: {
          post: {
            include: { comments: true, likes: true, author: true },
          },
          followers: {
            include: {
              follower: true,
            },
          },
          following: {
            include: {
              following: true,
            },
          },
          comments: {
            include: {
              post: { include: { author: true, comments: true, likes: true } },
            },
          },
          likes: {
            include: {
              post: { include: { author: true, comments: true, likes: true } },
            },
          },
        },
      });

      if (!user) {
        return res.status(400).json({ error: "Пользователь не найден" });
      }

      let isFollow = false;
      if (userId) {
        const follow = await prisma.follows.findFirst({
          where: {
            AND: [{ followerId: userId }, { followingId: id }],
          },
        });
        if (follow) {
          isFollow = true;
        }
      }

      console.log(`Getting user ${id}, isFollow: ${isFollow}`);
      res.json({ ...user, isFollow: isFollow });
    } catch (err) {
      console.log("Get current error ", err);

      res.status(500).json({ error: "Internal server error" });
    }
  },
  updateUser: async (req, res) => {
    const { id } = req.params;
    const {
      email,
      name,
      dateOfBirth,
      bio,
      location,
      avatarFrameUrl,
      usernameFrameUrl,
      backgroundUrl,
      status,
      username,
    } = req.body;

    if (id !== req.user.userId) {
      return res.status(403).json({ error: "Нет доступа" });
    }

    try {
      const existingUser = await prisma.user.findUnique({ where: { id } });

      if (!existingUser) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }
      if (email && email !== existingUser.email) {
        const emailUser = await prisma.user.findFirst({ where: { email } });
        if (emailUser && emailUser.id !== id) {
          return res.status(400).json({ error: "Почта уже используется" });
        }
      }

      if (username && username !== existingUser.username) {
        const usernameExists = await prisma.user.findFirst({
          where: {
            username: username,
            id: { not: id },
          },
        });
        if (usernameExists) {
          return res.status(400).json({ error: "уже занято" });
        }

        if (username.length < 3) {
          return res
            .status(400)
            .json({
              error: "Имя пользователя должно содержать минимум 3 символа",
            });
        }

        if (username.length > 20) {
          return res
            .status(400)
            .json({
              error: "Имя пользователя не может быть длиннее 20 символов",
            });
        }


        const usernameRegex = /^[a-zA-Z0-9_-]+$/;
        if (!usernameRegex.test(username)) {
          return res
            .status(400)
            .json({
              error:
                "Имя пользователя может содержать только буквы, цифры, _ и -",
            });
        }
      }

      let newAvatarUrl = existingUser.avatarUrl; // Сохраняем текущий URL по умолчанию

      // Загрузка нового аватара, если есть файл
      if (req.file) {
        if (!req.file.buffer) {
          console.error("File buffer is missing! Check multer configuration.");
          return res.status(400).json({ error: "Ошибка загрузки файла" });
        }

        try {
          // 1. Удаляем старый аватар из Cloudinary (если он есть)
          if (existingUser.avatarUrl) {
            const publicId = getPublicIdFromUrl(existingUser.avatarUrl);
            console.log("Old avatar public_id:", publicId);

            if (publicId) {
              const deleteResult = await deleteFromCloudinary(publicId);
              console.log("Delete old avatar result:", deleteResult);
            }
          }

          // 2. Загружаем новый аватар
          const avatarName = `${name || existingUser.name}_${Date.now()}`;

          const uploadResult = await uploadBufferToCloudinary(
            req.file.buffer,
            avatarName,
            "mirchanAvatars"
          );

          newAvatarUrl = uploadResult.secure_url;
        } catch (uploadError) {
          console.error("Error uploading new avatar:", uploadError);
          return res.status(500).json({ error: "Ошибка загрузки аватара" });
        }
      }

      // Обновление пользователя.
      const updatedUser = await prisma.user.update({
        where: { id },
        data: {
          ...(email && { email }),
          ...(name && { name }),
          ...(status && { status }),
          ...(username && { username }),
          ...(newAvatarUrl !== existingUser.avatarUrl && {
            avatarUrl: newAvatarUrl,
          }),
          ...(dateOfBirth && { dateOfBirth }),
          ...(bio && { bio }),
          ...(location && { location }),
          ...(avatarFrameUrl &&
            avatarFrameUrl !== existingUser.avatarFrameUrl && {
              avatarFrameUrl,
            }),
          ...(usernameFrameUrl &&
            usernameFrameUrl !== existingUser.usernameFrameUrl && {
              usernameFrameUrl,
            }),
          ...(backgroundUrl &&
            backgroundUrl !== existingUser.backgroundUrl && { backgroundUrl }),
        },
      });

      console.log("User updated successfully:", updatedUser.id);
      res.json(updatedUser);
    } catch (err) {
      console.error("error user update ", err);
      res.status(500).json({ error: "Internal server error" });
    }
  },

  currentUser: async (req, res) => {
    try {
      const user = await prisma.user.findUnique({
        where: {
          id: req.user.userId,
        },
        include: {
          followers: {
            include: {
              follower: true,
            },
          },
          following: {
            include: {
              following: true,
            },
          },
          post: {
            include: { comments: true, likes: true, author: true },
          },
          comments: {
            include: {
              post: { include: { author: true, comments: true, likes: true } },
            },
          },
          likes: {
            include: {
              post: { include: { author: true, comments: true, likes: true } },
            },
          },
        },
      });

      if (!user) {
        return res.status(400).json({ error: "Не удалось найти пользователя" });
      }
      res.json(user);
    } catch (err) {
      console.log("get cuttent error", err);
      res.status(500).json({ error: "Internal server error" });
    }
  },

  searchUsers: async (req, res) => {
    try {
      const { query } = req.query;

      // Утилита Unicode-нормализации: NFKD, удаление диакритики и не-букв/цифр, toLowerCase
      const normalize = (str = "") =>
        str
          .normalize("NFKD")
          .replace(/\p{Diacritic}/gu, "")
          .replace(/[^\p{Letter}\p{Number}]+/gu, "")
          .toLowerCase();

      const raw = (query || "").toString().trim();
      const isMention = raw.startsWith("@");
      const qClean = raw.replace(/^@/, "");
      const qNorm = normalize(qClean);

      const LIMIT = 12;

      // Блокируем слишком короткие запросы, кроме явного упоминания @x
      if (!qClean || (qNorm.length < 2 && !(isMention && qClean.length >= 1))) {
        return res.json([]);
      }

      // Первичный быстрый поиск по БД (name/email contains, case-insensitive)
      // Для @-запросов усиливаем startsWith для имени в пост-фильтре ниже
      const primary = await prisma.user.findMany({
        where: {
          OR: [
            { name: { contains: qClean, mode: "insensitive" } },
            { email: { contains: qClean, mode: "insensitive" } },
          ],
        },
        take: LIMIT,
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
          bio: true,
          followers: true,
        },
      });

      // Если результатов мало, делаем расширенный набор кандидатов и фильтруем по нормализованным строкам
      let results = primary;
      if (results.length < LIMIT) {
        const candidates = await prisma.user.findMany({
          where: {},
          take: 200,
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            bio: true,
            followers: true,
          },
        });

        const seen = new Set(results.map((u) => u.id));
        const extra = candidates.filter((u) => {
          if (seen.has(u.id)) return false;
          const nName = normalize(u.name || "");
          const nEmail = normalize(u.email || "");
          if (isMention) {
            // Для упоминаний требуем совпадение префикса в нормализованном имени
            return nName.startsWith(qNorm);
          }
          return nName.includes(qNorm) || nEmail.includes(qNorm);
        });

        results = [...results, ...extra].slice(0, LIMIT);
      }

      // Сортировка: при @ сначала точные/префиксные совпадения имени
      if (isMention) {
        results.sort((a, b) => {
          const an = normalize(a.name || "");
          const bn = normalize(b.name || "");
          const aScore = an.startsWith(qNorm) ? 0 : an.includes(qNorm) ? 1 : 2;
          const bScore = bn.startsWith(qNorm) ? 0 : bn.includes(qNorm) ? 1 : 2;
          return aScore - bScore;
        });
      }

      const usersWithFollowCount = results.map((user) => ({
        id: user.id,
        name: user.name,
        avatarUrl: user.avatarUrl,
        bio: user.bio,
        followersCount: user.followers?.length || 0,
      }));

      res.json(usersWithFollowCount);
    } catch (err) {
      console.log("Search users error", err);
      res.status(500).json({ error: "Ошибка поиска" });
    }
  },
};

module.exports = UserController;
