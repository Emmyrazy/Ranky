import { IsString, IsNotEmpty, IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateDrugDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  composition: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  clinicalScore: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  sideEffectScore: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  effectivenessScore: number;
}
