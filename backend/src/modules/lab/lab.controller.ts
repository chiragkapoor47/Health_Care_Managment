import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { LabService } from './lab.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('lab')
export class LabController {
  constructor(private readonly labService: LabService) {}

  @Get('tests')
  async getTests(@Query('labId') labId?: string) {
    return this.labService.getTestCatalog(labId);
  }

  @Post('tests')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LAB_STAFF)
  async addTest(@Request() req, @Body() body: any) {
    const labId = req.user.labProfile?.id;
    return this.labService.addTestToCatalog(labId, body);
  }

  @Post('orders')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DOCTOR)
  async createOrder(@Request() req, @Body() body: any) {
    const doctorId = req.user.doctorProfile?.id;
    return this.labService.createOrder(doctorId, body);
  }

  @Get('my-orders')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LAB_STAFF)
  async getMyOrders(@Request() req) {
    const labId = req.user.labProfile?.id;
    return this.labService.getLabOrders(labId);
  }

  @Put('orders/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LAB_STAFF)
  async updateStatus(
    @Param('id') id: string,
    @Body() body: { status: any; rejectionReason?: string },
  ) {
    return this.labService.updateOrderStatus(id, body.status, body.rejectionReason);
  }

  @Post('orders/:id/report')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LAB_STAFF)
  async finalizeReport(@Request() req, @Param('id') id: string, @Body() body: any) {
    const labId = req.user.labProfile?.id;
    return this.labService.finalizeLabReport(id, labId, body);
  }

  @Get('reports/verify/:code')
  async verifyReport(
    @Param('code') code: string,
    @Query('tamperHash') tamperHash?: string,
  ) {
    return this.labService.verifyLabReport(code, tamperHash);
  }

  @Put('settings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LAB_STAFF)
  async updateSettings(@Request() req, @Body() body: any) {
    const labId = req.user.labProfile?.id;
    return this.labService.updateLabSettings(labId, body);
  }
}
