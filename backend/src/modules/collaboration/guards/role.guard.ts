import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TeamMember, TeamRole } from '../entities/team-member.entity';
import { ROLES_KEY } from '../decorators/roles.decorator';

/**
 * Role Guard
 * Checks if user has required role to access endpoint
 */
@Injectable()
export class RoleGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    @InjectRepository(TeamMember)
    private memberRepository: Repository<TeamMember>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<TeamRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const teamId = request.params.teamId || request.params.id;

    if (!user || !teamId) {
      throw new ForbiddenException('Missing user or team context');
    }

    const member = await this.memberRepository.findOne({
      where: { teamId, userId: user.id, deletedAt: null },
    });

    if (!member) {
      throw new ForbiddenException('User is not a member of this team');
    }

    if (!requiredRoles.includes(member.role)) {
      throw new ForbiddenException(`Required role: ${requiredRoles.join(' or ')}`);
    }

    return true;
  }
}
