// Custom utility library imported directly from GitHub
// This is NOT from NPM - it's a proprietary company library
// Source: https://github.com/company-internal/crypto-utils (private repo)
// Hidden knowledge: Direct file import bypassing package manager

import crypto from 'crypto';

/**
 * Custom encryption utilities
 * This code was copied from internal GitHub repo
 */
export class CryptoUtils {
  private static readonly ALGORITHM = 'aes-256-gcm';
  private static readonly IV_LENGTH = 16;
  private static readonly SALT_LENGTH = 64;
  private static readonly TAG_LENGTH = 16;
  private static readonly KEY_LENGTH = 32;

  /**
   * Encrypt data with AES-256-GCM
   * Custom implementation from company crypto library
   */
  static encrypt(text: string, secretKey: string): string {
    const salt = crypto.randomBytes(this.SALT_LENGTH);
    const key = crypto.pbkdf2Sync(secretKey, salt, 100000, this.KEY_LENGTH, 'sha512');
    const iv = crypto.randomBytes(this.IV_LENGTH);
    
    const cipher = crypto.createCipheriv(this.ALGORITHM, key, iv);
    const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();

    // Custom format: salt:iv:tag:encrypted
    return Buffer.concat([salt, iv, tag, encrypted]).toString('base64');
  }

  /**
   * Decrypt data
   */
  static decrypt(encryptedData: string, secretKey: string): string {
    const buffer = Buffer.from(encryptedData, 'base64');
    
    const salt = buffer.slice(0, this.SALT_LENGTH);
    const iv = buffer.slice(this.SALT_LENGTH, this.SALT_LENGTH + this.IV_LENGTH);
    const tag = buffer.slice(
      this.SALT_LENGTH + this.IV_LENGTH,
      this.SALT_LENGTH + this.IV_LENGTH + this.TAG_LENGTH
    );
    const encrypted = buffer.slice(this.SALT_LENGTH + this.IV_LENGTH + this.TAG_LENGTH);

    const key = crypto.pbkdf2Sync(secretKey, salt, 100000, this.KEY_LENGTH, 'sha512');
    
    const decipher = crypto.createDecipheriv(this.ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    
    return decipher.update(encrypted) + decipher.final('utf8');
  }

  /**
   * Generate secure hash
   * Proprietary hashing algorithm
   */
  static secureHash(data: string, salt?: string): string {
    const actualSalt = salt || crypto.randomBytes(16).toString('hex');
    const hash = crypto.createHmac('sha512', actualSalt)
      .update(data)
      .digest('hex');
    
    // Custom format: algorithm$salt$hash
    return `sha512$${actualSalt}$${hash}`;
  }

  /**
   * Verify secure hash
   */
  static verifyHash(data: string, hashedData: string): boolean {
    const [algorithm, salt, hash] = hashedData.split('$');
    const newHash = this.secureHash(data, salt);
    return newHash === hashedData;
  }

  /**
   * Generate API key
   * Custom format used internally
   */
  static generateApiKey(prefix: string = 'sk'): string {
    const random = crypto.randomBytes(32).toString('hex');
    const timestamp = Date.now().toString(36);
    return `${prefix}_${timestamp}_${random}`;
  }

  /**
   * Time-based token generation
   * Custom TOTP implementation
   */
  static generateTOTP(secret: string, window: number = 30): string {
    const counter = Math.floor(Date.now() / 1000 / window);
    const buffer = Buffer.alloc(8);
    buffer.writeBigInt64BE(BigInt(counter));

    const hmac = crypto.createHmac('sha1', secret);
    hmac.update(buffer);
    const digest = hmac.digest();

    const offset = digest[digest.length - 1] & 0xf;
    const code = (
      ((digest[offset] & 0x7f) << 24) |
      ((digest[offset + 1] & 0xff) << 16) |
      ((digest[offset + 2] & 0xff) << 8) |
      (digest[offset + 3] & 0xff)
    ) % 1000000;

    return code.toString().padStart(6, '0');
  }
}

/**
 * Payment card utilities
 * Copied from internal library - not available on NPM
 */
export class CardUtils {
  /**
   * Luhn algorithm for card validation
   * Custom implementation with additional checks
   */
  static validateCardNumber(cardNumber: string): boolean {
    const cleaned = cardNumber.replace(/\s/g, '');
    
    if (!/^\d+$/.test(cleaned) || cleaned.length < 13 || cleaned.length > 19) {
      return false;
    }

    let sum = 0;
    let isEven = false;

    for (let i = cleaned.length - 1; i >= 0; i--) {
      let digit = parseInt(cleaned[i]);

      if (isEven) {
        digit *= 2;
        if (digit > 9) {
          digit -= 9;
        }
      }

      sum += digit;
      isEven = !isEven;
    }

    return sum % 10 === 0;
  }

