import jwt from 'jsonwebtoken';
import asyncHandler from 'express-async-handler';
import crypto from 'crypto';
import User from '../models/User.js';
import ErrorResponse from '../utils/errorResponse.js';
import speakeasy from 'speakeasy';


// Token security configuration
const TOKEN_CONFIG = {
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
  }
};

// Protect routes - JWT authentication middleware
export const protect = asyncHandler(async (req, res, next) => {
  let token;
  
  // Check for token in Authorization header or cookies
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies?.token) {
    token = req.cookies.token;
  }
  
  if (!token) {
    res.status(401);
    throw new Error('Not authorized, no token provided');
  }
  
  try {
    // Verify token and check for token revocation
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user from database with necessary fields
    const user = await User.findById(decoded.id)
      .select('-password -resetPasswordToken -resetPasswordExpire -emailVerificationToken -emailVerificationExpires -loginAttempts -lockUntil');
    
    if (!user) {
      res.status(401);
      throw new Error('Not authorized, user not found');
    }
    
    // Check token version against user's current token version
    if (decoded.tokenVersion !== user.tokenVersion) {
      res.status(401);
      throw new Error('Not authorized, token revoked');
    }
    
    // Check if account is active
    if (!user.isActive) {
      res.status(403);
      throw new Error('Account is deactivated. Please contact support.');
    }
    
    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication error:', error.message);
    
    // Handle specific JWT errors
    if (error.name === 'TokenExpiredError') {
      res.status(401);
      throw new Error('Session expired. Please log in again.');
    } else if (error.name === 'JsonWebTokenError') {
      res.status(401);
      throw new Error('Invalid token. Please log in again.');
    }
    
    res.status(401);
    throw new Error('Not authorized');
  }
});

// authMiddleware.js
export const twoFactorAuth = async (req, res, next) => {
  try {
    // Skip if 2FA is not enabled for this user
    if (!req.user?.twoFactorEnabled) {
      return next();
    }

    // For login flow - check body
    // For subsequent requests - check header (X-2FA-Code)
    const twoFactorCode = req.body.twoFactorCode || req.headers['x-2fa-code'];
    
    if (!twoFactorCode) {
      return next(new ErrorResponse('Two-factor authentication code required', 401));
    }

    // Verify TOTP code
    const verified = speakeasy.totp.verify({
      secret: req.user.twoFactorSecret,
      encoding: 'base32',
      token: twoFactorCode,
      window: 1 // Allow 1 code before/after current
    });

    if (verified) return next();

    // Check backup codes if TOTP failed
    const backupCodeIndex = req.user.backupCodes.findIndex(
      code => !code.used && bcrypt.compareSync(twoFactorCode, code.code)
    );

    if (backupCodeIndex === -1) {
      return next(new ErrorResponse('Invalid two-factor code', 401));
    }

    // Mark backup code as used
    req.user.backupCodes[backupCodeIndex].used = true;
    await req.user.save();

    next();
  } catch (error) {
    next(error);
  }
};

// Role-based authorization middleware
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401);
      throw new Error('Not authorized');
    }
    
    if (!roles.includes(req.user.role)) {
      res.status(403);
      throw new Error(`User role ${req.user.role} is not authorized to access this route`);
    }
    next();
  };
};

// Email verification check middleware
export const verifiedOnly = asyncHandler(async (req, res, next) => {
  if (!req.user) {
    res.status(401);
    throw new Error('Not authorized');
  }
  
  if (!req.user.isVerified) {
    res.status(403);
    throw new Error('Please verify your email address to access this feature');
  }
  next();
});

// Generate JWT Token with additional security features
export const generateToken = (user) => {
  const payload = {
    id: user._id,
    tokenVersion: user.tokenVersion || 0, // For token invalidation
    role: user.role
  };
  
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '30d',
    issuer: process.env.JWT_ISSUER || 'your-app-name',
    audience: process.env.JWT_AUDIENCE || 'your-app-client'
  });
};

// Set JWT token in HTTP-only cookie
export const setTokenCookie = (res, token) => {
  res.cookie('token', token, TOKEN_CONFIG.cookieOptions);
};

// Generate secure random token for email verification/password reset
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

// Invalidate all user tokens (for logout all devices)
export const incrementTokenVersion = asyncHandler(async (userId) => {
  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
});

// Rate limiting middleware for authentication endpoints
export const authRateLimiter = (req, res, next) => {
  // Implement your rate limiting logic here
  // Example using express-rate-limit or similar
  next();
};