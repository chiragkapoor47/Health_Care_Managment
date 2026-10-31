import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { AiAssistantService } from './ai-assistant.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('ai-assistant')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AiAssistantController {
  constructor(private readonly aiService: AiAssistantService) {}

  @Post('chat')
  @Roles(UserRole.PATIENT)
  async chatWithAssistant(@Request() req, @Body() body: { question: string }) {
    return this.aiService.askAssistant(req.user.id, body.question);
  }
}
