import { Global, Module } from '@nestjs/common';
import { BlockchainService } from './blockchain.service';
import { CryptoService } from '../../common/crypto/crypto.service';

@Global()
@Module({
  providers: [BlockchainService, CryptoService],
  exports: [BlockchainService, CryptoService],
})
export class BlockchainModule {}
