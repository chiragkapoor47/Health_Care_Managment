import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get('health')
  getHealth() {
    return {
      status: 'ok',
      service: 'aegishealth-backend',
      timestamp: new Date().toISOString(),
      blockchain: 'Hyperledger Fabric v2.5 Consensus Adapter Active',
    };
  }

  @Get()
  getRoot() {
    return {
      name: 'AegisHealth Blockchain Healthcare API',
      version: '1.0.0',
      docs: '/api/docs',
      health: '/health',
    };
  }
}
