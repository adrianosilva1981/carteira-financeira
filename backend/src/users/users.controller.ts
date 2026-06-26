import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SetRoleDto } from './dto/set-role.dto';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  async me(@CurrentUser() userId: string) {
    return this.usersService.findById(userId);
  }

  // Apenas administradores: lista todos os usuários.
  @Get()
  @Roles('ADMIN')
  async findAll() {
    return this.usersService.findAll();
  }

  // Apenas administradores: promove/rebaixa o papel de um usuário.
  @Patch(':id/role')
  @Roles('ADMIN')
  async setRole(@Param('id') id: string, @Body() dto: SetRoleDto) {
    return this.usersService.setRole(id, dto.role);
  }
}
