import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateEventDto {
  @ApiProperty({ example: 'Лекция о городском озеленении', maxLength: 200 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Название события должно быть строкой' })
  @IsNotEmpty({ message: 'Название события обязательно' })
  @MaxLength(200, { message: 'Название не должно превышать 200 символов' })
  title!: string;

  @ApiProperty({ example: 'Открытая лекция и обсуждение проектов озеленения.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Описание должно быть строкой' })
  @IsNotEmpty({ message: 'Описание события обязательно' })
  @MaxLength(10000, { message: 'Описание не должно превышать 10000 символов' })
  description!: string;

  @ApiProperty({ example: '2027-01-20T10:00:00+08:00' })
  @IsDateString({}, { message: 'Укажите корректное время начала в формате ISO 8601' })
  startsAt!: string;

  @ApiProperty({ example: '2027-01-20T12:00:00+08:00' })
  @IsDateString({}, { message: 'Укажите корректное время окончания в формате ISO 8601' })
  endsAt!: string;

  @ApiProperty({ example: 40, minimum: 1, maximum: 100000 })
  @IsInt({ message: 'Лимит участников должен быть целым числом' })
  @Min(1, { message: 'Лимит участников должен быть не меньше 1' })
  @Max(100000, { message: 'Лимит участников не должен превышать 100000' })
  participantLimit!: number;

  @ApiProperty({ example: '1', description: 'ID площадки' })
  @IsString({ message: 'ID площадки должен быть строкой' })
  @Matches(/^\d+$/, { message: 'ID площадки должен содержать только цифры' })
  @MaxLength(19)
  venueId!: string;
}
