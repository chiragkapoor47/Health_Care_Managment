import { Injectable, Logger } from '@nestjs/common';
import { CryptoService } from '../../common/crypto/crypto.service';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly uploadDir = path.resolve(process.env.STORAGE_DIR || './uploads');

  constructor(private readonly crypto: CryptoService) {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  /**
   * Stores a document encrypted with AES-256-GCM and computes canonical SHA-256
   */
  async storeEncryptedFile(
    fileBuffer: Buffer,
    originalName: string,
    mimeType: string,
  ): Promise<{
    fileId: string;
    filePath: string;
    rawDocumentHash: string;
    encryptedDataLength: number;
  }> {
    const rawDocumentHash = this.crypto.calculateSHA256(fileBuffer);
    const { encryptedData, iv, authTag } = this.crypto.encryptAESGCM(fileBuffer);

    const fileId = `DOC_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    const storageObject = {
      fileId,
      originalName,
      mimeType,
      rawDocumentHash,
      iv,
      authTag,
      encryptedData,
    };

    const filePath = path.join(this.uploadDir, `${fileId}.enc.json`);
    await fs.promises.writeFile(filePath, JSON.stringify(storageObject), 'utf-8');

    this.logger.log(`Document stored encrypted (AES-256-GCM): ${fileId} [SHA256: ${rawDocumentHash}]`);

    return {
      fileId,
      filePath,
      rawDocumentHash,
      encryptedDataLength: encryptedData.length,
    };
  }

  /**
   * Retrieves and decrypts a document, verifying integrity
   */
  async retrieveDecryptedFile(fileId: string): Promise<{
    buffer: Buffer;
    originalName: string;
    mimeType: string;
    rawDocumentHash: string;
  }> {
    const filePath = path.join(this.uploadDir, `${fileId}.enc.json`);
    if (!fs.existsSync(filePath)) {
      throw new Error(`File ${fileId} not found in secure storage`);
    }

    const content = JSON.parse(await fs.promises.readFile(filePath, 'utf-8'));
    const decryptedBuffer = this.crypto.decryptAESGCM(
      content.encryptedData,
      content.iv,
      content.authTag,
    );

    // Verify hash integrity
    const recomputedHash = this.crypto.calculateSHA256(decryptedBuffer);
    if (recomputedHash !== content.rawDocumentHash) {
      throw new Error('Integrity violation: Decrypted file hash does not match original stored hash');
    }

    return {
      buffer: decryptedBuffer,
      originalName: content.originalName,
      mimeType: content.mimeType,
      rawDocumentHash: content.rawDocumentHash,
    };
  }
}
