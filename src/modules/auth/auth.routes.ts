import { Router } from 'express';
import { AuthController } from './auth.controller';
import { validate } from '../../middleware/validate.middleware';
import { loginSchema, refreshTokenSchema } from './auth.validation';
import { auth } from '../../middleware/auth.middleware';
import { rateLimit } from 'express-rate-limit';

const authRouter = Router();

// Login rate limiter: Max 5 attempts per 15 minutes per IP to prevent brute-forcing
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: {
    success: false,
    message: 'Too many login attempts from this IP. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Route registration
authRouter.post('/login', loginLimiter, validate(loginSchema), AuthController.login);
authRouter.post('/refresh-token', validate(refreshTokenSchema), AuthController.refreshToken);
authRouter.post('/logout', auth, AuthController.logout);
authRouter.get('/me', auth, AuthController.me);

export default authRouter;
