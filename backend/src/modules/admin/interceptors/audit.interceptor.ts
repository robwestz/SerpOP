import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { AuditLogService } from '../services/audit-log.service';
import { AUDIT_KEY } from '../decorators/audit.decorator';

/**
 * Audit Interceptor
 * Automatically logs admin actions based on @Audit decorator
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(
    private reflector: Reflector,
    private auditLogService: AuditLogService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const auditMetadata = this.reflector.get<{ action: string; resource: string }>(
      AUDIT_KEY,
      context.getHandler(),
    );

    if (!auditMetadata) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const { action, resource } = auditMetadata;
    const user = request.user;
    const params = request.params;
    const body = request.body;

    const resourceId = params?.id || params?.userId || params?.tenantId;

    return next.handle().pipe(
      tap((response) => {
        // Log successful action
        this.auditLogService.log({
          userId: user?.id,
          userEmail: user?.email,
          tenantId: user?.tenantId,
          action,
          resource,
          resourceId,
          description: this.generateDescription(action, resource, response),
          ipAddress: this.getIpAddress(request),
          userAgent: request.get('user-agent'),
          metadata: {
            params,
            body: this.sanitizeBody(body),
          },
          status: 'success',
        });
      }),
      catchError((error) => {
        // Log failed action
        this.auditLogService.log({
          userId: user?.id,
          userEmail: user?.email,
          tenantId: user?.tenantId,
          action,
          resource,
          resourceId,
          description: `Failed to ${action} on ${resource}`,
          ipAddress: this.getIpAddress(request),
          userAgent: request.get('user-agent'),
          metadata: {
            params,
            body: this.sanitizeBody(body),
          },
          status: 'failure',
          errorMessage: error.message,
        });

        throw error;
      }),
    );
  }

  /**
   * Generate human-readable description
   */
  private generateDescription(action: string, resource: string, response: any): string {
    const actionVerb = action.split('.')[1] || action;
    const resourceName = response?.name || response?.email || response?.id || 'item';

    return `${actionVerb.charAt(0).toUpperCase() + actionVerb.slice(1)} ${resource}: ${resourceName}`;
  }

  /**
   * Sanitize request body (remove sensitive fields)
   */
  private sanitizeBody(body: any): any {
    if (!body) return {};

    const sanitized = { ...body };
    const sensitiveFields = ['password', 'token', 'secret', 'apiKey', 'refreshToken'];

    sensitiveFields.forEach((field) => {
      if (sanitized[field]) {
        sanitized[field] = '[REDACTED]';
      }
    });

    return sanitized;
  }

  /**
   * Get IP address from request
   */
  private getIpAddress(request: any): string {
    return (
      request.headers['x-forwarded-for']?.split(',')[0] ||
      request.ip ||
      request.socket.remoteAddress ||
      'unknown'
    );
  }
}
