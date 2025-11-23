import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction) {
    const { method, originalUrl, ip } = req;
    const userAgent = req.get('user-agent') || '';
    const user = (req as any).user;

    const startTime = Date.now();

    // Log request
    this.logger.log(
      `[${method}] ${originalUrl} - ${ip} - ${user?.userId || 'anonymous'}`,
    );

    // Intercept response to log completion
    res.on('finish', () => {
      const { statusCode } = res;
      const duration = Date.now() - startTime;
      const contentLength = res.get('content-length');

      const logMessage = [
        `[${method}]`,
        `${originalUrl}`,
        `${statusCode}`,
        `${duration}ms`,
        contentLength ? `${contentLength}bytes` : '',
        `- ${user?.userId || 'anonymous'}`,
      ]
        .filter(Boolean)
        .join(' ');

      if (statusCode >= 500) {
        this.logger.error(logMessage);
      } else if (statusCode >= 400) {
        this.logger.warn(logMessage);
      } else {
        this.logger.log(logMessage);
      }
    });

    next();
  }
}
