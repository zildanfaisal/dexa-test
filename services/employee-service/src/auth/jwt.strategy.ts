import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import passportJwt from 'passport-jwt';
import type { AuthenticatedUser } from '../common/authenticated-user.interface.js';
import { EmployeeRole } from '../employees/employee.entity.js';

const { Strategy, ExtractJwt } = passportJwt;

interface JwtPayload {
  sub: number;
  name: string;
  role: EmployeeRole;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  validate(payload: JwtPayload): AuthenticatedUser {
    if (
      !Number.isInteger(payload.sub) ||
      typeof payload.name !== 'string' ||
      !Object.values(EmployeeRole).includes(payload.role)
    ) {
      throw new UnauthorizedException('Invalid access token');
    }

    return { id: payload.sub, name: payload.name, role: payload.role };
  }
}
