import { Injectable, Inject } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { randomInt, createHash } from 'crypto';
import { AuthMessage } from './auth.enums';
import {
  REGISTER_OTP_PREFIX,
  REGISTER_OTP_TTL,
  NOTIFICATION_SERVICE_NAME,
  REGISTER_OTP_REQUESTED_EVENT,
  OTP_MIN,
  OTP_MAX,
} from './auth.consts';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    @Inject(NOTIFICATION_SERVICE_NAME) private readonly client: ClientProxy,
  ) {}

  async validateUser(
    email: string,
    pass: string,
  ): Promise<Record<string, unknown> | null> {
    const user = await this.usersService.findOne(email);
    if (user?.password && (await bcrypt.compare(pass, user.password))) {
      const userObj = user.toObject() as Record<string, unknown>;
      delete userObj.password;
      return userObj;
    }
    return null;
  }

  async login(data: { email?: string; password?: string }) {
    const user = await this.validateUser(data.email || '', data.password || '');
    if (user) {
      const payload = { email: user.email, sub: user._id };
      return {
        access_token: this.jwtService.sign(payload),
        user,
      };
    }
    return { error: 'Invalid credentials' };
  }

  async register(userData: Record<string, unknown>) {
    return this.usersService.create(userData);
  }

  async findById(id: string) {
    return this.usersService.findById(id);
  }

  async sendOtp(email: string) {
    const user = await this.usersService.findOne(email);
    if (user) {
      throw new Error(AuthMessage.EMAIL_EXISTS);
    }

    const otp = randomInt(OTP_MIN, OTP_MAX).toString();
    const hashOtp = createHash('sha256')
      .update(`${otp}${process.env.REQUEST_REGISTER_OTP_SECRET}`)
      .digest('hex');
    await this.cacheManager.set(
      `${REGISTER_OTP_PREFIX}:${email}`,
      hashOtp,
      REGISTER_OTP_TTL,
    );
    console.log('send otp to', email, otp);
    this.client.emit(REGISTER_OTP_REQUESTED_EVENT, { email, otp });
    return { message: AuthMessage.OTP_SENT };
  }

  async verifyRegisterOtp(email: string, otp: string) {
    const hashOtp = await this.cacheManager.get(
      `${REGISTER_OTP_PREFIX}:${email}`,
    );
    if (!hashOtp) {
      throw new Error(AuthMessage.OTP_EXPIRED);
    }
    const hashOtpVerify = createHash('sha256')
      .update(`${otp}${process.env.REQUEST_REGISTER_OTP_SECRET}`)
      .digest('hex');
    if (hashOtp !== hashOtpVerify) {
      throw new Error(AuthMessage.OTP_INCORRECT);
    }
    await this.cacheManager.del(`${REGISTER_OTP_PREFIX}:${email}`);
    return { message: AuthMessage.OTP_VERIFIED };
  }
}
