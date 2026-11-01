import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { DoctorsService } from './doctors.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @Get('dashboard-stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DOCTOR)
  async getStats(@Request() req) {
    const doctorId = req.user.doctorProfile?.id;
    return this.doctorsService.getDashboardStats(doctorId);
  }

  @Get('search-patients')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DOCTOR)
  async searchPatients(@Query('q') q: string) {
    return this.doctorsService.searchPatients(q || '');
  }

  @Get('patients/:id/medical-history')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DOCTOR)
  async getHistory(@Request() req, @Param('id') patientId: string) {
    const doctorId = req.user.doctorProfile?.id;
    return this.doctorsService.getPatientMedicalHistory(doctorId, req.user.id, patientId);
  }

  @Post('consultations')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DOCTOR)
  async recordConsultation(@Request() req, @Body() body: any) {
    const doctorId = req.user.doctorProfile?.id;
    return this.doctorsService.recordConsultation(doctorId, body);
  }

  @Get('appointments')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DOCTOR)
  async getAppointments(@Request() req) {
    const doctorId = req.user.doctorProfile?.id;
    return this.doctorsService.getDoctorAppointments(doctorId);
  }

  @Put('appointments/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DOCTOR)
  async updateAppointmentStatus(
    @Request() req,
    @Param('id') id: string,
    @Body() body: { status: 'CONFIRMED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED'; doctorNotes?: string },
  ) {
    const doctorId = req.user.doctorProfile?.id;
    return this.doctorsService.updateAppointmentStatus(doctorId, id, body.status, body.doctorNotes);
  }

  @Put('settings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DOCTOR)
  async updateSettings(@Request() req, @Body() body: any) {
    const doctorId = req.user.doctorProfile?.id;
    return this.doctorsService.updateDoctorSettings(doctorId, body);
  }
}
