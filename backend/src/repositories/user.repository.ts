import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere } from 'typeorm';
import { User } from '../database/entities/user.entity';
import { UserRole } from '../types/enums';

@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
  ) {}

  async create(data: Partial<User>): Promise<User> {
    const user = this.repository.create(data);
    return await this.repository.save(user);
  }

  async findById(id: string): Promise<User | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['tenant'],
    });
  }

  async findByIdWithTenant(id: string): Promise<User | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['tenant'],
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return await this.repository.findOne({
      where: { email },
      relations: ['tenant'],
    });
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return await this.repository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .leftJoinAndSelect('user.tenant', 'tenant')
      .where('user.email = :email', { email })
      .getOne();
  }

  async findAll(
    tenantId?: string,
    role?: UserRole,
    status?: 'active' | 'inactive',
  ): Promise<User[]> {
    const where: FindOptionsWhere<User> = {};

    if (tenantId) {
      where.tenantId = tenantId;
    }

    if (role) {
      where.role = role;
    }

    if (status) {
      where.status = status;
    }

    return await this.repository.find({
      where,
      relations: ['tenant'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByTenant(tenantId: string): Promise<User[]> {
    return await this.repository.find({
      where: { tenantId },
      relations: ['tenant'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByRole(role: UserRole, tenantId?: string): Promise<User[]> {
    const where: FindOptionsWhere<User> = { role };

    if (tenantId) {
      where.tenantId = tenantId;
    }

    return await this.repository.find({
      where,
      relations: ['tenant'],
      order: { createdAt: 'DESC' },
    });
  }

  async update(id: string, data: Partial<User>): Promise<User> {
    await this.repository.update(id, data);
    return await this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await this.repository.update(id, { deletedAt: new Date() });
  }

  async hardDelete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async updatePassword(id: string, hashedPassword: string): Promise<void> {
    await this.repository.update(id, { password: hashedPassword });
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.repository.update(id, { lastLoginAt: new Date() });
  }

  async enable2FA(id: string, secret: string): Promise<void> {
    await this.repository.update(id, {
      twoFactorSecret: secret,
      twoFactorEnabled: true,
    });
  }

  async disable2FA(id: string): Promise<void> {
    await this.repository.update(id, {
      twoFactorSecret: null,
      twoFactorEnabled: false,
    });
  }

  async updateRefreshToken(id: string, refreshToken: string | null): Promise<void> {
    await this.repository.update(id, { refreshToken });
  }

  async findByRefreshToken(refreshToken: string): Promise<User | null> {
    return await this.repository.findOne({
      where: { refreshToken },
      relations: ['tenant'],
    });
  }

  async updateStatus(id: string, status: 'active' | 'inactive'): Promise<void> {
    await this.repository.update(id, { status });
  }

  async countByTenant(tenantId: string): Promise<number> {
    return await this.repository.count({
      where: { tenantId, deletedAt: null },
    });
  }

  async countByRole(role: UserRole, tenantId?: string): Promise<number> {
    const where: FindOptionsWhere<User> = { role, deletedAt: null };

    if (tenantId) {
      where.tenantId = tenantId;
    }

    return await this.repository.count({ where });
  }

  async exists(email: string): Promise<boolean> {
    const count = await this.repository.count({ where: { email } });
    return count > 0;
  }

  async findByResetToken(resetToken: string): Promise<User | null> {
    return await this.repository.findOne({
      where: { resetPasswordToken: resetToken },
      relations: ['tenant'],
    });
  }

  async setResetToken(
    id: string,
    resetToken: string,
    expiresAt: Date,
  ): Promise<void> {
    await this.repository.update(id, {
      resetPasswordToken: resetToken,
      resetPasswordExpires: expiresAt,
    });
  }

  async clearResetToken(id: string): Promise<void> {
    await this.repository.update(id, {
      resetPasswordToken: null,
      resetPasswordExpires: null,
    });
  }
}
