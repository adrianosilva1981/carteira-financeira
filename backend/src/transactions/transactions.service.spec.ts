import { Test, TestingModule } from '@nestjs/testing';
import { TransactionsService } from './transactions.service';
import { PrismaService } from '../prisma.service';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';

describe('TransactionsService', () => {
  let service: TransactionsService;
  let prisma: jest.Mocked<PrismaService>;

  const mockPrisma = {
    $transaction: jest.fn(),
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    transaction: {
      findUnique: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
    prisma = module.get(PrismaService) as unknown as jest.Mocked<PrismaService>;
  });

  describe('deposit', () => {
    it('should deposit successfully', async () => {
      const updatedUser = { id: 'user-id', balance: 200 };
      const transaction = { id: 'tx-id', type: 'DEPOSIT' };

      mockPrisma.$transaction.mockImplementation(async (cb: any) =>
        cb({
          user: { update: jest.fn().mockResolvedValue(updatedUser) },
          transaction: { create: jest.fn().mockResolvedValue(transaction) },
        }),
      );

      const result = await service.deposit('user-id', { amount: 100 } as any);

      expect(result.balance).toBe(200);
    });
  });

  describe('transfer', () => {
    it('should transfer successfully', async () => {
      const fromUser = { id: 'from-id', balance: 300, email: 'from@example.com' };
      const toUser = { id: 'to-id', balance: 100, email: 'to@example.com' };
      const updatedFrom = { id: 'from-id', balance: 100 };
      const updatedTo = { id: 'to-id', balance: 300 };
      const transaction = { id: 'tx-id', type: 'TRANSFER' };

      mockPrisma.$transaction.mockImplementation(async (cb: any) =>
        cb({
          user: {
            findUnique: jest.fn().mockImplementation((args: any) => {
              if ((args.where as any).id === 'from-id') return Promise.resolve(fromUser);
              return Promise.resolve(toUser);
            }),
            update: jest.fn().mockImplementation((args: any) => {
              if (args.where.id === 'from-id') return Promise.resolve(updatedFrom);
              return Promise.resolve(updatedTo);
            }),
          },
          transaction: { create: jest.fn().mockResolvedValue(transaction) },
        }),
      );

      const result = await service.transfer('from-id', { toEmail: 'to@example.com', amount: 200 } as any);

      expect(result.balance).toBe(100);
    });

    it('should throw on self-transfer', async () => {
      await expect(service.transfer('user-id', { toEmail: 'user-id', amount: 100 } as any)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw on insufficient balance', async () => {
      mockPrisma.$transaction.mockImplementation(async (cb: any) =>
        cb({
          user: {
            findUnique: jest
              .fn()
              .mockResolvedValueOnce({ id: 'from-id', balance: 50 })
              .mockResolvedValueOnce({ id: 'to-id', email: 'to@example.com' }),
          },
        }),
      );

      await expect(service.transfer('from-id', { toEmail: 'to@example.com', amount: 200 } as any)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw if recipient not found', async () => {
      mockPrisma.$transaction.mockImplementation(async (cb: any) =>
        cb({
          user: {
            findUnique: jest
              .fn()
              .mockResolvedValueOnce({ id: 'from-id', balance: 300 })
              .mockResolvedValueOnce(null),
          },
        }),
      );

      await expect(service.transfer('from-id', { toEmail: 'missing@example.com', amount: 100 } as any)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw if origin user not found', async () => {
      mockPrisma.$transaction.mockImplementation(async (cb: any) =>
        cb({
          user: {
            findUnique: jest
              .fn()
              .mockResolvedValueOnce(null)
              .mockResolvedValueOnce({ id: 'to-id', email: 'to@example.com' }),
          },
        }),
      );

      await expect(service.transfer('from-id', { toEmail: 'to@example.com', amount: 100 } as any)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('reverse', () => {
    it('should reverse a deposit successfully', async () => {
      const original = { id: 'tx-id', type: 'DEPOSIT', status: 'COMPLETED', amount: 100, toUserId: 'user-id' };
      const target = { id: 'user-id', balance: 200 };
      const updatedUser = { id: 'user-id', balance: 100 };
      const reversal = { id: 'rev-id', type: 'REVERSAL' };

      mockPrisma.$transaction.mockImplementation(async (cb: any) =>
        cb({
          transaction: {
            findUnique: jest.fn().mockResolvedValue(original),
            update: jest.fn().mockResolvedValue({ ...original, status: 'REVERSED' }),
            create: jest.fn().mockResolvedValue(reversal),
          },
          user: {
            findUnique: jest.fn().mockResolvedValue(target),
            update: jest.fn().mockResolvedValue(updatedUser),
          },
        }),
      );

      const result = await service.reverse('user-id', 'ADMIN', 'tx-id');

      expect(result.balance).toBe(100);
    });
  });

  describe('history', () => {
    it('should return user history', async () => {
      const history = [{ id: 'tx-id', type: 'DEPOSIT', amount: 100 }];
      mockPrisma.transaction.findMany.mockResolvedValue(history as any);

      const result = await service.history('user-id');

      expect(result).toEqual(history);
      expect(mockPrisma.transaction.findMany).toHaveBeenCalledWith({
        where: { OR: [{ fromUserId: 'user-id' }, { toUserId: 'user-id' }] },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: expect.any(Object),
      });
    });

    it('should return all transactions for admin', async () => {
      const transactions = [{ id: 'tx-id' }];
      mockPrisma.transaction.findMany.mockResolvedValue(transactions as any);

      const result = await service.history('admin-id', 'ADMIN');

      expect(result).toEqual(transactions);
      expect(mockPrisma.transaction.findMany).toHaveBeenCalledWith({
        where: {},
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: expect.any(Object),
      });
    });
  });

  describe('findAll', () => {
    it('should return all transactions', async () => {
      const transactions = [{ id: 'tx-id' }];
      mockPrisma.transaction.findMany.mockResolvedValue(transactions as any);

      const result = await service.findAll();

      expect(result).toEqual(transactions);
      expect(mockPrisma.transaction.findMany).toHaveBeenCalledWith({
        orderBy: { createdAt: 'desc' },
        take: 200,
        include: expect.any(Object),
      });
    });
  });
});
