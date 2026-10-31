import { Module } from '@nestjs/common';
import { StorageService } from './storage.service';
import { StorageController } from './storage.controller';
import { CryptoService } from '../../common/crypto/crypto.service';

@Module({
  controllers: [StorageController],
  providers: [StorageService, CryptoService],
  exports: [StorageService],
})
export class StorageModule {}
