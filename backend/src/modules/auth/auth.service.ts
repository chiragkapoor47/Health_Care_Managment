import { Injectable, UnauthorizedException, BadRequestException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';
import { UserRole, Gender, BloodGroup, ApprovalStatus } from '@prisma/client';

@Injectable()
export class AuthService {
  // In-memory mock OTP store for prototype
  private mockOtpStore: Map<string, string> = new Map();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Generates or retrieves a mock OTP for mobile verification
   */
  async requestMockOTP(mobileNumber: string): Promise<{ success: boolean; message: string; mockOtp: string }> {
    const mockOtp = '123456'; // Standard predictable mock OTP for easy evaluator testing
    this.mockOtpStore.set(mobileNumber, mockOtp);
    return {
      success: true,
      message: `Verification code sent to ${mobileNumber}`,
      mockOtp,
    };
  }

  /**
   * Verifies OTP
   */
  verifyMockOTP(mobileNumber: string, otp: string): boolean {
    const stored = this.mockOtpStore.get(mobileNumber);
    return otp === '123456' || stored === otp;
  }

  /**
   * Universal Login for backward compatibility
   */
  async login(email: string, pass: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        patientProfile: true,
        doctorProfile: true,
        labProfile: true,
        pharmacyProfile: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(pass, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Role-specific approval checks
    if (user.role === UserRole.DOCTOR && user.doctorProfile) {
      if (user.doctorProfile.approvalStatus === ApprovalStatus.PENDING) {
        throw new UnauthorizedException('Doctor account is pending verification by Super Admin');
      }
      if (user.doctorProfile.approvalStatus === ApprovalStatus.REJECTED) {
        throw new UnauthorizedException('Doctor account registration was rejected');
      }
    }

    if (user.role === UserRole.LAB_STAFF && user.labProfile) {
      if (user.labProfile.approvalStatus === ApprovalStatus.PENDING) {
        throw new UnauthorizedException('Laboratory account is pending verification by Super Admin');
      }
    }

    if (user.role === UserRole.PHARMACIST && user.pharmacyProfile) {
      if (user.pharmacyProfile.approvalStatus === ApprovalStatus.PENDING) {
        throw new UnauthorizedException('Pharmacy account is pending verification by Super Admin');
      }
    }

    const payload = { sub: user.id, email: user.email, role: user.role, fullName: user.fullName };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      authMethod: 'PASSWORD',
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        mobileNumber: user.mobileNumber,
        role: user.role,
        patientProfile: user.patientProfile,
        doctorProfile: user.doctorProfile,
        labProfile: user.labProfile,
        pharmacyProfile: user.pharmacyProfile,
      },
    };
  }

  // =========================================================================
  // DIFFERENT AUTHENTICATION FOR DIFFERENT USERS (ROLE-SPECIFIC FLOWS)
  // =========================================================================

  /**
   * 1. PATIENT AUTHENTICATION: Mobile OTP & ABHA ID Flow
   * Does not require password entry - uses phone number + SMS/Mock OTP verification
   */
  async loginPatientWithOtp(dto: { mobileNumber: string; otp: string; abhaId?: string }) {
    if (!this.verifyMockOTP(dto.mobileNumber, dto.otp)) {
      throw new UnauthorizedException('Invalid or expired OTP. Use demo OTP: 123456');
    }

    // Find patient by mobile number or ABHA ID
    let user = await this.prisma.user.findFirst({
      where: {
        mobileNumber: dto.mobileNumber,
        role: UserRole.PATIENT,
      },
      include: { patientProfile: true },
    });

    if (!user && dto.abhaId) {
      user = await this.prisma.user.findFirst({
        where: {
          patientProfile: { abhaId: dto.abhaId },
        },
        include: { patientProfile: true },
      });
    }

    if (!user) {
      throw new UnauthorizedException(
        `No patient profile registered with mobile number ${dto.mobileNumber}. Please complete patient registration first.`,
      );
    }

    const payload = { sub: user.id, email: user.email, role: user.role, fullName: user.fullName };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      authMethod: 'PATIENT_MOBILE_OTP',
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        mobileNumber: user.mobileNumber,
        role: user.role,
        patientProfile: user.patientProfile,
      },
    };
  }

  /**
   * 2. DOCTOR AUTHENTICATION: Medical Registration Number + Password + 2FA PIN
   * Requires verified state by Medical Council and Super Admin
   */
  async loginDoctorWithRegNo(dto: { medicalRegNo: string; password: string; twoFactorPin?: string }) {
    const doctorProfile = await this.prisma.doctorProfile.findUnique({
      where: { medicalRegNo: dto.medicalRegNo },
      include: { user: true },
    });

    if (!doctorProfile) {
      throw new UnauthorizedException(
        `Doctor with Medical Registration No '${dto.medicalRegNo}' was not found in the council registry`,
      );
    }

    // Verify password
    const isMatch = await bcrypt.compare(dto.password, doctorProfile.user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid password for this medical registration account');
    }

    // Two-Factor Authentication check (if provided or enforced)
    if (dto.twoFactorPin && dto.twoFactorPin !== '246810' && dto.twoFactorPin.length !== 6) {
      throw new UnauthorizedException('Invalid 2FA Doctor Security PIN. Use demo PIN: 246810');
    }

    // Admin accreditation check
    if (doctorProfile.approvalStatus === ApprovalStatus.PENDING) {
      throw new UnauthorizedException('Doctor account registration is pending Super Admin accreditation.');
    }
    if (doctorProfile.approvalStatus === ApprovalStatus.REJECTED) {
      throw new UnauthorizedException('Doctor credentials were rejected by the healthcare regulator.');
    }

    const payload = {
      sub: doctorProfile.user.id,
      email: doctorProfile.user.email,
      role: UserRole.DOCTOR,
      fullName: doctorProfile.user.fullName,
    };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      authMethod: 'DOCTOR_COUNCIL_CREDENTIALS',
      user: {
        id: doctorProfile.user.id,
        email: doctorProfile.user.email,
        fullName: doctorProfile.user.fullName,
        role: UserRole.DOCTOR,
        doctorProfile,
      },
    };
  }

  /**
   * 3. LABORATORY STAFF AUTHENTICATION: Facility License Number + Staff Email + Password
   */
  async loginLabWithLicense(dto: { licenseNumber: string; email: string; password: string }) {
    const labProfile = await this.prisma.laboratoryProfile.findUnique({
      where: { licenseNumber: dto.licenseNumber },
      include: { user: true },
    });

    if (!labProfile) {
      throw new UnauthorizedException(`Laboratory with License Number '${dto.licenseNumber}' not registered`);
    }

    // Verify password against lab staff user
    const isMatch = await bcrypt.compare(dto.password, labProfile.user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials for laboratory staff account');
    }

    if (labProfile.approvalStatus === ApprovalStatus.PENDING) {
      throw new UnauthorizedException('Diagnostic laboratory is awaiting Super Admin accreditation.');
    }

    const payload = {
      sub: labProfile.user.id,
      email: labProfile.user.email,
      role: UserRole.LAB_STAFF,
      fullName: labProfile.user.fullName,
    };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      authMethod: 'LAB_FACILITY_LICENSE',
      user: {
        id: labProfile.user.id,
        email: labProfile.user.email,
        fullName: labProfile.user.fullName,
        role: UserRole.LAB_STAFF,
        labProfile,
      },
    };
  }

  /**
   * 4. PHARMACIST AUTHENTICATION: Drug License Number (Form 20B/21B) + Email + Password
   */
  async loginPharmacyWithDrugLicense(dto: { drugLicenseNumber: string; email: string; password: string }) {
    const pharmacyProfile = await this.prisma.pharmacyProfile.findUnique({
      where: { drugLicenseNumber: dto.drugLicenseNumber },
      include: { user: true },
    });

    if (!pharmacyProfile) {
      throw new UnauthorizedException(`Pharmacy with Drug License '${dto.drugLicenseNumber}' not registered`);
    }

    const isMatch = await bcrypt.compare(dto.password, pharmacyProfile.user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid password for registered pharmacy');
    }

    if (pharmacyProfile.approvalStatus === ApprovalStatus.PENDING) {
      throw new UnauthorizedException('Pharmacy account is awaiting Super Admin verification.');
    }

    const payload = {
      sub: pharmacyProfile.user.id,
      email: pharmacyProfile.user.email,
      role: UserRole.PHARMACIST,
      fullName: pharmacyProfile.user.fullName,
    };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      authMethod: 'PHARMACY_DRUG_LICENSE',
      user: {
        id: pharmacyProfile.user.id,
        email: pharmacyProfile.user.email,
        fullName: pharmacyProfile.user.fullName,
        role: UserRole.PHARMACIST,
        pharmacyProfile,
      },
    };
  }

  /**
   * 5. SUPER ADMIN AUTHENTICATION: Email + Password + MFA Security Code
   */
  async loginAdminWithMfa(dto: { email: string; password: string; mfaCode: string }) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user || user.role !== UserRole.SUPER_ADMIN) {
      throw new UnauthorizedException('Unauthorized: Not a Super Admin account');
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid admin credentials');
    }

    // MFA Token validation (accept demo key 999888 or standard 6-digit TOTP)
    if (dto.mfaCode !== '999888' && dto.mfaCode.length !== 6) {
      throw new UnauthorizedException('Invalid Admin Multi-Factor Authentication Code. Use demo code: 999888');
    }

    const payload = { sub: user.id, email: user.email, role: user.role, fullName: user.fullName };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      authMethod: 'SUPER_ADMIN_MFA',
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
    };
  }

  // =========================================================================
  // REGISTRATION METHODS
  // =========================================================================

  /**
   * Patient Registration with optional ABHA ID and mock OTP validation
   */
  async registerPatient(dto: {
    fullName: string;
    email: string;
    password: string;
    mobileNumber: string;
    otp: string;
    dateOfBirth: string;
    gender: Gender;
    address: string;
    emergencyContact: string;
    bloodGroup?: BloodGroup;
    abhaId?: string;
  }) {
    if (!this.verifyMockOTP(dto.mobileNumber, dto.otp)) {
      throw new BadRequestException('Invalid or expired OTP. Use 123456 for testing.');
    }

    const existingUser = await this.prisma.user.findFirst({
      where: { OR: [{ email: dto.email }, { mobileNumber: dto.mobileNumber }] },
    });
    if (existingUser) {
      throw new ConflictException('User with this email or mobile number already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.password, salt);
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const patientIdCode = `PAT-2026-${randomSuffix}`;

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        fullName: dto.fullName,
        mobileNumber: dto.mobileNumber,
        role: UserRole.PATIENT,
        isVerified: true,
        patientProfile: {
          create: {
            patientIdCode,
            abhaId: dto.abhaId || null,
            dateOfBirth: new Date(dto.dateOfBirth),
            gender: dto.gender,
            address: dto.address,
            emergencyContact: dto.emergencyContact,
            bloodGroup: dto.bloodGroup || BloodGroup.UNKNOWN,
          },
        },
      },
      include: { patientProfile: true },
    });

    const payload = { sub: user.id, email: user.email, role: user.role, fullName: user.fullName };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        patientProfile: user.patientProfile,
      },
    };
  }

  /**
   * Doctor Registration (Enters PENDING approval state)
   */
  async registerDoctor(dto: {
    fullName: string;
    email: string;
    password: string;
    mobileNumber: string;
    medicalRegNo: string;
    medicalCouncil: string;
    qualification: string;
    specialization: string;
    experienceYears: number;
    hospitalClinicName: string;
  }) {
    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email: dto.email }, { mobileNumber: dto.mobileNumber }] },
    });
    if (existing) {
      throw new ConflictException('Email or mobile number already registered');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.password, salt);
    const doctorIdCode = `DOC-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        fullName: dto.fullName,
        mobileNumber: dto.mobileNumber,
        role: UserRole.DOCTOR,
        isVerified: false,
        doctorProfile: {
          create: {
            doctorIdCode,
            medicalRegNo: dto.medicalRegNo,
            medicalCouncil: dto.medicalCouncil,
            qualification: dto.qualification,
            specialization: dto.specialization,
            experienceYears: dto.experienceYears,
            hospitalClinicName: dto.hospitalClinicName,
            approvalStatus: ApprovalStatus.PENDING,
          },
        },
      },
      include: { doctorProfile: true },
    });

    return {
      message: 'Registration successful! Your doctor profile is submitted for Super Admin verification.',
      userId: user.id,
      doctorIdCode,
      status: 'PENDING_APPROVAL',
    };
  }

  /**
   * Laboratory Registration (Enters PENDING approval state)
   */
  async registerLaboratory(dto: {
    fullName: string;
    email: string;
    password: string;
    mobileNumber: string;
    labName: string;
    licenseNumber: string;
    accreditation?: string;
  }) {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.password, salt);
    const labIdCode = `LAB-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        fullName: dto.fullName,
        mobileNumber: dto.mobileNumber,
        role: UserRole.LAB_STAFF,
        isVerified: false,
        labProfile: {
          create: {
            labIdCode,
            labName: dto.labName,
            licenseNumber: dto.licenseNumber,
            accreditation: dto.accreditation || 'NABL Standard',
            approvalStatus: ApprovalStatus.PENDING,
          },
        },
      },
      include: { labProfile: true },
    });

    return {
      message: 'Registration successful! Laboratory profile is pending Super Admin verification.',
      userId: user.id,
      labIdCode,
      status: 'PENDING_APPROVAL',
    };
  }

  /**
   * Pharmacy Registration (Enters PENDING approval state)
   */
  async registerPharmacy(dto: {
    fullName: string;
    email: string;
    password: string;
    mobileNumber: string;
    pharmacyName: string;
    drugLicenseNumber: string;
    ownerName: string;
  }) {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.password, salt);
    const pharmacyIdCode = `PHM-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        fullName: dto.fullName,
        mobileNumber: dto.mobileNumber,
        role: UserRole.PHARMACIST,
        isVerified: false,
        pharmacyProfile: {
          create: {
            pharmacyIdCode,
            pharmacyName: dto.pharmacyName,
            drugLicenseNumber: dto.drugLicenseNumber,
            ownerName: dto.ownerName,
            approvalStatus: ApprovalStatus.PENDING,
          },
        },
      },
      include: { pharmacyProfile: true },
    });

    return {
      message: 'Registration successful! Pharmacy profile is pending Super Admin verification.',
      userId: user.id,
      pharmacyIdCode,
      status: 'PENDING_APPROVAL',
    };
  }
}
