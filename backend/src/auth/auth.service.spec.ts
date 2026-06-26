import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import * as nodemailer from 'nodemailer';

jest.mock('bcryptjs');
jest.mock('nodemailer');

describe('AuthService', () => {
  let service: AuthService;
  let prisma: jest.Mocked<PrismaService>;
  let jwtService: jest.Mocked<JwtService>;
  let configService: jest.Mocked<ConfigService>;

  const mockUser = {
    id: 'user-id',
    name: 'Test',
    email: 'test@example.com',
    passwordHash: 'hash',
    role: 'CLIENT',
    emailVerified: false,
    balance: 0,
    refreshTokens: [],
  };

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn(),
            decode: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              const map: Record<string, string | number> = {
                SMTP_HOST: 'smtp.example.com',
                SMTP_PORT: 587,
                SMTP_USER: 'user@example.com',
                SMTP_PASS: 'pass',
                SMTP_FROM: 'no-reply@example.com',
                JWT_ACCESS_SECRET: 'access-secret',
                JWT_REFRESH_SECRET: 'refresh-secret',
                JWT_ACCESS_EXPIRY: '15m',
                JWT_REFRESH_EXPIRY: '7d',
                APP_URL: 'http://localhost:3000',
              };
              return map[key];
            }),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prisma = module.get(PrismaService) as unknown as jest.Mocked<PrismaService>;
    jwtService = module.get(JwtService) as unknown as jest.Mocked<JwtService>;
    configService = module.get(ConfigService) as unknown as jest.Mocked<ConfigService>;
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({ ...mockUser, id: 'new-id' } as any);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password' as never);
      mockPrisma.$transaction.mockImplementation(async (cb: any) => cb(mockPrisma));

      const result = await service.register({
        name: 'Test',
        email: 'test@example.com',
        password: 'password123',
      });

      expect(result.message).toBe('Cadastro criado. Verifique seu email para confirmar.');
    });

    it('should throw if email already exists', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser as any);

      await expect(
        service.register({
          name: 'Test',
          email: 'test@example.com',
          password: 'password123',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('login', () => {
    it('should login successfully', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ ...mockUser, emailVerified: true } as any);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true as never);
      (jwtService.sign as jest.Mock).mockReturnValueOnce('access-token').mockReturnValueOnce('refresh-token');
      mockPrisma.refreshToken.create.mockResolvedValue({} as any);

      const res: any = { cookie: jest.fn() };
      const result = await service.login({ email: 'test@example.com', password: 'password123' }, res);

      expect(result.accessToken).toBe('access-token');
    });

    it('should throw on invalid credentials', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false as never);

      await expect(
        service.login({ email: 'test@example.com', password: 'wrong' }, {} as any),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('verifyEmail', () => {
    it('should verify email successfully', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(mockUser as any);
      mockPrisma.user.update.mockResolvedValue({ ...mockUser, emailVerified: true } as any);

      const result = await service.verifyEmail('token-123');

      expect(result.message).toBe('Email verificado com sucesso');
    });

    it('should throw on invalid token', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);

      await expect(service.verifyEmail('invalid')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('should logout successfully', async () => {
      mockPrisma.refreshToken.updateMany.mockResolvedValue({ count: 1 } as any);

      const result = await service.logout('refresh-token');

      expect(result.message).toBe('Logout realizado');
    });
  });

  describe('findById', () => {
    it('should return user data', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser as any);

      const result = await service.findById('user-id');

      expect(result).toEqual(expect.objectContaining({ id: 'user-id', email: 'test@example.com' }));
    });

    it('should return null if not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const result = await service.findById('missing-id');

      expect(result).toBeNull();
    });
  });
});
