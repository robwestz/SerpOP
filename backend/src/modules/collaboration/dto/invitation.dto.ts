import { IsString, IsOptional, IsEmail, IsEnum, IsArray, IsNumber, Min, Max } from 'class-validator';
import { TeamRole } from '../entities/team-member.entity';

export class CreateInvitationDto {
  @IsEmail()
  email: string;

  @IsEnum(TeamRole)
  role: TeamRole;

  @IsOptional()
  @IsArray()
  permissions?: Array<{
    category: string;
    action: string;
    enabled: boolean;
  }>;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(720) // Max 30 days
  expiresIn?: number; // Hours
}

export class BulkCreateInvitationsDto {
  @IsArray()
  invitations: CreateInvitationDto[];
}

export class AcceptInvitationDto {
  @IsString()
  token: string;

  @IsOptional()
  @IsString()
  name?: string;
}

export class DeclineInvitationDto {
  @IsString()
  token: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class ResendInvitationDto {
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(720)
  expiresIn?: number;
}

export class RevokeInvitationDto {
  @IsOptional()
  @IsString()
  reason?: string;
}
