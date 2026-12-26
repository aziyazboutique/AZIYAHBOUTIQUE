import { ConflictException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { RoleName } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const jwtService = new JwtService({});
  const configService = new ConfigService({
    JWT_ACCESS_SECRET: 'test-access-secret',
    JWT_REFRESH_SECRET: 'test-refresh-secret',
    JWT_ACCESS_EXPIRES_IN: '15m',
    JWT_REFRESH_EXPIRES_IN: '7d',
  });

  function createMockPrisma() {
    return {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      role: {
        upsert: jest.fn().mockResolvedValue({ id: 'role-cust', name: RoleName.CUSTOMER }),
      },
    };
  }

  it('registers a new customer and issues JWT tokens', async () => {
    const prisma = createMockPrisma();
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: 'user-1',
      email: 'meera@example.com',
      firstName: 'Meera',
      lastName: 'Sharma',
      phone: null,
      avatarUrl: null,
      isActive: true,
      createdAt: new Date(),
      role: { name: RoleName.CUSTOMER },
    });
    prisma.user.update.mockResolvedValue({});

    const service = new AuthService(prisma as never, jwtService, configService);
    const result = await service.register({
      email: 'Meera@example.com',
      password: 'Password@123',
      firstName: 'Meera',
      lastName: 'Sharma',
    });

    expect(result.user.email).toBe('meera@example.com');
    expect(result.user.role).toBe(RoleName.CUSTOMER);
    expect(result.tokens.accessToken).toBeTruthy();
    expect(result.tokens.refreshToken).toBeTruthy();
  });

  it('throws ConflictException for duplicate email registration', async () => {
    const prisma = createMockPrisma();
    prisma.user.findUnique.mockResolvedValue({ id: 'existing-1' });
    const service = new AuthService(prisma as never, jwtService, configService);

    await expect(
      service.register({
        email: 'dup@example.com',
        password: 'Password@123',
        firstName: 'Dup',
        lastName: 'User',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects invalid password and deactivated accounts on login', async () => {
    const prisma = createMockPrisma();
    const hash = await bcrypt.hash('CorrectPass1', 6);
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'a@b.com',
      passwordHash: hash,
      isActive: true,
      role: { name: RoleName.CUSTOMER },
    });

    const service = new AuthService(prisma as never, jwtService, configService);
    await expect(service.login({ email: 'a@b.com', password: 'WrongPassword' })).rejects.toThrow(
      UnauthorizedException,
    );

    prisma.user.findUnique.mockResolvedValue({
      id: 'user-2',
      email: 'inactive@b.com',
      passwordHash: hash,
      isActive: false,
      role: { name: RoleName.CUSTOMER },
    });
    await expect(service.login({ email: 'inactive@b.com', password: 'CorrectPass1' })).rejects.toThrow(
      ForbiddenException,
    );
  });
});
