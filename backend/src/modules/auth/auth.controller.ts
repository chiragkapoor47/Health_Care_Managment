import { Controller, Post, Body, Get, Query } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() body: { email: string; password: string }) {
    return this.authService.login(body.email, body.password);
  }

  @Post('otp/request')
  async requestOtp(@Body() body: { mobileNumber: string }) {
    return this.authService.requestMockOTP(body.mobileNumber);
  }

  // --- DIFFERENT AUTHENTICATION FOR DIFFERENT USERS ---

  /**
   * 1. Patient Auth: Patient ID / Mobile Number / ABHA ID + OTP Login
   */
  @Post('patient/otp-login')
  async patientOtpLogin(@Body() body: { identifier?: string; mobileNumber?: string; otp: string; abhaId?: string }) {
    return this.authService.loginPatientWithOtp(body);
  }

  /**
   * 2. Doctor Auth: Doctor ID / Medical Council Reg No + Password + 2FA PIN
   */
  @Post('doctor/login')
  async doctorLogin(@Body() body: { identifier?: string; medicalRegNo?: string; password: string; twoFactorPin?: string }) {
    return this.authService.loginDoctorWithRegNo(body);
  }

  /**
   * 3. Lab Staff Auth: Lab ID / Lab License Number + Password
   */
  @Post('lab/login')
  async labLogin(@Body() body: { identifier?: string; licenseNumber?: string; email?: string; password: string }) {
    return this.authService.loginLabWithLicense(body);
  }

  /**
   * 4. Pharmacist Auth: Pharmacy ID / Drug License Number + Password
   */
  @Post('pharmacy/login')
  async pharmacyLogin(@Body() body: { identifier?: string; drugLicenseNumber?: string; email?: string; password: string }) {
    return this.authService.loginPharmacyWithDrugLicense(body);
  }

  /**
   * 5. Super Admin Auth: Admin ID / Master Email + Password + MFA Security Code
   */
  @Post('admin/login')
  async adminLogin(@Body() body: { identifier?: string; email?: string; password: string; mfaCode: string }) {
    return this.authService.loginAdminWithMfa(body);
  }

  /**
   * 6. Supabase Auth Token Exchange (Verifies Supabase JWT & enforces role-specific RBAC/2FA/MFA)
   */
  @Post('supabase/exchange')
  async supabaseExchange(
    @Body()
    body: {
      supabaseAccessToken: string;
      expectedRole?: string;
      secondaryCode?: string;
    },
  ) {
    return this.authService.exchangeSupabaseToken(body);
  }

  // --- REGISTRATIONS ---

  @Post('register/patient')
  async registerPatient(@Body() body: any) {
    return this.authService.registerPatient(body);
  }

  @Post('register/doctor')
  async registerDoctor(@Body() body: any) {
    return this.authService.registerDoctor(body);
  }

  @Post('register/laboratory')
  async registerLaboratory(@Body() body: any) {
    return this.authService.registerLaboratory(body);
  }

  @Post('register/pharmacy')
  async registerPharmacy(@Body() body: any) {
    return this.authService.registerPharmacy(body);
  }
}
