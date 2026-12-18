
import { Transform, Type } from "class-transformer";

import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";

export enum PackagePriceLabel {
  PER_PERSON = "PER_PERSON",
  PER_COUPLE = "PER_COUPLE",
  PER_FAMILY = "PER_FAMILY",
  PER_GROUP = "PER_GROUP",
}

export enum PackageServiceType {
  COMPLETE_PACKAGE = "COMPLETE_PACKAGE",
  LAND_ONLY = "LAND_ONLY",
}

export enum PackageStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
}

export class PackageDestinationDto {
  @IsUUID()
  placeId: string;

  @IsDateString()
  checkInDate: string;

  @IsDateString()
  checkOutDate: string;

  // A hotel is optional for each destination.
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  displayOrder?: number;
}

export class PackagePassengerRoomDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  roomNumber: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  adults: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  children: number;
}

export class CreatePackageDto {
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsUUID()
  countryId: string;

  @IsDateString()
  travelDate: string;

  @IsEnum(PackagePriceLabel)
  priceLabel: PackagePriceLabel;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  price: number;

  @IsOptional()
  @IsEnum(PackageServiceType)
  serviceType?: PackageServiceType;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PackageDestinationDto)
  destinations: PackageDestinationDto[];

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PackagePassengerRoomDto)
  passengerRooms: PackagePassengerRoomDto[];

  @IsOptional()
  @IsEnum(PackageStatus)
  status?: PackageStatus;
}

export class UpdatePackageDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsUUID()
  countryId?: string;

  @IsOptional()
  @IsDateString()
  travelDate?: string;

  @IsOptional()
  @IsEnum(PackagePriceLabel)
  priceLabel?: PackagePriceLabel;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  price?: number;

  @IsOptional()
  @IsEnum(PackageServiceType)
  serviceType?: PackageServiceType;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PackageDestinationDto)
  destinations?: PackageDestinationDto[];

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PackagePassengerRoomDto)
  passengerRooms?: PackagePassengerRoomDto[];

  @IsOptional()
  @IsEnum(PackageStatus)
  status?: PackageStatus;
}

export class UpdatePackageStatusDto {
  @IsEnum(PackageStatus)
  status: PackageStatus;
}

export class GetPackagesDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(PackageStatus)
  status?: PackageStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;
}

export class ApplyItineraryTemplateDto {
  @IsUUID()
  templateId: string;
}

export class PackageDayAssignmentDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  dayNumber: number;

  @IsUUID()
  itineraryId: string;
}

export class AssignPackageItineraryDaysDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PackageDayAssignmentDto)
  days: PackageDayAssignmentDto[];
}

export class PackageTransferDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  dayNumber: number;

  @IsUUID()
  vehicleTypeId: string;

  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  pickupLocation: string;

  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  dropLocation: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  displayOrder?: number;
}

export class ReplacePackageTransfersDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PackageTransferDto)
  transfers: PackageTransferDto[];
}

export class CopyPackageDto {
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  title: string;
}
