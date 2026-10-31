import { Controller, Get, Post, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { PharmacyService } from './pharmacy.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('pharmacy')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PharmacyController {
  constructor(private readonly pharmacyService: PharmacyService) {}

  @Get('inventory')
  @Roles(UserRole.PHARMACIST)
  async getInventory(@Request() req) {
    const pharmacyId = req.user.pharmacyProfile?.id;
    return this.pharmacyService.getInventory(pharmacyId);
  }

  @Post('inventory')
  @Roles(UserRole.PHARMACIST)
  async addMedicine(@Request() req, @Body() body: any) {
    const pharmacyId = req.user.pharmacyProfile?.id;
    return this.pharmacyService.addMedicine(pharmacyId, body);
  }

  @Get('prescriptions/verify/:code')
  @Roles(UserRole.PHARMACIST)
  async verifyPrescription(@Param('code') code: string) {
    return this.pharmacyService.verifyPrescriptionForDispensing(code);
  }

  @Post('dispense')
  @Roles(UserRole.PHARMACIST)
  async dispense(@Request() req, @Body() body: any) {
    const pharmacyId = req.user.pharmacyProfile?.id;
    const pharmacistName = req.user.fullName;
    return this.pharmacyService.dispensePrescription(pharmacyId, pharmacistName, body);
  }

  @Get('dispensing-history')
  @Roles(UserRole.PHARMACIST)
  async getHistory(@Request() req) {
    const pharmacyId = req.user.pharmacyProfile?.id;
    return this.pharmacyService.getDispensingHistory(pharmacyId);
  }
}
