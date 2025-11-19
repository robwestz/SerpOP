import { IsString, IsOptional, IsArray, IsUUID, IsEnum } from 'class-validator';
import { ReactionType } from '../entities/comment-reaction.entity';

export class CreateCommentDto {
  @IsOptional()
  @IsUUID()
  threadId?: string;

  @IsOptional()
  @IsUUID()
  parentId?: string;

  @IsString()
  resourceType: string;

  @IsUUID()
  resourceId: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsArray()
  mentions?: string[];
}

export class UpdateCommentDto {
  @IsString()
  content: string;

  @IsOptional()
  @IsArray()
  mentions?: string[];
}

export class DeleteCommentDto {
  @IsOptional()
  @IsString()
  reason?: string;
}

export class AddReactionDto {
  @IsEnum(ReactionType)
  type: ReactionType;
}

export class CreateThreadDto {
  @IsString()
  resourceType: string;

  @IsUUID()
  resourceId: string;

  @IsOptional()
  @IsString()
  title?: string;
}
