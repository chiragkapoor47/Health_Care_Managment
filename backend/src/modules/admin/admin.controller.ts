import { Controller, Get, Put, Body, Param, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole, ApprovalStatus } from '@prisma/client';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  async getStats() {
    return this.adminService.getPlatformStats();
  }

  @Get('approvals')
  async getPendingApprovals() {
    return this.adminService.getPendingApprovals();
  }

  @Put('approvals/:type/:id')
  async updateApproval(
    @Param('type') type: 'DOCTOR' | 'LAB' | 'PHARMACY',
    @Param('id') id: string,
    @Body() body: { status: ApprovalStatus },
  ) {
    return this.adminService.updateApprovalStatus(type, id, body.status);
  }

  @Get('appointments')
  async getAllAppointments() {
    return this.adminService.getAllAppointments();
  }

  @Get('lab-orders')
  async getAllLabOrders() {
    return this.adminService.getAllLabOrders();
  }

  @Get('medicine-orders')
  async getAllMedicineOrders() {
    return this.adminService.getAllMedicineOrders();
  }

  @Get('blockchain/transactions')
  async getBlockchainTransactions() {
    return this.adminService.getBlockchainTransactions();
  }

  @Get('audit-logs')
  async getAuditLogs() {
    return this.adminService.getAuditLogs();
  }

  @Get('users')
  async getAllUsers() {
    return this.adminService.getAllUsers();
  }
}
