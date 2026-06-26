import { IsEmail, IsNotEmpty, IsNumber, Min } from 'class-validator';

export class TransferDto {
  @IsEmail() @IsNotEmpty() toEmail: string;
  @IsNumber() @Min(0.01, { message: 'Valor mínimo é R$ 0,01' }) amount: number;
}
