
import { Transform, Type } from "class-transformer";
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from "class-validator";

export const PLACE_TYPES = [
  "CITY",
  "REGION",
  "ISLAND",
  "AREA",
  "TOWN",
  "OTHER",
] as const;

export type PlaceType = (typeof PLACE_TYPES)[number];

const transformBoolean = ({ value }: { value: unknown }) => {
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
};

export class CreatePlaceDto {
  @IsUUID()
  countryId: string;

  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsEnum(PLACE_TYPES)
  type?: PlaceType;

  @IsOptional()
  @Transform(transformBoolean)
  @IsBoolean()
  isActive?: boolean;
}

export class BulkPlaceItemDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsEnum(PLACE_TYPES)
  type?: PlaceType;

  @IsOptional()
  @Transform(transformBoolean)
  @IsBoolean()
  isActive?: boolean;
}

export class CreatePlacesBulkDto {
  @IsUUID()
  countryId: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => BulkPlaceItemDto)
  places: BulkPlaceItemDto[];
}

export class UpdatePlaceDto {
  @IsOptional()
  @IsUUID()
  countryId?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsEnum(PLACE_TYPES)
  type?: PlaceType;

  @IsOptional()
  @Transform(transformBoolean)
  @IsBoolean()
  isActive?: boolean;
}

export class UpdatePlaceStatusDto {
  @Transform(transformBoolean)
  @IsBoolean()
  isActive: boolean;
}

export class ListPlacesDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  search?: string;

  @IsOptional()
  @IsUUID()
  countryId?: string;

  @IsOptional()
  @IsEnum(PLACE_TYPES)
  type?: PlaceType;

  @IsOptional()
  @Transform(transformBoolean)
  @IsBoolean()
  isActive?: boolean;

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
