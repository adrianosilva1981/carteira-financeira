import { IsNumber, IsPositive, Min } from 'class-validator';

export class DepositDto {
  @IsNumber() @Min(0.01, { message: 'Valor mínimo é R$ 0,01' }) amount: number;
}
