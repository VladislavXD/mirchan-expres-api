const axios = require('axios')

const verifyRecaptcha = async (req, res, next) => {
  const { recaptchaToken } = req.body

  if (!recaptchaToken) {
    req.validationErrors = req.validationErrors || []
    req.validationErrors.push('reCAPTCHA токен отсутствует')
    return next()
  }

  try {
    const response = await axios.post(
      'https://www.google.com/recaptcha/api/siteverify',
      null,
      {
        params: {
          secret: process.env.RECAPTCHA_SECRET_KEY,
          response: recaptchaToken,
        },
      }
    )

    const { success, score } = response.data

    if (!success || score < 0.5) {
      req.validationErrors = req.validationErrors || []
      req.validationErrors.push('reCAPTCHA проверка не пройдена')
      return next() // ← Продолжаем к контроллеру
    }

    req.recaptchaScore = score
    next()
  } catch (error) {
    console.error('reCAPTCHA verification error:', error)
    req.validationErrors = req.validationErrors || []
    req.validationErrors.push('Ошибка проверки reCAPTCHA')
    next()
  }
}

module.exports = { verifyRecaptcha }