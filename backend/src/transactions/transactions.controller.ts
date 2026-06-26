import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { DepositDto } from './dto/deposit.dto';
import { TransferDto } from './dto/transfer.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { VerifiedGuard } from '../auth/guards/verified.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('transactions')
@UseGuards(JwtAuthGuard, VerifiedGuard, RolesGuard)
export class TransactionsController {
  constructor(private readonly service: TransactionsService) {}

  @Post('deposit')
  deposit(@CurrentUser() userId: string, @Body() dto: DepositDto) {
    return this.service.deposit(userId, dto);
  }

  @Post('transfer')
  transfer(@CurrentUser() userId: string, @Body() dto: TransferDto) {
    return this.service.transfer(userId, dto);
  }

  @Post(':id/reverse')
  reverse(
    @CurrentUser() userId: string,
    @CurrentUser('role') role: string,
    @Param('id') id: string,
  ) {
    return this.service.reverse(userId, role, id);
  }

  @Get('history')
  history(@CurrentUser() userId: string, @CurrentUser('role') role?: string) {
    return this.service.history(userId, role);
  }

  // Apenas administradores: lista todas as transações dos clientes.
  @Get('all')
  @Roles('ADMIN')
  findAll() {
    return this.service.findAll();
  }
}
