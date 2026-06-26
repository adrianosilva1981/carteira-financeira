import { JwtService } from '@nestjs/jwt';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import * as bcrypt from 'bcryptjs';
import * as nodemailer from 'nodemailer';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  private transporter: nodemailer.Transporter;

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('SMTP_HOST'),
      port: this.configService.get<number>('SMTP_PORT'),
      secure: false,
      auth: {
        user: this.configService.get<string>('SMTP_USER'),
        pass: this.configService.get<string>('SMTP_PASS'),
      },
    });
  }

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new UnauthorizedException('Email já cadastrado');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const verificationToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        passwordHash,
        verificationToken,
        verificationTokenExpires,
      },
    });

    const appUrl = this.configService.get<string>('APP_URL') || 'http://localhost:3000';
    const verifyUrl = `${appUrl}/verify-email?token=${verificationToken}`;

    await this.sendEmail(user.email, 'Confirme seu cadastro', `
      <p>Olá ${user.name},</p>
      <p>Clique no link abaixo para confirmar seu cadastro:</p>
      <a href="${verifyUrl}">${verifyUrl}</a>
      <p>Link válido por 24 horas.</p>
    `);

    return { message: 'Cadastro criado. Verifique seu email para confirmar.' };
  }

  async verifyEmail(token: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        verificationToken: token,
        verificationTokenExpires: { gt: new Date() },
      },
    });
    if (!user) throw new UnauthorizedException('Token inválido ou expirado');

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        verificationToken: null,
        verificationTokenExpires: null,
      },
    });
    return { message: 'Email verificado com sucesso' };
  }

  async login(dto: LoginDto, res: any) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    if (!user.emailVerified) {
      throw new UnauthorizedException('Email não verificado. Verifique sua caixa de entrada.');
    }

    const accessToken = this.jwtService.sign(
      { sub: user.id, email: user.email, role: user.role },
      { secret: this.configService.get<string>('JWT_ACCESS_SECRET'), expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRY') || '15m' },
    );

    const refreshToken = this.jwtService.sign(
      { sub: user.id },
      { secret: this.configService.get<string>('JWT_REFRESH_SECRET'), expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRY') || '7d' },
    );

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.prisma.refreshToken.create({ data: { userId: user.id, tokenHash: refreshToken, expiresAt } });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return { accessToken, user: { id: user.id, name: user.name, email: user.email, balance: user.balance, emailVerified: user.emailVerified, role: user.role } };
  }

  async refresh(refreshToken: string) {
    const payload = this.jwtService.decode(refreshToken);
    if (!payload || typeof payload !== 'object' || !payload.sub) throw new UnauthorizedException('Refresh token inválido');

    const stored = await this.prisma.refreshToken.findFirst({
      where: { tokenHash: refreshToken, revoked: false, expiresAt: { gt: new Date() } },
    });
    if (!stored) throw new UnauthorizedException('Refresh token inválido ou expirado');

    const newAccessToken = this.jwtService.sign(
      { sub: stored.userId },
      { secret: this.configService.get<string>('JWT_ACCESS_SECRET'), expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRY') || '15m' },
    );

    const newRefreshToken = this.jwtService.sign(
      { sub: stored.userId },
      { secret: this.configService.get<string>('JWT_REFRESH_SECRET'), expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRY') || '7d' },
    );

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revoked: true },
    });

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.prisma.refreshToken.create({ data: { userId: stored.userId, tokenHash: newRefreshToken, expiresAt } });

    return { accessToken: newAccessToken };
  }

  async logout(refreshToken: string) {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: refreshToken },
      data: { revoked: true },
    });
    return { message: 'Logout realizado' };
  }

  private async sendEmail(to: string, subject: string, html: string) {
    const smtpUser = this.configService.get<string>('SMTP_USER');
    if (!smtpUser) {
      console.log(`[DEV EMAIL] To: ${to} | Subject: ${subject}\n${html}`);
      return;
    }
    try {
      await this.transporter.sendMail({ from: this.configService.get<string>('SMTP_FROM'), to, subject, html });
    } catch (err) {
      console.error('Erro ao enviar email:', err);
    }
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, balance: true, emailVerified: true, role: true },
    });
    if (!user) return null;
    return user;
  }
}
