import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { PatientsService } from './patients.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get('dashboard')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PATIENT)
  async getDashboard(@Request() req) {
    return this.patientsService.getPatientDashboard(req.user.id);
  }

  @Get('doctors')
  async getDoctors(
    @Query('q') query?: string,
    @Query('specialization') specialization?: string,
    @Query('city') city?: string,
    @Query('isEmergency') isEmergency?: string,
    @Query('isOnline') isOnline?: string,
  ) {
    return this.patientsService.searchDoctors({
      query,
      specialization,
      city,
      isEmergency: isEmergency === 'true' ? true : isEmergency === 'false' ? false : undefined,
      isOnline: isOnline === 'true' ? true : isOnline === 'false' ? false : undefined,
    });
  }

  @Post('appointments')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PATIENT)
  async bookAppointment(@Request() req, @Body() body: any) {
    return this.patientsService.bookAppointment(req.user.id, body);
  }

  @Post('lab-orders')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PATIENT)
  async bookLabTest(@Request() req, @Body() body: any) {
    return this.patientsService.bookLabTest(req.user.id, body);
  }

  @Get('generic-medicines')
  async getGenerics(
    @Query('genericGroup') genericGroup?: string,
    @Query('q') q?: string,
  ) {
    return this.patientsService.getGenericAlternatives(genericGroup, q);
  }

  @Post('medicine-orders')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PATIENT)
  async orderMedicines(@Request() req, @Body() body: any) {
    return this.patientsService.orderPrescriptionMedicines(req.user.id, body);
  }

  @Get('notifications')
  @UseGuards(JwtAuthGuard)
  async getNotifications(@Request() req) {
    return this.patientsService.getNotifications(req.user.id);
  }

  @Put('notifications/:id/read')
  @UseGuards(JwtAuthGuard)
  async markNotificationRead(@Param('id') id: string) {
    return this.patientsService.markNotificationRead(id);
  }
}
