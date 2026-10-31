import { Controller, Post, Get, Param, UseGuards, UseInterceptors, UploadedFile, Res } from '@nestjs/common';
import { StorageService } from './storage.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';

@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file: any) {
    if (!file) throw new Error('No file provided');
    return this.storageService.storeEncryptedFile(file.buffer, file.originalname, file.mimetype);
  }

  @Get('download/:fileId')
  @UseGuards(JwtAuthGuard)
  async downloadFile(@Param('fileId') fileId: string, @Res() res: Response) {
    const file = await this.storageService.retrieveDecryptedFile(fileId);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.originalName}"`);
    res.setHeader('X-Document-SHA256', file.rawDocumentHash);
    res.send(file.buffer);
  }
}
