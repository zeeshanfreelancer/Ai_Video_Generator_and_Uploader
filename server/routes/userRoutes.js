import express from 'express';
import {
  getCurrentUser,
  updateUserProfile,
  updateUserPassword,
  deleteUserAccount,
  getUserById,
  getAllUsers,
  updateUserRole,
  uploadUserAvatar,
  resizeUserAvatar,
  deactivateUser,
  reactivateUser,
  searchUsers
} from '../controllers/userController.js';
import {
  validateUpdateProfile,
  validateChangePassword,
  validateIdParam,
  validateRoleUpdate,
  validateUserStatusUpdate,
  validateSearchQuery
} from '../middleware/validationMiddleware.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { checkAccountStatus } from '../middleware/checkAccountStatus.js';

import { upload } from '../middleware/fileUpload.js';

const router = express.Router();

// Apply protect middleware to all routes
router.use(protect);
router.use(checkAccountStatus);

// @desc    Get current user profile
// @route   GET /api/users/me
// @access  Private
router.get('/me', getCurrentUser);

// @desc    Update user profile
// @route   PUT /api/users/me
// @access  Private
router.put(
  '/me',
  upload.single('avatar'),  // Using centralized upload middleware
  resizeUserAvatar,
  validateUpdateProfile,
  updateUserProfile
);

// @desc    Update user password
// @route   PUT /api/users/update-password
// @access  Private
router.put(
  '/update-password',
  validateChangePassword,
  updateUserPassword
);

// @desc    Delete user account (soft delete)
// @route   DELETE /api/users/me
// @access  Private
router.delete('/me', deleteUserAccount);

// @desc    Search users
// @route   GET /api/users/search
// @access  Private
router.get('/search', validateSearchQuery, searchUsers);

// Admin-only routes
router.use(authorize('admin'));

// @desc    Get all users (with pagination)
// @route   GET /api/users
// @access  Private/Admin
router.get('/', getAllUsers);

// @desc    Get user by ID
// @route   GET /api/users/:id
// @access  Private/Admin
router.get('/:id', validateIdParam, getUserById);

// @desc    Update user role
// @route   PUT /api/users/:id/role
// @access  Private/Admin
router.put(
  '/:id/role',
  validateIdParam,
  validateRoleUpdate,
  updateUserRole
);

// @desc    Deactivate user account
// @route   PUT /api/users/:id/deactivate
// @access  Private/Admin
router.put(
  '/:id/deactivate',
  validateIdParam,
  validateUserStatusUpdate,
  deactivateUser
);

// @desc    Reactivate user account
// @route   PUT /api/users/:id/reactivate
// @access  Private/Admin
router.put(
  '/:id/reactivate',
  validateIdParam,
  validateUserStatusUpdate,
  reactivateUser
);

export default router;