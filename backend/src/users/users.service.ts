import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, balance: true, emailVerified: true, role: true },
    });
    if (!user) return null;
    return user;
  }

  // Apenas administradores: lista todos os usuários.
  async findAll() {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, email: true, balance: true, emailVerified: true, role: true, createdAt: true },
    });
  }

  // Apenas administradores: altera o papel de um usuário (CLIENT/ADMIN).
  async setRole(userId: string, role: 'CLIENT' | 'ADMIN') {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuário não encontrado');
    return this.prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, name: true, email: true, role: true },
    });
  }
}
