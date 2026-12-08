import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from 'crypto';

@Injectable()
export class IntegrationEncryptionService {
  private readonly key: Buffer;

  constructor(private readonly configService: ConfigService) {
    const encryptionKey = this.configService.get<string>(
      'INTEGRATION_ENCRYPTION_KEY',
    );

    if (
      !encryptionKey ||
      !/^[a-fA-F0-9]{64}$/.test(encryptionKey)
    ) {
      throw new InternalServerErrorException(
        'INTEGRATION_ENCRYPTION_KEY must be a 64-character hex string',
      );
    }

    this.key = Buffer.from(encryptionKey, 'hex');
  }

  encrypt(value: unknown): string {
    const iv = randomBytes(12);

    const cipher = createCipheriv(
      'aes-256-gcm',
      this.key,
      iv,
    );

    const plaintext = JSON.stringify(value);

    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);

    const authTag = cipher.getAuthTag();

    return [
      iv.toString('hex'),
      authTag.toString('hex'),
      encrypted.toString('hex'),
    ].join(':');
  }

  decrypt<T>(encryptedValue: string): T {
    try {
      const [ivHex, authTagHex, encryptedHex] =
        encryptedValue.split(':');

      if (!ivHex || !authTagHex || !encryptedHex) {
        throw new Error('Invalid encrypted payload');
      }

      const decipher = createDecipheriv(
        'aes-256-gcm',
        this.key,
        Buffer.from(ivHex, 'hex'),
      );

      decipher.setAuthTag(
        Buffer.from(authTagHex, 'hex'),
      );

      const decrypted = Buffer.concat([
        decipher.update(
          Buffer.from(encryptedHex, 'hex'),
        ),
        decipher.final(),
      ]);

      return JSON.parse(decrypted.toString('utf8')) as T;
    } catch {
      throw new InternalServerErrorException(
        'Unable to decrypt integration credentials',
      );
    }
  }
}