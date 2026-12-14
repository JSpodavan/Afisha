import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com', maxLength: 254 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsEmail({}, { message: 'Укажите корректный адрес электронной почты' })
  @MaxLength(254, { message: 'Email не должен превышать 254 символа' })
  email!: string;

  @ApiProperty({ example: 'Анна Иванова', maxLength: 150 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Имя должно быть строкой' })
  @IsNotEmpty({ message: 'Имя не должно быть пустым' })
  @MinLength(2, { message: 'Имя должно содержать не менее 2 символов' })
  @MaxLength(150, { message: 'Имя не должно превышать 150 символов' })
  fullName!: string;

  @ApiProperty({ example: 'strong-password', minLength: 8, maxLength: 72 })
  @IsString({ message: 'Пароль должен быть строкой' })
  @MinLength(8, { message: 'Пароль должен содержать не менее 8 символов' })
  @MaxLength(72, { message: 'Пароль не должен превышать 72 символа' })
  password!: string;
}
