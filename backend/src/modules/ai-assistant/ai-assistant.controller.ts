import { Controller, Post, Get, Body, UseGuards, Request } from '@nestjs/common';
import { AiAssistantService } from './ai-assistant.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('ai-assistant')
export class AiAssistantController {
  constructor(private readonly aiService: AiAssistantService) {}

  /**
   * Public Connectivity & Health Probe
   * Accessible by the frontend to display live microservice connection status
   */
  @Get('status')
  async getStatus() {
    return this.aiService.checkHealth();
  }

  /**
   * Unified Frontend AI Query (Public & Demonstration Access)
   * Connects the frontend directly to the AI service with optional patient record grounding
   */
  @Post('query')
  async publicQuery(
    @Body() body: { question: string; patientIdCode?: string },
  ) {
    return this.aiService.askClinicalQuery(body.question, body.patientIdCode);
  }

  /**
   * Authenticated Patient & Clinician Medical Chat
   * Strictly scopes records to the authenticated user's ID
   */
  @Post('chat')
  @UseGuards(JwtAuthGuard)
  async chatWithAssistant(
    @Request() req,
    @Body() body: { question: string; patientIdCode?: string },
  ) {
    if (req.user?.role === UserRole.PATIENT) {
      return this.aiService.askAssistant(req.user.id, body.question);
    }
    // Clinicians querying with a specific patient context
    return this.aiService.askClinicalQuery(body.question, body.patientIdCode);
  }
}
