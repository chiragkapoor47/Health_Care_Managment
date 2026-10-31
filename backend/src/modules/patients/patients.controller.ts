import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { PatientsService } from './patients.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('patients')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get('dashboard')
  @Roles(UserRole.PATIENT)
  async getDashboard(@Request() req) {
    return this.patientsService.getPatientDashboard(req.user.id);
  }

  @Get('doctors')
  async getDoctors() {
    return this.patientsService.getAvailableDoctors();
  }

  @Post('appointments')
  @Roles(UserRole.PATIENT)
  async bookAppointment(@Request() req, @Body() body: any) {
    return this.patientsService.bookAppointment(req.user.id, body);
  }
}
