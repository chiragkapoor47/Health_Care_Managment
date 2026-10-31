import { Controller, Post, Get, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { PrescriptionsService } from './prescriptions.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('prescriptions')
export class PrescriptionsController {
  constructor(private readonly prescriptionsService: PrescriptionsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DOCTOR)
  async createPrescription(@Request() req, @Body() body: any) {
    const doctorProfileId = req.user.doctorProfile?.id;
    return this.prescriptionsService.createPrescription(doctorProfileId, body);
  }

  @Get('verify/:code')
  async verifyPrescription(
    @Param('code') code: string,
    @Query('tamperHash') tamperHash?: string,
  ) {
    return this.prescriptionsService.verifyPrescription(code, tamperHash);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async getPrescription(@Param('id') id: string) {
    return this.prescriptionsService.getById(id);
  }
}
