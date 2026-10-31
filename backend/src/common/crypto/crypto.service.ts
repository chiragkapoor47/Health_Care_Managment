import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class CryptoService {
  private readonly algorithm = 'aes-256-gcm';
  // 32-byte secret key (derive or fallback from env)
  private readonly secretKey = crypto.scryptSync(
    process.env.DOCUMENT_ENCRYPTION_SECRET || 'healthcare-blockchain-super-secret-key-32',
    'salt-healthcare',
    32,
  );

  /**
   * Calculates SHA-256 hash of a buffer or string
   */
  calculateSHA256(data: string | Buffer): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Calculates canonical SHA-256 hash of any JSON object (deterministic key ordering)
   */
  calculateObjectHash(obj: any): string {
    const canonicalString = JSON.stringify(obj, Object.keys(obj).sort());
    return this.calculateSHA256(canonicalString);
  }

  /**
   * Encrypts plaintext buffer or string using AES-256-GCM
   */
  encryptAESGCM(data: string | Buffer): {
    encryptedData: string;
    iv: string;
    authTag: string;
  } {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(this.algorithm, this.secretKey, iv);
    
    const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return {
      encryptedData: encrypted.toString('base64'),
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex'),
    };
  }

  /**
   * Decrypts AES-256-GCM encrypted data
   */
  decryptAESGCM(encryptedBase64: string, ivHex: string, authTagHex: string): Buffer {
    const decipher = crypto.createDecipheriv(
      this.algorithm,
      this.secretKey,
      Buffer.from(ivHex, 'hex'),
    );
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedBase64, 'base64')),
      decipher.final(),
    ]);

    return decrypted;
  }
}
