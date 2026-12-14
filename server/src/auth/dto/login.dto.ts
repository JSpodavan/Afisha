import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'user@example.com' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsEmail({}, { message: 'Укажите корректный адрес электронной почты' })
  @MaxLength(254, { message: 'Email не должен превышать 254 символа' })
  email!: string;

  @ApiProperty({ example: 'strong-password', minLength: 8, maxLength: 72 })
  @IsString({ message: 'Пароль должен быть строкой' })
  @MinLength(8, { message: 'Пароль должен содержать не менее 8 символов' })
  @MaxLength(72, { message: 'Пароль не должен превышать 72 символа' })
  password!: string;
}
