import { Controller, Get, Post, Put, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ConsentService } from './consent.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole, ConsentScopeType } from '@prisma/client';

@Controller('consent')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ConsentController {
  constructor(private readonly consentService: ConsentService) {}

  @Post('grant')
  @Roles(UserRole.PATIENT)
  async grantConsent(
    @Request() req,
    @Body() body: { doctorId: string; scope: ConsentScopeType; durationDays: number },
  ) {
    return this.consentService.grantConsent(req.user.id, body);
  }

  @Put('revoke/:id')
  @Roles(UserRole.PATIENT)
  async revokeConsent(@Request() req, @Param('id') id: string) {
    return this.consentService.revokeConsent(req.user.id, id);
  }

  @Get('my-consents')
  @Roles(UserRole.PATIENT)
  async getMyConsents(@Request() req) {
    return this.consentService.getPatientConsents(req.user.id);
  }

  @Get('my-audit-trail')
  @Roles(UserRole.PATIENT)
  async getMyAuditTrail(@Request() req) {
    return this.consentService.getPatientAccessAudit(req.user.id);
  }
}
