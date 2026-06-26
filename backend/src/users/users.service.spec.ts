import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: jest.Mocked<PrismaService>;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    prisma = module.get(PrismaService) as unknown as jest.Mocked<PrismaService>;
  });

  describe('findById', () => {
    it('should return user by id', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-id',
        name: 'Test',
        email: 'test@example.com',
        balance: 100,
        emailVerified: true,
        role: 'CLIENT',
      } as any);

      const result = await service.findById('user-id');

      expect(result).toEqual(expect.objectContaining({ id: 'user-id', email: 'test@example.com' }));
    });

    it('should return null if user not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const result = await service.findById('missing-id');

      expect(result).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return all users', async () => {
      const users = [{ id: 'user-id', name: 'Test', email: 'test@example.com' }];
      mockPrisma.user.findMany.mockResolvedValue(users as any);

      const result = await service.findAll();

      expect(result).toEqual(users);
    });
  });

  describe('setRole', () => {
    it('should update user role', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-id', name: 'Test' } as any);
      mockPrisma.user.update.mockResolvedValue({ id: 'user-id', name: 'Test', role: 'ADMIN' } as any);

      const result = await service.setRole('user-id', 'ADMIN');

      expect(result.role).toBe('ADMIN');
    });

    it('should throw if user not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(service.setRole('missing-id', 'ADMIN')).rejects.toThrow(NotFoundException);
    });
  });
});
