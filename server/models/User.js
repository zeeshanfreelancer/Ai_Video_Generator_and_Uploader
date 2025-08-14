import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a name'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters'],
    match: [/^[a-zA-Z\s'-]+$/, 'Please provide a valid name']
  },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    trim: true,
    lowercase: true,
    validate: {
      validator: function(v) {
        return /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,10})+$/.test(v);
      },
      message: props => `${props.value} is not a valid email address!`
    }
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false,
    validate: {
      validator: function(v) {
        return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(v);
      },
      message: 'Password must contain at least one uppercase, one lowercase, one number and one special character'
    }
  },
  avatar: {
    type: String,
    default: function() {
      // Generate default avatar based on name
      const nameInitial = this.name ? this.name.charAt(0).toUpperCase() : 'U';
      return `https://ui-avatars.com/api/?name=${nameInitial}&background=random&size=128`;
    }
  },
  role: {
    type: String,
    enum: {
      values: ['user', 'moderator', 'admin', 'superadmin'],
      message: 'Invalid user role'
    },
    default: 'user'
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  tokenVersion: {
    type: Number,
    default: 0,
    select: false
  },
  deactivationReason: {
    type: String,
    select: false
  },
  emailVerificationToken: {
    type: String,
    select: false
  },
  emailVerificationExpires: {
    type: Date,
    select: false
  },
  resetPasswordToken: {
    type: String,
    select: false
  },
  resetPasswordExpire: {
    type: Date,
    select: false
  },
  lastActive: {
    type: Date,
    default: Date.now
  },
  lastLogin: Date,
  loginAttempts: {
    type: Number,
    default: 0,
    select: false
  },
  lockUntil: {
    type: Date,
    select: false
  },
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: {
    type: String,
    select: false
  },
   backupCodes: {
    type: [{
      code: {
        type: String,
        required: true
      },
      used: {
        type: Boolean,
        default: false
      }
    }],
    select: false
  },
  youtubeChannels: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'YoutubeChannel',
    validate: {
      validator: function(v) {
        return v.length <= 10; // Limit to 10 channels per user
      },
      message: 'Cannot subscribe to more than 10 channels'
    }
  }],
  deactivatedAt: {
    type: Date,
    select: false
  },
  metadata: {
    type: Map,
    of: String,
    default: {}
  }
}, {
  timestamps: true,
  toJSON: { 
    virtuals: true,
    transform: function(doc, ret) {
      // Remove sensitive fields when converted to JSON
      delete ret.password;
      delete ret.resetPasswordToken;
      delete ret.resetPasswordExpire;
      delete ret.emailVerificationToken;
      delete ret.emailVerificationExpires;
      delete ret.loginAttempts;
      delete ret.lockUntil;
      delete ret.twoFactorSecret;
      delete ret.twoFactorTempSecret;
      delete ret.backupCodes;
      delete ret.tokenVersion;
      return ret;
    }
  },
  toObject: { 
    virtuals: true,
    transform: function(doc, ret) {
      delete ret.password;
      delete ret.resetPasswordToken;
      delete ret.resetPasswordExpire;
      delete ret.emailVerificationToken;
      delete ret.emailVerificationExpires;
      delete ret.loginAttempts;
      delete ret.lockUntil;
      delete ret.twoFactorSecret;
      delete ret.twoFactorTempSecret;
      delete ret.backupCodes;
      delete ret.tokenVersion;
      return ret;
    }
  }
});

