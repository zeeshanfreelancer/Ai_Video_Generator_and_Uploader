import express from 'express';
import {
  register,
  login,
  logout,
  logoutAllDevices,
  getUserProfile,
  updateProfile,
  changePassword,
  deleteAccount,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerificationEmail,
  enableTwoFactorAuth,
  disableTwoFactorAuth,
  verifyTwoFactorAuth,
  getBackupCodes,
  generateNewBackupCodes
} from '../controllers/authController.js';
import {
  protect,
  verifiedOnly,
  twoFactorAuth
} from '../middleware/authMiddleware.js';
import {
  validateRegister,
  validateLogin,
  validateUpdateProfile,
  validateChangePassword,
  validateForgotPassword,
  validateResetPassword,
  validateTwoFactorCode,
  validateBackupCode
} from '../middleware/validationMiddleware.js';
import rateLimit from 'express-rate-limit';
import slowDown from 'express-slow-down';
import User from '../models/User.js';
import ErrorResponse from '../utils/errorResponse.js';
import bcrypt from 'bcryptjs';
import { generateToken, setTokenCookie } from '../utils/tokenUtils.js';

const router = express.Router();

// Rate limiting and speed limiting for security
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // limit each IP to 20 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false
});

const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000, // 15 minutes
  delayAfter: 5, // allow 5 requests to go at full-speed
  delayMs: 100 // 6th request has a 100ms delay, etc.
});

// Public routes
router.post(
  '/register',
  speedLimiter,
  authLimiter,
  validateRegister,
  register
);

router.post(
  '/login',
  speedLimiter,
  authLimiter,
  validateLogin,
  // Split the login into two steps:
  async (req, res, next) => {
    try {
      // Initial credential verification (email/password)
      const user = await User.findOne({ email: req.body.email })
        .select('+password +twoFactorEnabled');
      
      if (!user || !(await user.matchPassword(req.body.password))) {
        return next(new ErrorResponse('Invalid credentials', 401));
      }

      // Attach user to request for twoFactorAuth middleware
      req.user = user;
      next();
    } catch (error) {
      next(error);
    }
  },
  // Then verify 2FA if enabled
  twoFactorAuth,
  // Final login handler
  (req, res, next) => {
    // Generate token and send response
    const token = generateToken(req.user);
    setTokenCookie(res, token);
    
    res.status(200).json({
      success: true,
      token,
      requires2FA: false, // Already verified at this point
      user: req.user.getSafeProfile()
    });
  }
);

router.post(
  '/forgot-password',
  speedLimiter,
  authLimiter,
  validateForgotPassword,
  forgotPassword
);

router.post(
  '/reset-password',
  speedLimiter,
  authLimiter,
  validateResetPassword,
  resetPassword
);

router.get(
  '/verify-email/:token',
  speedLimiter,
  authLimiter,
  verifyEmail
);

router.post(
  '/resend-verification',
  speedLimiter,
  authLimiter,
  resendVerificationEmail
);

// Protected routes (require authentication)
router.use(protect); // All routes after this middleware will require authentication

// Basic authenticated routes
router.post('/logout', logout);
router.post('/logout-all', logoutAllDevices);
router.get('/me', getUserProfile);

// Profile management
router.put(
  '/profile',
  speedLimiter,
  validateUpdateProfile,
  updateProfile
);

router.put(
  '/password',
  speedLimiter,
  validateChangePassword,
  changePassword
);

router.delete(
  '/account',
  speedLimiter,
  deleteAccount
);

// Two-factor authentication routes
router.post(
  '/enable-2fa',
  verifiedOnly,
  speedLimiter,
  enableTwoFactorAuth
);

router.post(
  '/disable-2fa',
  verifiedOnly,
  speedLimiter,
  disableTwoFactorAuth
);

router.post(
  '/verify-2fa',
  verifiedOnly,
  speedLimiter,
  validateTwoFactorCode,
  verifyTwoFactorAuth
);

router.get(
  '/backup-codes',
  verifiedOnly,
  speedLimiter,
  getBackupCodes
);

router.post(
  '/generate-backup-codes',
  verifiedOnly,
  speedLimiter,
  generateNewBackupCodes
);

// Update the backup code verification route in authRoutes.js
router.post(
  '/verify-backup-code',
  verifiedOnly,
  speedLimiter,
  validateBackupCode,
  async (req, res, next) => {
    try {
      const { backupCode } = req.body;
      const user = await User.findById(req.user._id);

      if (!user) {
        return next(new ErrorResponse('User not found', 404));
      }

      if (!user.backupCodes || user.backupCodes.length === 0) {
        return next(new ErrorResponse('No backup codes available', 400));
      }

      // Find unused matching backup code
      const codeIndex = user.backupCodes.findIndex(
        code => !code.used && bcrypt.compareSync(backupCode, code.code)
      );

      if (codeIndex === -1) {
        return next(new ErrorResponse('Invalid backup code', 401));
      }

      // Mark code as used
      user.backupCodes[codeIndex].used = true;
      await user.save();

      // Generate new token
      const token = generateToken(user);
      setTokenCookie(res, token);

      res.status(200).json({
        success: true,
        token,
        message: 'Backup code verified successfully'
      });
    } catch (error) {
      next(error);
    }
  }
);

// Additional security routes
router.get('/sessions', verifiedOnly, (req, res) => {
  // Implementation for viewing active sessions
});

router.delete('/sessions/:sessionId', verifiedOnly, (req, res) => {
  // Implementation for revoking specific sessions
});

export default router;