import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { PharmacyService } from './pharmacy.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('pharmacy')
export class PharmacyController {
  constructor(private readonly pharmacyService: PharmacyService) {}

  @Get('list')
  async getVerifiedPharmacies() {
    return this.pharmacyService.getVerifiedPharmacies();
  }

  @Get('inventory')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PHARMACIST)
  async getInventory(@Request() req) {
    const pharmacyId = req.user.pharmacyProfile?.id;
    return this.pharmacyService.getInventory(pharmacyId);
  }

  @Post('inventory')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PHARMACIST)
  async addMedicine(@Request() req, @Body() body: any) {
    const pharmacyId = req.user.pharmacyProfile?.id;
    return this.pharmacyService.addMedicine(pharmacyId, body);
  }

  @Get('prescriptions/verify/:code')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PHARMACIST)
  async verifyPrescription(@Param('code') code: string) {
    return this.pharmacyService.verifyPrescriptionForDispensing(code);
  }

  @Post('dispense')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PHARMACIST)
  async dispense(@Request() req, @Body() body: any) {
    const pharmacyId = req.user.pharmacyProfile?.id;
    const pharmacistName = req.user.fullName;
    return this.pharmacyService.dispensePrescription(pharmacyId, pharmacistName, body);
  }

  @Get('dispensing-history')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PHARMACIST)
  async getHistory(@Request() req) {
    const pharmacyId = req.user.pharmacyProfile?.id;
    return this.pharmacyService.getDispensingHistory(pharmacyId);
  }

  @Get('orders')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PHARMACIST)
  async getOrders(@Request() req) {
    const pharmacyId = req.user.pharmacyProfile?.id;
    return this.pharmacyService.getIncomingOrders(pharmacyId);
  }

  @Put('orders/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PHARMACIST)
  async updateOrderStatus(
    @Request() req,
    @Param('id') id: string,
    @Body() body: { status: string; deliveryPersonName?: string; deliveryPersonContact?: string; estimatedDeliveryTime?: string },
  ) {
    const pharmacyId = req.user.pharmacyProfile?.id;
    return this.pharmacyService.updateMedicineOrderStatus(pharmacyId, id, body);
  }
}
