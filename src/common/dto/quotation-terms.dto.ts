
import { Transform } from "class-transformer";

import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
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
  typeof value === "string"
    ? value.trim().toUpperCase()
    : value;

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

  @IsString()
  @IsNotEmpty()
  content: string;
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

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  content?: string;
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
  page = 1;

  @IsOptional()
  limit = 10;
}
