import { IsIn } from 'class-validator';

export class SetRoleDto {
  @IsIn(['CLIENT', 'ADMIN'], { message: 'role deve ser CLIENT ou ADMIN' })
  role: 'CLIENT' | 'ADMIN';
}
