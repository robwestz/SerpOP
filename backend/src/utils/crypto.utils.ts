import * as crypto from 'crypto';
import * as bcrypt from 'bcrypt';

/**
 * Cryptography and hashing utilities
 */

export class CryptoUtils {
  private static readonly ENCRYPTION_ALGORITHM = 'aes-256-gcm';
  private static readonly SALT_ROUNDS = 10;

  /**
   * Hash password using bcrypt
   */
  static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.SALT_ROUNDS);
  }

  /**
   * Compare password with hash
   */
  static async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Encrypt data using AES-256-GCM
   */
  static encrypt(data: string, encryptionKey: string): {
    encrypted: string;
    iv: string;
    authTag: string;
  } {
    const key = Buffer.from(encryptionKey, 'utf-8').slice(0, 32);
    const iv = crypto.randomBytes(16);

    const cipher = crypto.createCipheriv(this.ENCRYPTION_ALGORITHM, key, iv);
    const encrypted = Buffer.concat([
      cipher.update(data, 'utf8'),
      cipher.final(),
    ]);

    const authTag = cipher.getAuthTag();

    return {
      encrypted: encrypted.toString('hex'),
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex'),
    };
  }

  /**
   * Decrypt data using AES-256-GCM
   */
  static decrypt(
    encryptedData: { encrypted: string; iv: string; authTag: string },
    encryptionKey: string,
  ): string {
    const key = Buffer.from(encryptionKey, 'utf-8').slice(0, 32);

    const decipher = crypto.createDecipheriv(
      this.ENCRYPTION_ALGORITHM,
      key,
      Buffer.from(encryptedData.iv, 'hex'),
    );

    decipher.setAuthTag(Buffer.from(encryptedData.authTag, 'hex'));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedData.encrypted, 'hex')),
      decipher.final(),
    ]);

    return decrypted.toString('utf8');
  }

  /**
   * Generate random token
   */
  static generateToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  /**
   * Generate UUID v4
   */
  static generateUUID(): string {
    return crypto.randomUUID();
  }

  /**
   * Hash string using SHA-256
   */
  static sha256(data: string): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Hash string using MD5
   */
  static md5(data: string): string {
    return crypto.createHash('md5').update(data).digest('hex');
  }

  /**
   * Generate HMAC
   */
  static hmac(data: string, secret: string, algorithm: string = 'sha256'): string {
    return crypto.createHmac(algorithm, secret).update(data).digest('hex');
  }

  /**
   * Generate API key
   */
  static generateApiKey(prefix: string = 'sk'): string {
    const randomPart = this.generateToken(24);
    return `${prefix}_${randomPart}`;
  }

  /**
   * Generate secure random string
   */
  static generateSecureRandom(length: number, charset?: string): string {
    const defaultCharset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const chars = charset || defaultCharset;
    const randomBytes = crypto.randomBytes(length);

    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars[randomBytes[i] % chars.length];
    }

    return result;
  }

  /**
   * Generate OTP (One-Time Password)
   */
  static generateOTP(length: number = 6): string {
    const min = Math.pow(10, length - 1);
    const max = Math.pow(10, length) - 1;
    const randomBytes = crypto.randomBytes(4);
    const randomNumber = randomBytes.readUInt32BE(0);
    return String(min + (randomNumber % (max - min + 1)));
  }

  /**
   * Sign data
   */
  static sign(data: string, privateKey: string): string {
    const sign = crypto.createSign('RSA-SHA256');
    sign.update(data);
    return sign.sign(privateKey, 'hex');
  }

  /**
   * Verify signature
   */
  static verify(data: string, signature: string, publicKey: string): boolean {
    const verify = crypto.createVerify('RSA-SHA256');
    verify.update(data);
    return verify.verify(publicKey, signature, 'hex');
  }

  /**
   * Encode to Base64
   */
  static base64Encode(data: string): string {
    return Buffer.from(data, 'utf-8').toString('base64');
  }

  /**
   * Decode from Base64
   */
  static base64Decode(data: string): string {
    return Buffer.from(data, 'base64').toString('utf-8');
  }

  /**
   * URL-safe Base64 encode
   */
  static base64UrlEncode(data: string): string {
    return this.base64Encode(data)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  }

  /**
   * URL-safe Base64 decode
   */
  static base64UrlDecode(data: string): string {
    let base64 = data
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    while (base64.length % 4) {
      base64 += '=';
    }

    return this.base64Decode(base64);
  }
}
