import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '../../database/entities/domain.types.js';
import type { AuthenticatedRequest, AuthenticatedUser } from '../types/authenticated-user.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Для доступа требуется Bearer-токен');
    }

    try {
      const payload = await this.jwtService.verifyAsync<AuthenticatedUser>(token);
      const validRole = Object.values(UserRole).includes(payload.role);

      if (!payload.sub || !payload.email || !validRole) {
        throw new UnauthorizedException('Токен содержит некорректные данные');
      }

      request.user = payload;
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Токен недействителен или истёк');
    }
  }
}
