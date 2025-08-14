import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User from '../models/User.js';
import ErrorResponse from './errorResponse.js';

// Token configuration
const TOKEN_CONFIG = {
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
  },
  issuer: process.env.JWT_ISSUER || 'your-app-name',
  audience: process.env.JWT_AUDIENCE || 'your-app-client'
};

// Generate JWT Token with enhanced security
export const generateToken = (user) => {
  const payload = {
    id: user._id,
    tokenVersion: user.tokenVersion || 0, // For token invalidation
    role: user.role,
    isVerified: user.isVerified
  };

  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '30d',
    issuer: TOKEN_CONFIG.issuer,
    audience: TOKEN_CONFIG.audience
  });
};

// Set JWT token in HTTP-only cookie
export const setTokenCookie = (res, token) => {
  res.cookie('token', token, TOKEN_CONFIG.cookieOptions);
};

// Clear JWT token cookie
export const clearTokenCookie = (res) => {
  res.clearCookie('token', TOKEN_CONFIG.cookieOptions);
};

// Generate secure random token
export const generateSecureToken = (length = 32) => {
  return crypto.randomBytes(length).toString('hex');
};

// Generate email verification token with expiration
export const generateEmailVerificationToken = () => {
  return {
    token: generateSecureToken(),
    expires: Date.now() + 24 * 60 * 60 * 1000 // 24 hours
  };
};

// Generate password reset token with expiration
export const generatePasswordResetToken = () => {
  return {
    token: generateSecureToken(),
    expires: Date.now() + 30 * 60 * 1000 // 30 minutes
  };
};

// Protect routes - Enhanced JWT authentication middleware
export const protect = async (req, res, next) => {
  let token;
  
  // Check for token in Authorization header, cookies, or query params
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies?.token) {
    token = req.cookies.token;
  } else if (req.query?.token) {
    token = req.query.token;
  }

  if (!token) {
    return next(new ErrorResponse('Not authorized, no token provided', 401));
  }

  try {
    // Verify token with additional checks
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: TOKEN_CONFIG.issuer,
      audience: TOKEN_CONFIG.audience
    });
    
    // Get user with token version check
    const user = await User.findById(decoded.id)
      .select('-password -resetPasswordToken -resetPasswordExpire -emailVerificationToken -emailVerificationExpires -loginAttempts -lockUntil');
    
    if (!user) {
      return next(new ErrorResponse('Not authorized, user not found', 401));
    }

    // Check token version against user's current version
    if (decoded.tokenVersion !== user.tokenVersion) {
      return next(new ErrorResponse('Not authorized, token revoked', 401));
    }
    
    // Check if account is active
    if (!user.isActive) {
      return next(new ErrorResponse('Account is deactivated. Please contact support.', 403));
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    // Handle specific JWT errors
    if (error.name === 'TokenExpiredError') {
      return next(new ErrorResponse('Session expired. Please log in again.', 401));
    }
    if (error.name === 'JsonWebTokenError') {
      return next(new ErrorResponse('Invalid token. Please log in again.', 401));
    }
    return next(new ErrorResponse('Not authorized', 401));
  }
};

// Role-based authorization middleware
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ErrorResponse('Not authorized', 401));
    }
    
    if (!roles.includes(req.user.role)) {
      return next(
        new ErrorResponse(`User role ${req.user.role} is not authorized to access this route`, 403)
      );
    }
    next();
  };
};

// Email verification check middleware
export const verifiedOnly = (req, res, next) => {
  if (!req.user?.isVerified) {
    return next(new ErrorResponse('Please verify your email address to access this feature', 403));
  }
  next();
};

// Verify JWT Token with full validation
export const verifyToken = async (token) => {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: TOKEN_CONFIG.issuer,
      audience: TOKEN_CONFIG.audience
    });

    const user = await User.findById(decoded.id)
      .select('-password -resetPasswordToken -resetPasswordExpire -emailVerificationToken -emailVerificationExpires');

    if (!user) {
      throw new ErrorResponse('User not found', 404);
    }

    // Check token version
    if (decoded.tokenVersion !== user.tokenVersion) {
      throw new ErrorResponse('Token revoked', 401);
    }

    return user;
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new ErrorResponse('Token expired', 401);
    }
    if (error.name === 'JsonWebTokenError') {
      throw new ErrorResponse('Invalid token', 401);
    }
    throw error;
  }
};

// Invalidate all tokens for a user (for logout all devices)
export const invalidateAllTokens = async (userId) => {
  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
};

// Generate short-lived access token
export const generateAccessToken = (user) => {
  return jwt.sign(
    { id: user._id, tokenVersion: user.tokenVersion },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );
};

// Generate refresh token
export const generateRefreshToken = (user) => {
  return jwt.sign(
    { id: user._id, tokenVersion: user.tokenVersion },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );
};