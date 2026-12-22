
import { Transform, Type } from "class-transformer";
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
  IsEnum,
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

export const PLACE_STATUSES = ["ACTIVE", "INACTIVE"] as const;

export type PlaceStatus = (typeof PLACE_STATUSES)[number];

const uppercase = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim().toUpperCase() : value;

export class CreatePlaceDto {
  @IsUUID()
  countryId: string;

  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsEnum(PLACE_TYPES)
  type?: PlaceType;
}

export class BulkPlaceItemDto {
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsEnum(PLACE_TYPES)
  type?: PlaceType;

  @IsOptional()
  @Transform(uppercase)
  @IsIn(PLACE_STATUSES)
  status?: PlaceStatus;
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
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsEnum(PLACE_TYPES)
  type?: PlaceType;
}

export class UpdatePlaceStatusDto {
  @Transform(uppercase)
  @IsIn(PLACE_STATUSES)
  status: PlaceStatus;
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
  @Transform(uppercase)
  @IsIn(PLACE_STATUSES)
  status?: PlaceStatus;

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
