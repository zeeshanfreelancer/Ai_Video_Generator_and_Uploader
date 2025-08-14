import User from '../models/User.js';
import ErrorResponse from '../utils/errorResponse.js';
import {
  generateToken,
  setTokenCookie,
  clearTokenCookie,
  invalidateAllTokens,
  generateSecureToken,
  generateEmailVerificationToken,
} from '../utils/auth.js';
import { sendEmail } from '../utils/emailService.js';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';

import bcrypt from 'bcryptjs';
import crypto from 'crypto';


// Password validation configuration
const PASSWORD_REQUIREMENTS = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: true
};

// Validate password against requirements
const validatePassword = (password) => {
  const validation = {
    isValid: true,
    requirements: {
      minLength: password.length >= PASSWORD_REQUIREMENTS.minLength,
      hasUppercase: PASSWORD_REQUIREMENTS.requireUppercase ? /[A-Z]/.test(password) : true,
      hasLowercase: PASSWORD_REQUIREMENTS.requireLowercase ? /[a-z]/.test(password) : true,
      hasNumbers: PASSWORD_REQUIREMENTS.requireNumbers ? /\d/.test(password) : true,
      hasSpecialChars: PASSWORD_REQUIREMENTS.requireSpecialChars ? /[!@#$%^&*(),.?":{}|<>]/.test(password) : true
    }
  };

  validation.isValid = Object.values(validation.requirements).every(requirement => requirement);
  return validation;
};

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;

    // Validate input
    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    // Check password match
    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match'
      });
    }

    // Validate password strength
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'Password does not meet requirements',
        requirements: passwordValidation.requirements
      });
    }

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(409).json({ 
        success: false,
        message: 'User already exists with this email' 
      });
    }

    // Create user with email verification
   const user = await User.create({ 
      name, 
      email, 
      password
    });

    // Generate and set verification token using model method
    const verificationToken = user.createEmailVerificationToken();
    await user.save({ validateBeforeSave: false });

    // Send verification email with the plain token (not hashed)
    const verificationUrl = `${req.protocol}://${req.headers.host}/auth/verify-email/${verificationToken}`;
    
    // await sendEmail({
    //   email: user.email,
    //   subject: 'Email Verification',
    //   template: 'emailVerification',
    //   context: {
    //     name: user.name,
    //     verificationUrl,
    //     supportEmail: 'support@yourapp.com',
    //     expiryHours: 24
    //   }
    // });

    // Generate token (limited access until email verification)
    const token = generateToken(user._id);

    // Prepare user response without sensitive data
    const userResponse = {
      _id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
      isVerified: user.isVerified,
      createdAt: user.createdAt
    };

    res.status(201).json({
      success: true,
      token,
      requiresVerification: false,
      user: userResponse,
      message: 'Registration successful. Please check your email for verification.'
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Registration failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find user with login tracking fields
    const user = await User.findOne({ email })
      .select('+password +isActive +loginAttempts +lockUntil');
    
    if (!user) {
      return res.status(401).json({ 
        success: false,
        message: 'Invalid credentials' 
      });
    }

    // Check if account is locked
    if (user.lockUntil && user.lockUntil > Date.now()) {
      const remainingTime = Math.ceil((user.lockUntil - Date.now()) / 1000 / 60);
      return res.status(403).json({
        success: false,
        message: `Account temporarily locked. Try again in ${remainingTime} minutes.`
      });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is deactivated. Please contact support.'
      });
    }

    // Verify password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      // Increment failed login attempts
      user.loginAttempts += 1;
      
      // Lock account after 5 failed attempts for 30 minutes
      if (user.loginAttempts >= 5) {
        user.lockUntil = Date.now() + 30 * 60 * 1000; // 30 minutes
        user.loginAttempts = 0;
        
        await user.save();
        
        return res.status(403).json({
          success: false,
          message: 'Account locked due to too many failed attempts. Try again in 30 minutes.'
        });
      }
      
      await user.save();
      
      return res.status(401).json({ 
        success: false,
        message: 'Invalid credentials',
        remainingAttempts: 5 - user.loginAttempts
      });
    }

    // Reset login attempts on successful login
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    // Generate token
    const token = generateToken(user._id);

    // Prepare user response without sensitive data
    const userResponse = {
      _id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
      isVerified: user.isVerified,
      createdAt: user.createdAt
    };

    res.json({
      success: true,
      token,
      requiresVerification: !user.isVerified,
      user: userResponse
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Login failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
export const logout = async (req, res) => {
  try {
    // In a real implementation, you might want to invalidate the token
    // This would require maintaining a token blacklist or using short-lived tokens
    
    res.status(200).json({ 
      success: true,
      message: 'Logged out successfully' 
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Logout failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/me
// @access  Private
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password -resetPasswordToken -resetPasswordExpire -emailVerificationToken -emailVerificationExpires -loginAttempts -lockUntil')
      .populate('youtubeChannels', 'title thumbnail channelId');
    
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'User not found' 
      });
    }

    res.json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
        isVerified: user.isVerified,
        youtubeChannels: user.youtubeChannels,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to get profile',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'User not found' 
      });
    }

    // Prevent updating email if new email exists for another user
    if (req.body.email && req.body.email !== user.email) {
      const emailExists = await User.findOne({ email: req.body.email });
      if (emailExists) {
        return res.status(400).json({ 
          success: false,
          message: 'Email already in use by another account' 
        });
      }
      user.isVerified = false; // Require re-verification if email changed
    }

    // Update allowed fields
    user.name = req.body.name || user.name;
    user.email = req.body.email || user.email;
    user.avatar = req.body.avatar || user.avatar;

    const updatedUser = await user.save();

    // Prepare response without sensitive data
    const userResponse = {
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      avatar: updatedUser.avatar,
      role: updatedUser.role,
      isVerified: updatedUser.isVerified
    };

    res.json({
      success: true,
      user: userResponse,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Profile update failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Change password
// @route   PUT /api/auth/password
// @access  Private
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current and new password are required'
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'User not found' 
      });
    }

    // Verify current password
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ 
        success: false,
        message: 'Current password is incorrect' 
      });
    }

    // Validate new password strength
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'New password does not meet requirements',
        requirements: passwordValidation.requirements
      });
    }

    // Set new password
    user.password = newPassword;
    await user.save();

    // Send password change notification email
    await sendEmail({
      email: user.email,
      subject: 'Password Changed',
      template: 'passwordChanged',
      context: {
        name: user.name,
        date: new Date().toLocaleString(),
        supportEmail: 'support@yourapp.com'
      }
    });

    res.json({ 
      success: true,
      message: 'Password updated successfully' 
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Password change failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Delete account
// @route   DELETE /api/auth/account
// @access  Private
export const deleteAccount = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'User not found' 
      });
    }

    // Soft delete (mark as inactive rather than actually deleting)
    user.isActive = false;
    await user.save();

    // Send account deletion confirmation email
    await sendEmail({
      email: user.email,
      subject: 'Account Deletion Confirmation',
      template: 'accountDeleted',
      context: {
        name: user.name,
        date: new Date().toLocaleString(),
        supportEmail: 'support@yourapp.com'
      }
    });

    res.json({ 
      success: true,
      message: 'Account deactivated successfully' 
    });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Account deletion failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    const user = await User.findOne({ email });

    // Return success even if user doesn't exist to prevent email enumeration
    if (!user) {
      return res.status(200).json({ 
        success: true,
        message: 'If an account exists with this email, a reset link has been sent'
      });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    user.resetPasswordExpire = Date.now() + 30 * 60 * 1000; // 30 minutes
    await user.save();

    // Create reset URL
    const resetUrl = `${req.protocol}://${req.headers.host}/auth/reset-password/${resetToken}`;

    // Send email
    await sendEmail({
      email: user.email,
      subject: 'Password Reset Request',
      template: 'passwordReset',
      context: {
        name: user.name,
        resetUrl,
        expiresIn: '30 minutes',
        supportEmail: 'support@yourapp.com'
      }
    });

    res.status(200).json({
      success: true,
      message: 'Password reset email sent'
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Email could not be sent',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Reset password
// @route   POST /api/auth/reset-password/:token
// @access  Public
export const resetPassword = async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required'
      });
    }

    // Validate password strength
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'Password does not meet requirements',
        requirements: passwordValidation.requirements
      });
    }

    // Get hashed token
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid or expired token' 
      });
    }

    // Set new password
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    // Send confirmation email
    await sendEmail({
      email: user.email,
      subject: 'Password Reset Confirmation',
      template: 'passwordResetConfirmation',
      context: {
        name: user.name,
        date: new Date().toLocaleString(),
        supportEmail: 'support@yourapp.com'
      }
    });

    res.status(200).json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Password reset failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Verify email
