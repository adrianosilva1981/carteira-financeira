import { ForbiddenException, Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { DepositDto } from './dto/deposit.dto';
import { TransferDto } from './dto/transfer.dto';

const transactionUserSelect = { id: true, name: true, email: true } as const;

@Injectable()
export class TransactionsService {
  constructor(private prisma: PrismaService) {}

  async deposit(userId: string, dto: DepositDto) {
    const result = await this.prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: { balance: { increment: dto.amount } },
      });
      if (!updatedUser) throw new NotFoundException('Usuário não encontrado');

      const transaction = await tx.transaction.create({
        data: {
          toUserId: userId,
          amount: dto.amount,
          type: 'DEPOSIT',
          status: 'COMPLETED',
        },
      });

      return { transaction, balance: updatedUser.balance };
    });

    return result;
  }

  async transfer(fromUserId: string, dto: TransferDto) {
    if (fromUserId === dto.toEmail) throw new BadRequestException('Não é possível transferir para si mesmo');

    const result = await this.prisma.$transaction(async (tx) => {
      const fromUser = await tx.user.findUnique({ where: { id: fromUserId } });
      const toUser = await tx.user.findUnique({ where: { email: dto.toEmail } });
      if (!fromUser) throw new NotFoundException('Usuário origem não encontrado');
      if (!toUser) throw new NotFoundException('Destinatário não encontrado');

      if (fromUser.balance < dto.amount) throw new BadRequestException('Saldo insuficiente');

      const updatedFrom = await tx.user.update({
        where: { id: fromUserId },
        data: { balance: { decrement: dto.amount } },
      });

      const updatedTo = await tx.user.update({
        where: { id: toUser.id },
        data: { balance: { increment: dto.amount } },
      });

      if (!updatedFrom || !updatedTo) throw new BadRequestException('Erro ao atualizar saldos');

      const transaction = await tx.transaction.create({
        data: {
          fromUserId,
          toUserId: toUser.id,
          amount: dto.amount,
          type: 'TRANSFER',
          status: 'COMPLETED',
        },
      });

      return { transaction, balance: updatedFrom.balance };
    });

    return result;
  }

  async reverse(userId: string, role: string, transactionId: string) {
    const result = await this.prisma.$transaction(async (tx) => {
      const original = await tx.transaction.findUnique({ where: { id: transactionId } });
      if (!original) throw new NotFoundException('Transação não encontrada');

      const isAdmin = role === 'ADMIN';
      const isOwner = original.fromUserId === userId || original.toUserId === userId;
      if (!isAdmin && !isOwner) {
        throw new ForbiddenException('Você não tem permissão para reverter esta transação');
      }

      if (original.type === 'REVERSAL') throw new BadRequestException('Não é possível reverter uma reversão');
      if (original.status === 'REVERSED') throw new BadRequestException('Transação já revertida');

      let updatedUser;

      if (original.type === 'DEPOSIT') {
        if (!original.toUserId) throw new BadRequestException('Transação inválida para reversão');
        const target = await tx.user.findUnique({ where: { id: original.toUserId } });
        if (!target) throw new NotFoundException('Usuário do depósito não encontrado');
        if (target.balance < original.amount) {
          throw new BadRequestException('Saldo insuficiente para reverter o depósito');
        }
        const user = await tx.user.update({
          where: { id: original.toUserId },
          data: { balance: { decrement: original.amount } },
        });
        updatedUser = user;
      } else if (original.type === 'TRANSFER') {
        if (!original.fromUserId || !original.toUserId) throw new BadRequestException('Transação inválida para reversão');
        const recipient = await tx.user.findUnique({ where: { id: original.toUserId } });
        if (!recipient) throw new NotFoundException('Destinatário não encontrado');
        if (recipient.balance < original.amount) {
          throw new BadRequestException('Saldo insuficiente do destinatário para reverter a transferência');
        }
        const from = await tx.user.update({
          where: { id: original.fromUserId },
          data: { balance: { increment: original.amount } },
        });
        const to = await tx.user.update({
          where: { id: original.toUserId },
          data: { balance: { decrement: original.amount } },
        });
        updatedUser = from;
      }

      const reversal = await tx.transaction.create({
        data: {
          fromUserId: original.type === 'TRANSFER' ? original.toUserId : null,
          toUserId: original.type === 'TRANSFER' ? original.fromUserId : original.toUserId,
          amount: original.amount,
          type: 'REVERSAL',
          status: 'COMPLETED',
          referenceId: original.id,
        },
      });

      await tx.transaction.update({
        where: { id: original.id },
        data: { status: 'REVERSED' },
      });

      return { reversal, balance: updatedUser?.balance };
    });

    return result;
  }

  async history(userId: string, role?: string) {
    const isAdmin = role === 'ADMIN';
    const where = isAdmin ? {} : { OR: [{ fromUserId: userId }, { toUserId: userId }] };
    const history = await this.prisma.transaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        fromUser: { select: transactionUserSelect },
        toUser: { select: transactionUserSelect },
      },
    });
    return history;
  }

  // Lista todas as transações de todos os clientes. Apenas administradores.
  async findAll(limit = 200) {
    const transactions = await this.prisma.transaction.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        fromUser: { select: transactionUserSelect },
        toUser: { select: transactionUserSelect },
      },
    });
    return transactions;
  }
}
