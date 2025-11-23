import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Comment } from './comment.entity';

/**
 * Comment Attachment Entity
 * Represents file attachments on comments
 */
@Entity('comment_attachments')
export class CommentAttachment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'comment_id', type: 'uuid' })
  commentId: string;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'text' })
  url: string;

  @Column({ type: 'bigint' })
  size: number;

  @Column({ length: 100 })
  type: string; // MIME type

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relationships
  @ManyToOne(() => Comment, (comment) => comment.attachments)
  @JoinColumn({ name: 'comment_id' })
  comment: Comment;
}
