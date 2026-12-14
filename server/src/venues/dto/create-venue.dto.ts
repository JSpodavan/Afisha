import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, Min, MaxLength } from 'class-validator';

export class CreateVenueDto {
  @ApiProperty({ example: 'Дом культуры «Сибирь»', maxLength: 160 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Название площадки должно быть строкой' })
  @IsNotEmpty({ message: 'Название площадки обязательно' })
  @MaxLength(160, { message: 'Название не должно превышать 160 символов' })
  name!: string;

  @ApiProperty({ example: 'Иркутск, ул. Ленина, 10', maxLength: 300 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Адрес должен быть строкой' })
  @IsNotEmpty({ message: 'Адрес площадки обязателен' })
  @MaxLength(300, { message: 'Адрес не должен превышать 300 символов' })
  address!: string;

  @ApiProperty({ example: 120, minimum: 1, maximum: 100000 })
  @IsInt({ message: 'Вместимость должна быть целым числом' })
  @Min(1, { message: 'Вместимость должна быть не меньше 1' })
  @Max(100000, { message: 'Вместимость не должна превышать 100000' })
  capacity!: number;

  @ApiPropertyOptional({ example: 'Зал на 120 мест с доступом для посетителей на колясках' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Описание должно быть строкой' })
  @MaxLength(2000, { message: 'Описание не должно превышать 2000 символов' })
  description?: string;
}
