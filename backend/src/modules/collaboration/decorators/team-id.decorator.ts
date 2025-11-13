import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Team ID Decorator
 * Extract team ID from request params
 *
 * @example
 * async getTeam(@TeamId() teamId: string) {}
 */
export const TeamId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest();
    return request.params.teamId || request.params.id;
  },
);
