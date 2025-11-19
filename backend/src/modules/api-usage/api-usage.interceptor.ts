import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { ApiUsageService } from './api-usage.service';

/**
 * Interceptor to track API usage
 *
 * Automatically increments usage counter for each API call
 * Checks quota limits and blocks if exceeded
 */
@Injectable()
export class ApiUsageInterceptor implements NestInterceptor {
  constructor(private readonly apiUsageService: ApiUsageService) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Skip if no user (public endpoints)
    if (!user) {
      return next.handle();
    }

    const userId = user.id;
    const tier = user.subscription?.tier || 'free';
    const endpoint = request.route?.path || request.url;

    // Check if user has exceeded quota
    const hasExceeded = await this.apiUsageService.hasExceededQuota(
      userId,
      tier,
    );

    if (hasExceeded) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: 'API quota exceeded',
          error: 'QuotaExceeded',
          quotaInfo: await this.apiUsageService.getQuota(userId, tier),
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // Increment usage after request completes successfully
    return next.handle().pipe(
      tap(async () => {
        await this.apiUsageService.incrementUsage(userId, endpoint);
      }),
      catchError((error) => {
        // Don't increment usage on error
        return throwError(() => error);
      }),
    );
  }
}
