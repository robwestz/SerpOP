import { IsString, IsOptional, IsBoolean, IsObject, IsEmail, IsEnum, IsArray, IsUUID } from 'class-validator';
import { TeamRole } from '../entities/team-member.entity';

export class CreateTeamDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  avatar?: string;

  @IsOptional()
  @IsObject()
  settings?: {
    allowInvitations?: boolean;
    requireApproval?: boolean;
    maxMembers?: number;
    defaultRole?: string;
  };
}

export class UpdateTeamDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  avatar?: string;

  @IsOptional()
  @IsObject()
  settings?: {
    allowInvitations?: boolean;
    requireApproval?: boolean;
    maxMembers?: number;
    defaultRole?: string;
  };
}

export class UpdateMemberRoleDto {
  @IsEnum(TeamRole)
  role: TeamRole;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class UpdateMemberPermissionsDto {
  @IsArray()
  permissions: Array<{
    category: string;
    action: string;
    enabled: boolean;
  }>;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class RemoveMemberDto {
  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsUUID()
  transferOwnership?: string;
}

export class BulkMemberOperationDto {
  @IsArray()
  operations: Array<{
    type: 'role_change' | 'permission_update' | 'remove';
    memberIds: string[];
    data: {
      newRole?: TeamRole;
      permissions?: Array<{
        category: string;
        action: string;
        enabled: boolean;
      }>;
    };
  }>;

  @IsOptional()
  @IsString()
  reason?: string;
}
