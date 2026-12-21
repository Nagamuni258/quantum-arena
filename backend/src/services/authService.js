// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\services\authService.js
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { User } from '../models/index.js';

// Reset and email-verification tokens share the access-token secret but carry a
// `type`, so they must not be accepted as access tokens.
const verifyAccessJwt = (token) => {
  const decoded = jwt.verify(token, config.jwt.secret);
  if (decoded.type) throw new Error('Not an access token');
  return decoded;
};

class AuthService {
  authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'No token provided, authentication required' });
    }

    try {
      const decoded = verifyAccessJwt(token);
      req.user = { userId: decoded.userId, email: decoded.email, role: decoded.role };
      next();
    } catch (err) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
  }

  generateAccessToken(user) {
    return jwt.sign(
      { userId: user._id, email: user.email, role: user.role },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );
  }

  generateRefreshToken(user) {
    const token = jwt.sign(
      // jti keeps tokens issued within the same second distinct, so revoking one is exact
      { userId: user._id, type: 'refresh', jti: crypto.randomUUID() },
      config.jwt.refreshSecret,
      { expiresIn: config.jwt.refreshExpiresIn }
    );
    return token;
  }

  async storeRefreshToken(userId, token) {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30); // 30 days

    await User.findByIdAndUpdate(userId, {
      $push: {
        refreshTokens: {
          token,
          expiresAt,
        },
      },
    });
  }

  async revokeRefreshToken(userId, token) {
    await User.findByIdAndUpdate(userId, {
      $pull: { refreshTokens: { token } },
    });
  }

  async revokeAllRefreshTokens(userId) {
    await User.findByIdAndUpdate(userId, {
      $set: { refreshTokens: [] },
    });
  }

  async verifyRefreshToken(token) {
    try {
      const decoded = jwt.verify(token, config.jwt.refreshSecret);
      if (decoded.type !== 'refresh') return null;

      const user = await User.findById(decoded.userId).select('+refreshTokens');
      if (!user || !user.isActive) return null;

      const tokenExists = user.refreshTokens.some(rt => rt.token === token && rt.expiresAt > new Date());
      if (!tokenExists) return null;

      return user;
    } catch (error) {
      return null;
    }
  }

  async verifyAccessToken(token) {
    try {
      const decoded = verifyAccessJwt(token);
      const user = await User.findById(decoded.userId);
      if (!user || !user.isActive) return null;
      return user;
    } catch (error) {
      return null;
    }
  }

  async getUserById(userId) {
    const user = await User.findById(userId).select('-passwordHash -refreshTokens -passwordResetToken -passwordResetExpires -emailVerificationToken -emailVerificationExpires');
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  }

  async login(email, password) {
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new Error('Invalid credentials');
    }

    if (!user.isActive) {
      throw new Error('Account is deactivated');
    }

    user.lastLoginAt = new Date();
    await user.save();

    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken(user);
    await this.storeRefreshToken(user._id, refreshToken);

    return { user, accessToken, refreshToken };
  }

  async register(userData) {
    const existingUser = await User.findOne({ email: userData.email });
    if (existingUser) {
      throw new Error('Email already registered');
    }

    const user = new User({
      email: userData.email,
      passwordHash: userData.password,
      name: userData.name,
    });

    await user.save();

    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken(user);
    await this.storeRefreshToken(user._id, refreshToken);

    return { user, accessToken, refreshToken };
  }

  async refreshTokens(refreshToken) {
    const user = await this.verifyRefreshToken(refreshToken);
    if (!user) {
      throw new Error('Invalid refresh token');
    }

    await this.revokeRefreshToken(user._id, refreshToken);

    const newAccessToken = this.generateAccessToken(user);
    const newRefreshToken = this.generateRefreshToken(user);
    await this.storeRefreshToken(user._id, newRefreshToken);

    return { accessToken: newAccessToken, refreshToken: newRefreshToken };
  }

  async logout(refreshToken) {
    const user = await this.verifyRefreshToken(refreshToken);
    if (user) await this.revokeRefreshToken(user._id, refreshToken);
  }

  async logoutAll(userId) {
    await this.revokeAllRefreshTokens(userId);
  }

  async changePassword(userId, currentPassword, newPassword) {
    const user = await User.findById(userId).select('+passwordHash');
    if (!user) {
      throw new Error('User not found');
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      throw new Error('Current password is incorrect');
    }

    user.passwordHash = newPassword;
    await user.save();

    // Revoke all refresh tokens to force re-login
    await this.revokeAllRefreshTokens(userId);

    return { success: true };
  }

  async requestPasswordReset(email) {
    const user = await User.findOne({ email });
    if (!user) {
      // Don't reveal if email exists
      return { success: true };
    }

    const resetToken = jwt.sign(
      { userId: user._id, type: 'password_reset' },
      config.jwt.secret,
      { expiresIn: '1h' }
    );

    user.passwordResetToken = resetToken;
    user.passwordResetExpires = new Date(Date.now() + 3600000); // 1 hour
    await user.save();

    // TODO: Send email with reset token
    // await emailService.sendPasswordReset(user.email, resetToken);

    return { success: true, resetToken: config.nodeEnv === 'development' ? resetToken : undefined };
  }

  async resetPassword(token, newPassword) {
    try {
      const decoded = jwt.verify(token, config.jwt.secret);
      if (decoded.type !== 'password_reset') {
        throw new Error('Invalid reset token');
      }

      const user = await User.findById(decoded.userId);
      if (!user || user.passwordResetToken !== token || user.passwordResetExpires < new Date()) {
        throw new Error('Invalid or expired reset token');
      }

      user.passwordHash = newPassword;
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save();

      await this.revokeAllRefreshTokens(user._id);

      return { success: true };
    } catch (error) {
      throw new Error('Invalid or expired reset token');
    }
  }

  async verifyEmail(token) {
    try {
      const decoded = jwt.verify(token, config.jwt.secret);
      if (decoded.type !== 'email_verification') {
        throw new Error('Invalid verification token');
      }

      const user = await User.findById(decoded.userId);
      if (!user || user.emailVerificationToken !== token) {
        throw new Error('Invalid verification token');
      }

      user.isEmailVerified = true;
      user.emailVerificationToken = undefined;
      user.emailVerificationExpires = undefined;
      await user.save();

      return { success: true };
    } catch (error) {
      throw new Error('Invalid or expired verification token');
    }
  }

  async sendEmailVerification(userId) {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');
    if (user.isEmailVerified) throw new Error('Email already verified');

    const verificationToken = jwt.sign(
      { userId: user._id, type: 'email_verification' },
      config.jwt.secret,
      { expiresIn: '24h' }
    );

    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = new Date(Date.now() + 86400000); // 24 hours
    await user.save();

    // TODO: Send email
    // await emailService.sendEmailVerification(user.email, verificationToken);

    return { success: true, verificationToken: config.nodeEnv === 'development' ? verificationToken : undefined };
  }
}

export const authService = new AuthService();
export default authService;