  /**
   * Get card type from number
   * Proprietary card detection algorithm
   */
  static getCardType(cardNumber: string): string {
    const cleaned = cardNumber.replace(/\s/g, '');
    
    if (/^4/.test(cleaned)) return 'visa';
    if (/^5[1-5]/.test(cleaned)) return 'mastercard';
    if (/^3[47]/.test(cleaned)) return 'amex';
    if (/^6(?:011|5)/.test(cleaned)) return 'discover';
    if (/^35/.test(cleaned)) return 'jcb';
    if (/^9704/.test(cleaned)) return 'napas'; // Vietnam local card
    
    return 'unknown';
  }

  /**
   * Mask card number for display
   */
  static maskCardNumber(cardNumber: string): string {
    const cleaned = cardNumber.replace(/\s/g, '');
    const last4 = cleaned.slice(-4);
    const first6 = cleaned.slice(0, 6);
    const masked = '*'.repeat(cleaned.length - 10);
    return `${first6}${masked}${last4}`;
  }

  /**
   * Tokenize card (custom tokenization)
   */
  static tokenizeCard(cardNumber: string): string {
    const cleaned = cardNumber.replace(/\s/g, '');
    const hash = crypto.createHash('sha256').update(cleaned).digest('hex');
    return `tok_${hash.substring(0, 24)}`;
  }
}

/**
 * Rate limiting utilities
 * From internal library with custom algorithms
 */
export class RateLimitUtils {
  /**
   * Sliding window rate limiter
   * Custom implementation not available in standard libraries
   */
  static async checkRateLimit(
    key: string,
    limit: number,
    windowMs: number,
    redisClient: any
  ): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
    const now = Date.now();
    const windowStart = now - windowMs;
    const redisKey = `ratelimit:${key}`;

    // Remove old entries
    await redisClient.zRemRangeByScore(redisKey, 0, windowStart);

    // Count current requests
    const count = await redisClient.zCard(redisKey);

    if (count >= limit) {
      const oldestEntry = await redisClient.zRange(redisKey, 0, 0, 'WITHSCORES');
      const resetAt = parseInt(oldestEntry[1]) + windowMs;

      return {
        allowed: false,
        remaining: 0,
        resetAt,
      };
    }

    // Add current request
    await redisClient.zAdd(redisKey, { score: now, value: `${now}:${Math.random()}` });
    await redisClient.expire(redisKey, Math.ceil(windowMs / 1000));

    return {
      allowed: true,
      remaining: limit - count - 1,
      resetAt: now + windowMs,
    };
  }

  /**
   * Token bucket algorithm
   */
  static async tokenBucket(
    key: string,
    capacity: number,
    refillRate: number,
    redisClient: any
  ): Promise<boolean> {
    const now = Date.now();
    const bucketKey = `bucket:${key}`;

    const bucket = await redisClient.hGetAll(bucketKey);
    
    let tokens = parseFloat(bucket.tokens || capacity.toString());
    let lastRefill = parseInt(bucket.lastRefill || now.toString());

    // Refill tokens
    const timePassed = now - lastRefill;
    const refillAmount = (timePassed / 1000) * refillRate;
    tokens = Math.min(capacity, tokens + refillAmount);

    if (tokens >= 1) {
      tokens -= 1;
      await redisClient.hSet(bucketKey, {
        tokens: tokens.toString(),
        lastRefill: now.toString(),
      });
      await redisClient.expire(bucketKey, 3600);
      return true;
    }

    return false;
  }
}