// @route   GET /api/auth/verify-email/:token
// @access  Public
export const verifyEmail = async (req, res) => {
  try {
    // Hash the incoming token for comparison with stored hashed token
    const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      emailVerificationToken: hashedToken,
      emailVerificationExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid or expired verification token',
        code: 'INVALID_VERIFICATION_TOKEN'
      });
    }

    // Mark as verified and clear verification fields
    user.isVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    // Generate JWT token for immediate login after verification
    const token = generateToken(user._id);
    setTokenCookie(res, token);

    // Send welcome email
    await sendEmail({
      email: user.email,
      subject: 'Email Verified - Welcome!',
      template: 'welcomeEmail',
      context: {
        name: user.name,
        loginUrl: `${req.protocol}://${req.headers.host}/dashboard`,
        supportEmail: 'support@yourapp.com',
        currentYear: new Date().getFullYear()
      }
    });

    // Prepare user response without sensitive data
    const userResponse = {
      _id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
      isVerified: user.isVerified,
      createdAt: user.createdAt
    };

    res.status(200).json({
      success: true,
      token,
      message: 'Email verified successfully',
      user: userResponse
    });

  } catch (error) {
    console.error('Email verification error:', error);
    
    // More specific error messages for different scenarios
    let errorMessage = 'Email verification failed';
    if (error.name === 'TokenExpiredError') {
      errorMessage = 'Verification token has expired';
    } else if (error.name === 'JsonWebTokenError') {
      errorMessage = 'Invalid verification token';
    }

    res.status(500).json({ 
      success: false,
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? {
        message: error.message,
        stack: error.stack
      } : undefined,
      code: 'VERIFICATION_ERROR'
    });
  }
};

