import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface AuthUser {
  userId: string;
  email: string;
  emailVerified: boolean;
  role: string;
}

// Sem argumento retorna o userId (compatível com o uso atual).
// Passando uma chave (ex.: @CurrentUser('role')) retorna o campo correspondente.
// Passando 'full' retorna o objeto completo do usuário autenticado.
export const CurrentUser = createParamDecorator(
  (data: keyof AuthUser | 'full' | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user: AuthUser | undefined = request.user;
    if (!data) return user?.userId;
    if (data === 'full') return user;
    return user?.[data];
  },
);