// Indexes
userSchema.index({ email: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
userSchema.index({ resetPasswordToken: 1 }, { expireAfterSeconds: 1800 }); // 30 min expiry
userSchema.index({ emailVerificationToken: 1 }, { expireAfterSeconds: 86400 }); // 24h expiry
userSchema.index({ isActive: 1 });
userSchema.index({ role: 1 });
userSchema.index({ name: 'text', email: 'text' });
userSchema.index({ lastActive: -1 });
userSchema.index({ createdAt: -1 });

// Password hashing middleware
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Update timestamps before saving
userSchema.pre('save', function(next) {
  if (this.isModified() && !this.isModified('lastActive')) {
    this.lastActive = new Date();
  }
  
  if (this.isModified('password') && !this.isNew) {
    this.tokenVersion += 1; // Invalidate all existing tokens on password change
  }
  
  next();
});

// Methods
userSchema.methods = {
  // Password verification
  matchPassword: async function(enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
  },
  
  // Email verification token generation
  createEmailVerificationToken: function() {
    const verificationToken = crypto.randomBytes(32).toString('hex');
    this.emailVerificationToken = crypto
      .createHash('sha256')
      .update(verificationToken)
      .digest('hex');
    this.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
    return verificationToken;
  },
  
  // Password reset token generation
  createPasswordResetToken: function() {
    const resetToken = crypto.randomBytes(32).toString('hex');
    this.resetPasswordToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    this.resetPasswordExpire = Date.now() + 30 * 60 * 1000; // 30 minutes
    return resetToken;
  },
  
  // Account lock status check
  isAccountLocked: function() {
    return this.lockUntil && this.lockUntil > Date.now();
  },
  
  // Failed login attempt handling
  incrementLoginAttempts: async function() {
    if (this.lockUntil && this.lockUntil < Date.now()) {
      return await this.updateOne({
        $set: { loginAttempts: 1 },
        $unset: { lockUntil: 1 }
      });
    }
    
    const updates = { $inc: { loginAttempts: 1 } };
    if (this.loginAttempts + 1 >= 5) {
      updates.$set = { 
        lockUntil: Date.now() + 30 * 60 * 1000, // 30 minutes
        isActive: false,
        deactivationReason: 'Too many failed login attempts',
        deactivatedAt: Date.now()
      };
    }
    
    return await this.updateOne(updates);
  },
  
  // Reset login attempts after successful login
  resetLoginAttempts: async function() {
    return await this.updateOne({
      $set: { loginAttempts: 0 },
      $unset: { lockUntil: 1 }
    });
  },
  
  // Generate secure backup codes for 2FA
  generateBackupCodes: function() {
    const codes = Array.from({ length: 5 }, () => 
      crypto.randomBytes(4).toString('hex').toUpperCase()
    );
    this.backupCodes = codes.map(code => 
      crypto.createHash('sha256').update(code).digest('hex')
    );
    return codes;
  },
  
  // Verify backup code
  verifyBackupCode: function(code) {
    const hashedCode = crypto.createHash('sha256').update(code).digest('hex');
    const index = this.backupCodes.indexOf(hashedCode);
    if (index > -1) {
      this.backupCodes.splice(index, 1);
      return true;
    }
    return false;
  },
  
  // Get safe user profile
  getSafeProfile: function() {
    return {
      _id: this._id,
      name: this.name,
      email: this.email,
      avatar: this.avatar,
      role: this.role,
      isVerified: this.isVerified,
      isActive: this.isActive,
      lastActive: this.lastActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      profileComplete: this.profileComplete,
      twoFactorEnabled: this.twoFactorEnabled
    };
  }
};

// Virtuals
userSchema.virtual('profileComplete').get(function() {
  return !!this.name && !!this.avatar;
});

// Query Helpers
userSchema.query.activeUsers = function() {
  return this.where({ isActive: true });
};

userSchema.query.byRole = function(role) {
  return this.where({ role });
};

userSchema.query.search = function(text) {
  return this.where({
    $text: { $search: text },
    isActive: true
  });
};

userSchema.query.recentlyActive = function(days = 30) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return this.where({ lastActive: { $gte: date } });
};

// Static methods
userSchema.statics.findByEmail = function(email) {
  return this.findOne({ email: new RegExp(`^${email}$`, 'i') });
};

userSchema.statics.findByResetToken = function(token) {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  return this.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() }
  });
};

userSchema.statics.findByVerificationToken = function(token) {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  return this.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpires: { $gt: Date.now() }
  });
};

const User = mongoose.model('User', userSchema);

export default User;