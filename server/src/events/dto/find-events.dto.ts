import { Transform, Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

export class FindEventsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Номер страницы должен быть целым числом' })
  @Min(1, { message: 'Номер страницы должен быть не меньше 1' })
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Размер страницы должен быть целым числом' })
  @Min(1, { message: 'Размер страницы должен быть не меньше 1' })
  @Max(50, { message: 'Размер страницы не должен превышать 50' })
  limit = 10;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Поисковый запрос должен быть строкой' })
  @MaxLength(100, { message: 'Поисковый запрос не должен превышать 100 символов' })
  search?: string;

  @IsOptional()
  @IsString({ message: 'ID площадки должен быть строкой' })
  @Matches(/^\d+$/, { message: 'ID площадки должен содержать только цифры' })
  @MaxLength(19)
  venueId?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Укажите корректную дату начала в формате ISO 8601' })
  from?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Укажите корректную дату окончания в формате ISO 8601' })
  to?: string;
}
