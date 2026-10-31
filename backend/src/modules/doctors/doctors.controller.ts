import { Controller, Get, Post, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { DoctorsService } from './doctors.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('doctors')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @Get('dashboard-stats')
  @Roles(UserRole.DOCTOR)
  async getStats(@Request() req) {
    const doctorId = req.user.doctorProfile?.id;
    return this.doctorsService.getDashboardStats(doctorId);
  }

  @Get('search-patients')
  @Roles(UserRole.DOCTOR)
  async searchPatients(@Query('q') q: string) {
    return this.doctorsService.searchPatients(q || '');
  }

  @Get('patients/:id/medical-history')
  @Roles(UserRole.DOCTOR)
  async getHistory(@Request() req, @Param('id') patientId: string) {
    const doctorId = req.user.doctorProfile?.id;
    return this.doctorsService.getPatientMedicalHistory(doctorId, req.user.id, patientId);
  }

  @Post('consultations')
  @Roles(UserRole.DOCTOR)
  async recordConsultation(@Request() req, @Body() body: any) {
    const doctorId = req.user.doctorProfile?.id;
    return this.doctorsService.recordConsultation(doctorId, body);
  }
}
