import User from '../models/User.js';
import asyncHandler from 'express-async-handler';
import { generateToken } from '../utils/tokenUtils.js';
import { uploadToCloudinary } from '../utils/cloudinary.js';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// @desc    Get current user profile
// @route   GET /api/users/me
// @access  Private
export const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .select('-password -resetPasswordToken -resetPasswordExpire -emailVerificationToken -emailVerificationExpires')
    .populate('youtubeChannels', 'title thumbnail channelId');

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  res.status(200).json({
    success: true,
    data: user
  });
});

// @desc    Update user profile
// @route   PUT /api/users/me
// @access  Private
export const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Handle file upload if avatar exists in request
  if (req.file) {
    // Upload to Cloudinary or process locally
    const result = await uploadToCloudinary(req.file.path);
    user.avatar = result.secure_url;
    
    // Delete file from server
    fs.unlinkSync(req.file.path);
  }

  // Update fields
  user.name = req.body.name || user.name;
  
  // If email is being updated
  if (req.body.email && req.body.email !== user.email) {
    const emailExists = await User.findOne({ email: req.body.email });
    if (emailExists) {
      res.status(400);
      throw new Error('Email already in use');
    }
    user.email = req.body.email;
    user.isVerified = false; // Require email verification if email changed
  }

  const updatedUser = await user.save();

  // Generate new token if email was changed
  const token = req.body.email ? generateToken(updatedUser._id) : undefined;

  res.status(200).json({
    success: true,
    data: {
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      avatar: updatedUser.avatar,
      role: updatedUser.role,
      isVerified: updatedUser.isVerified,
      token: token // Only sent if email was changed
    }
  });
});

// @desc    Update user password
// @route   PUT /api/users/update-password
// @access  Private
export const updateUserPassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('+password');

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Check current password
  const isMatch = await user.matchPassword(req.body.currentPassword);
  if (!isMatch) {
    res.status(401);
    throw new Error('Current password is incorrect');
  }

  // Set new password
  user.password = req.body.newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully'
  });
});

// @desc    Delete user account
// @route   DELETE /api/users/me
// @access  Private
export const deleteUserAccount = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Soft delete (mark as inactive)
  user.isActive = false;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Account deactivated successfully'
  });
});

// @desc    Get all users (Admin only)
// @route   GET /api/users
// @access  Private/Admin
export const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ isActive: true })
    .select('-password -resetPasswordToken -resetPasswordExpire -emailVerificationToken -emailVerificationExpires')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: users.length,
    data: users
  });
});

// @desc    Get user by ID (Admin only)
// @route   GET /api/users/:id
// @access  Private/Admin
export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .select('-password -resetPasswordToken -resetPasswordExpire -emailVerificationToken -emailVerificationExpires');

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  res.status(200).json({
    success: true,
    data: user
  });
});

// @desc    Update user role (Admin only)
// @route   PUT /api/users/:id/role
// @access  Private/Admin
export const updateUserRole = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Prevent modifying own role
  if (user._id.toString() === req.user.id) {
    res.status(400);
    throw new Error('You cannot modify your own role');
  }

  user.role = req.body.role;
  await user.save();

  res.status(200).json({
    success: true,
    message: `User role updated to ${req.body.role}`,
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
});

// @desc    Upload user avatar
// @route   POST /api/users/me/avatar
// @access  Private
export const uploadUserAvatar = asyncHandler(async (req, res, next) => {
  if (!req.files || !req.files.avatar) {
    return next();
  }

  const avatar = req.files.avatar;

  // Check file type
  if (!avatar.mimetype.startsWith('image')) {
    res.status(400);
    throw new Error('Please upload an image file');
  }

  // Check file size
  if (avatar.size > process.env.MAX_FILE_UPLOAD) {
    res.status(400);
    throw new Error(`Please upload an image less than ${process.env.MAX_FILE_UPLOAD / 1000000}MB`);
  }

  // Create custom filename
  avatar.name = `avatar_${req.user.id}${path.parse(avatar.name).ext}`;

  // Move to upload path
  const uploadPath = path.join(__dirname, '../uploads', avatar.name);

  await avatar.mv(uploadPath);

  req.file = {
    path: uploadPath,
    mimetype: avatar.mimetype,
    size: avatar.size
  };

  next();
});

// @desc    Resize user avatar
// @route   POST /api/users/me/avatar
// @access  Private
export const resizeUserAvatar = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next();
  }

  // Here you would implement actual image resizing logic
  // Using Sharp, Jimp, or other image processing libraries
  // For now we'll just pass through
  
  next();
});

// @desc    Deactivate user account (Admin only)
// @route   PUT /api/users/:id/deactivate
// @access  Private/Admin
export const deactivateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Prevent deactivating yourself
  if (user._id.toString() === req.user.id) {
    res.status(400);
    throw new Error('You cannot deactivate your own account');
  }

  // Prevent deactivating other admins
  if (user.role === 'admin' && req.user.role !== 'superadmin') {
    res.status(403);
    throw new Error('Only superadmins can deactivate admin accounts');
  }

  user.isActive = false;
  user.deactivationReason = req.body.reason || 'Account deactivated by admin';
  await user.save();

  res.status(200).json({
    success: true,
    message: 'User account deactivated',
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      isActive: user.isActive
    }
  });
});

// @desc    Reactivate user account (Admin only)
// @route   PUT /api/users/:id/reactivate
// @access  Private/Admin
export const reactivateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  if (user.isActive) {
    res.status(400);
    throw new Error('User account is already active');
  }

  user.isActive = true;
  user.deactivationReason = undefined;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'User account reactivated',
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      isActive: user.isActive
    }
  });
});

// @desc    Search users
// @route   GET /api/users/search
// @access  Private/Admin
export const searchUsers = asyncHandler(async (req, res) => {
  const { q: searchQuery, page = 1, limit = 10 } = req.query;

  // Build search query
  const query = {
    isActive: true,
    $or: [
      { name: { $regex: searchQuery, $options: 'i' } },
      { email: { $regex: searchQuery, $options: 'i' } }
    ]
  };

  // Execute search with pagination
  const [users, total] = await Promise.all([
    User.find(query)
      .select('-password -resetPasswordToken -resetPasswordExpire')
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .sort({ createdAt: -1 }),
    User.countDocuments(query)
  ]);

  res.status(200).json({
    success: true,
    count: users.length,
    total,
    pages: Math.ceil(total / limit),
    currentPage: Number(page),
    data: users
  });
});