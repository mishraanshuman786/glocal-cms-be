import { Transform, Type } from "class-transformer";

import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from "class-validator";

export const QUOTATION_TERMS_STATUSES = [
  "ACTIVE",
  "INACTIVE",
] as const;

export type QuotationTermsStatus =
  (typeof QUOTATION_TERMS_STATUSES)[number];

const trimString = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

const uppercase = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim().toUpperCase() : value;

export class CreateQuotationTermsTemplateDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(2000)
  description?: string;
}

export class UpdateQuotationTermsTemplateDto {
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(2000)
  description?: string;
}

export class QuotationTermsSectionDto {
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(200)
  title: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  content: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10000)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}

export class ReplaceQuotationTermsSectionsDto {
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => QuotationTermsSectionDto)
  sections: QuotationTermsSectionDto[];
}

export class UpdateQuotationTermsStatusDto {
  @Transform(uppercase)
  @IsIn(QUOTATION_TERMS_STATUSES)
  status: QuotationTermsStatus;
}

export class ListQuotationTermsDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  search?: string;

  @IsOptional()
  @Transform(uppercase)
  @IsIn(QUOTATION_TERMS_STATUSES)
  status?: QuotationTermsStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit = 10;
}