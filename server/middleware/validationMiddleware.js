import { body, param, query, validationResult } from 'express-validator';
import User from '../models/User.js';
import mongoose from 'mongoose';

// Utility function to handle validation results
const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().reduce((acc, err) => {
      if (!acc[err.path]) {
        acc[err.path] = [];
      }
      acc[err.path].push(err.msg);
      return acc;
    }, {});

    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      errors: formattedErrors
    });
  }
  next();
};

// Common validation chains
const nameValidation = body('name')
  .trim()
  .notEmpty().withMessage('Name is required')
  .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2-50 characters')
  .matches(/^[a-zA-Z\s'-]+$/).withMessage('Name contains invalid characters');

const emailValidation = body('email')
  .trim()
  .notEmpty().withMessage('Email is required')
  .isEmail().withMessage('Please provide a valid email')
  .normalizeEmail()
  .isLength({ max: 100 }).withMessage('Email cannot exceed 100 characters');

const passwordValidation = body('password')
  .notEmpty().withMessage('Password is required')
  .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
  .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/)
  .withMessage('Password must contain at least: 1 uppercase, 1 lowercase, 1 number, and 1 special character');

const idParamValidation = param('id')
  .notEmpty().withMessage('ID parameter is required')
  .custom((value) => mongoose.Types.ObjectId.isValid(value))
  .withMessage('Invalid ID format');

// Validation middleware exports
export const validateRegister = [
  nameValidation,
  emailValidation.custom(async (email) => {
    const user = await User.findOne({ email });
    if (user) throw new Error('Email already in use');
  }),
  passwordValidation,
  body('confirmPassword')
    .notEmpty().withMessage('Please confirm your password')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match'),
  handleValidation
];

export const validateLogin = [
  // emailValidation,
  body('password').notEmpty().withMessage('Password is required'),
  handleValidation
];

export const validateUpdateProfile = [
  nameValidation.optional(),
  emailValidation.optional().custom(async (email, { req }) => {
    if (email) {
      const user = await User.findOne({ email });
      if (user && !user._id.equals(req.user._id)) {
        throw new Error('Email already in use by another account');
      }
    }
  }),
  body('avatar').optional().isURL().withMessage('Avatar must be a valid URL'),
  handleValidation
];

export const validateChangePassword = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  passwordValidation.custom((newPassword, { req }) => {
    if (newPassword === req.body.currentPassword) {
      throw new Error('New password must be different from current password');
    }
    return true;
  }),
  body('confirmPassword')
    .notEmpty().withMessage('Please confirm your password')
    .custom((value, { req }) => value === req.body.newPassword)
    .withMessage('Passwords do not match'),
  handleValidation
];

export const validateForgotPassword = [
  emailValidation,
  handleValidation
];

export const validateResetPassword = [
  param('resetToken').notEmpty().withMessage('Reset token is required'),
  passwordValidation,
  body('confirmPassword')
    .notEmpty().withMessage('Please confirm your password')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match'),
  handleValidation
];

export const validateIdParam = [
  idParamValidation,
  handleValidation
];

export const validateRoleUpdate = [
  body('role')
    .notEmpty().withMessage('Role is required')
    .isIn(['user', 'editor', 'admin']).withMessage('Invalid role specified'),
  handleValidation
];

export const validateSearchQuery = [
  query('q').optional().trim().isLength({ min: 2 }).withMessage('Search query must be at least 2 characters'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1-100'),
  handleValidation
];

export const validateUserStatusUpdate = [
  body('reason')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Reason cannot exceed 500 characters'),
  handleValidation
];

export const validateEmailVerification = [
  param('token').notEmpty().withMessage('Verification token is required'),
  handleValidation
];

export const validateAvatarUpload = [
  body('avatar')
    .notEmpty().withMessage('Avatar file is required')
    .custom((value, { req }) => req.file)
    .withMessage('Please upload an image file')
    .custom((value, { req }) => {
      if (!req.file.mimetype.startsWith('image')) {
        throw new Error('File must be an image');
      }
      return true;
    })
    .custom((value, { req }) => {
      if (req.file.size > process.env.MAX_FILE_UPLOAD) {
        throw new Error(`Image must be less than ${process.env.MAX_FILE_UPLOAD / 1000000}MB`);
      }
      return true;
    }),
  handleValidation
];

export const validateTwoFactorCode = [
  body('twoFactorCode')
    .notEmpty().withMessage('Two-factor authentication code is required')
    .isLength({ min: 6, max: 6 }).withMessage('Two-factor code must be exactly 6 digits')
    .matches(/^[0-9]+$/).withMessage('Two-factor code must contain only numbers'),
  handleValidation
];

export const validateBackupCode = [
  body('backupCode')
    .notEmpty().withMessage('Backup code is required')
    .isLength({ min: 8, max: 12 }).withMessage('Backup code must be 8-12 characters')
    .matches(/^[A-Z0-9]+$/).withMessage('Backup code must be alphanumeric and uppercase'),
  handleValidation
];