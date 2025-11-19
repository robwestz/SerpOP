import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum LogoType {
  PRIMARY = 'PRIMARY',
  SECONDARY = 'SECONDARY',
  FAVICON = 'FAVICON',
  WATERMARK = 'WATERMARK',
}

export enum LogoPosition {
  LEFT = 'LEFT',
  CENTER = 'CENTER',
  RIGHT = 'RIGHT',
}

@Entity('logos')
@Index(['tenantId'])
@Index(['tenantId', 'type'], { unique: true })
export class Logo {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  tenantId: string;

  @Column({ type: 'enum', enum: LogoType })
  type: LogoType;

  @Column({ type: 'text' })
  url: string;

  @Column({ type: 'text', nullable: true })
  urlDark?: string;

  @Column({ type: 'int' })
  width: number;

  @Column({ type: 'int' })
  height: number;

  @Column({ type: 'enum', enum: LogoPosition })
  position: LogoPosition;

  @Column({ type: 'varchar', length: 255 })
  altText: string;

  @Column({ type: 'int' })
  fileSize: number;

  @Column({ type: 'varchar', length: 50 })
  format: string;

  @CreateDateColumn()
  uploadedAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