// @desc    Resend verification email
// @route   POST /api/auth/resend-verification
// @access  Public
export const resendVerificationEmail = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    const user = await User.findOne({ email });

    // Return success even if user doesn't exist to prevent email enumeration
    if (!user) {
      return res.status(200).json({ 
        success: true,
        message: 'If an account exists with this email, a verification link has been sent'
      });
    }

    if (user.isVerified) {
      return res.status(400).json({ 
        success: false,
        message: 'Email is already verified' 
      });
    }

    // Generate new token using the model method
    const verificationToken = user.createEmailVerificationToken();
    await user.save({ validateBeforeSave: false });

    // Send verification email with the plain token (not hashed)
    const verificationUrl = `${req.protocol}://${req.headers.host}/auth/verify-email/${verificationToken}`;
    
    await sendEmail({
      email: user.email,
      subject: 'Email Verification',
      template: 'emailVerification',
      context: {
        name: user.name,
        verificationUrl,
        supportEmail: 'support@yourapp.com',
        expiryHours: 24
      }
    });

    res.status(200).json({
      success: true,
      message: 'Verification email resent'
    });
  } catch (error) {
    console.error('Resend verification error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to resend verification email',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Logout from all devices
export const logoutAllDevices = async (req, res, next) => {
  try {
    await invalidateAllTokens(req.user._id);
    clearTokenCookie(res);
    res.status(200).json({
      success: true,
      message: 'Logged out from all devices successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Enable two-factor authentication
export const enableTwoFactorAuth = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (user.twoFactorEnabled) {
      return next(new ErrorResponse('Two-factor authentication is already enabled', 400));
    }

    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `YourApp:${user.email}`
    });

    // Generate QR code URL
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

    // Save secret temporarily (not enabling yet)
    user.twoFactorTempSecret = secret.base32;
    await user.save();

    res.status(200).json({
      success: true,
      qrCodeUrl,
      manualEntryCode: secret.base32,
      message: 'Scan QR code to enable 2FA'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify two-factor authentication setup
export const verifyTwoFactorAuth = async (req, res, next) => {
  try {
    const { token } = req.body;
    const user = await User.findById(req.user._id);

    if (!user.twoFactorTempSecret) {
      return next(new ErrorResponse('Two-factor setup not initiated', 400));
    }

    const verified = speakeasy.totp.verify({
      secret: user.twoFactorTempSecret,
      encoding: 'base32',
      token
    });

    if (!verified) {
      return next(new ErrorResponse('Invalid verification code', 400));
    }

    // Enable 2FA and save the secret
    user.twoFactorEnabled = true;
    user.twoFactorSecret = user.twoFactorTempSecret;
    user.twoFactorTempSecret = undefined;
    user.backupCodes = generateBackupCodes();
    await user.save();

    res.status(200).json({
      success: true,
      backupCodes: user.backupCodes,
      message: 'Two-factor authentication enabled successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Disable two-factor authentication
export const disableTwoFactorAuth = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user.twoFactorEnabled) {
      return next(new ErrorResponse('Two-factor authentication is not enabled', 400));
    }

    user.twoFactorEnabled = false;
    user.twoFactorSecret = undefined;
    user.backupCodes = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Two-factor authentication disabled successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get backup codes
export const getBackupCodes = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('backupCodes');
    
    if (!user.twoFactorEnabled) {
      return next(new ErrorResponse('Two-factor authentication is not enabled', 400));
    }

    res.status(200).json({
      success: true,
      backupCodes: user.backupCodes || []
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate new backup codes
export const generateNewBackupCodes = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user.twoFactorEnabled) {
      return next(new ErrorResponse('Two-factor authentication is not enabled', 400));
    }

    user.backupCodes = generateBackupCodes();
    await user.save();

    res.status(200).json({
      success: true,
      backupCodes: user.backupCodes,
      message: 'New backup codes generated successfully'
    });
  } catch (error) {
    next(error);
  }
};

// Helper function to generate backup codes
const generateBackupCodes = () => {
  const codes = [];
  for (let i = 0; i < 10; i++) {
    codes.push({
      code: crypto.randomBytes(4).toString('hex').toUpperCase(),
      used: false
    });
  }
  return codes;
};