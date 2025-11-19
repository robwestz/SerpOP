import { SetMetadata } from '@nestjs/common';
import { TeamRole } from '../entities/team-member.entity';

export const ROLES_KEY = 'roles';

/**
 * Roles Decorator
 * Specify required roles for endpoint
 *
 * @example
 * @Roles(TeamRole.OWNER, TeamRole.ADMIN)
 */
export const Roles = (...roles: TeamRole[]) => SetMetadata(ROLES_KEY, roles);
