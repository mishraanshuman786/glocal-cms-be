
import { Transform, Type } from "class-transformer";
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from "class-validator";

export const COUNTRY_STATUSES = ["ACTIVE", "INACTIVE"] as const;

export type CountryStatus = (typeof COUNTRY_STATUSES)[number];

const uppercase = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim().toUpperCase() : value;

export class CreateCountryDto {
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @Transform(uppercase)
  @IsString()
  @Matches(/^[A-Z]{2}$/)
  countryCode: string;

  @IsOptional()
  @Transform(uppercase)
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  iso3Code?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @MaxLength(10)
  phoneCode?: string;
}

export class UpdateCountryDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @Transform(uppercase)
  @IsString()
  @Matches(/^[A-Z]{2}$/)
  countryCode?: string;

  @IsOptional()
  @Transform(uppercase)
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  iso3Code?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @MaxLength(10)
  phoneCode?: string;
}

export class UpdateCountryStatusDto {
  @Transform(uppercase)
  @IsIn(COUNTRY_STATUSES)
  status: CountryStatus;
}

export class ListCountriesDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  search?: string;

  @IsOptional()
  @Transform(uppercase)
  @IsIn(COUNTRY_STATUSES)
  status?: CountryStatus;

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
