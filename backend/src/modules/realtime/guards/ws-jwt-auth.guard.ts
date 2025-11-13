import { Injectable, CanActivate, ExecutionContext, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Socket } from 'socket.io';
import { AuthenticatedSocket } from '../types/websocket.types';

/**
 * WebSocket JWT Authentication Guard
 * Validates JWT tokens on WebSocket connections
 */
@Injectable()
export class WsJwtAuthGuard implements CanActivate {
  private readonly logger = new Logger(WsJwtAuthGuard.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Validate WebSocket connection authentication
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client: Socket = context.switchToWs().getClient();

    try {
      // Extract token from handshake auth or query
      const token = this.extractToken(client);

      if (!token) {
        this.logger.warn(`No token provided for connection ${client.id}`);
        throw new UnauthorizedException('No authentication token provided');
      }

      // Verify token
      const payload = await this.verifyToken(token);

      if (!payload) {
        this.logger.warn(`Invalid token for connection ${client.id}`);
        throw new UnauthorizedException('Invalid authentication token');
      }

      // Attach user data to socket
      const authenticatedSocket = client as AuthenticatedSocket;
      authenticatedSocket.userId = payload.sub || payload.userId;
      authenticatedSocket.tenantId = payload.tenantId;
      authenticatedSocket.email = payload.email;
      authenticatedSocket.roles = payload.roles || [];
      authenticatedSocket.sessionId = payload.sessionId || client.id;
      authenticatedSocket.connectedAt = new Date();

      this.logger.log(`User ${authenticatedSocket.userId} authenticated on socket ${client.id}`);

      return true;
    } catch (error) {
      this.logger.error(`Authentication failed for socket ${client.id}: ${error.message}`);

      // Emit error and disconnect
      client.emit('connection:error', {
        message: 'Authentication failed',
        error: error.message,
      });

      client.disconnect(true);
      return false;
    }
  }

  /**
   * Extract JWT token from socket handshake
   */
  private extractToken(client: Socket): string | null {
    // Try auth header first
    if (client.handshake?.auth?.token) {
      return client.handshake.auth.token;
    }

    // Try query parameter
    if (client.handshake?.query?.token) {
      return client.handshake.query.token as string;
    }

    // Try Authorization header
    const authHeader = client.handshake?.headers?.authorization;
    if (authHeader) {
      const [type, token] = authHeader.split(' ');
      if (type === 'Bearer' && token) {
        return token;
      }
    }

    return null;
  }

  /**
   * Verify JWT token
   */
  private async verifyToken(token: string): Promise<any> {
    try {
      const secret = this.configService.get<string>('jwt.secret') || 'your-secret-key';
      const payload = await this.jwtService.verifyAsync(token, { secret });
      return payload;
    } catch (error) {
      this.logger.error(`Token verification failed: ${error.message}`);
      throw new UnauthorizedException('Invalid token');
    }
  }
}
