import { Injectable, Inject } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { randomInt, createHash } from 'crypto';
import { REGISTER_OTP_PREFIX, REGISTER_OTP_TTL } from './auth.const';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    @Inject('NOTIFICATION_SERVICE') private readonly client: ClientProxy,
  ) {}

  async validateUser(
    email: string,
    pass: string,
  ): Promise<Record<string, unknown> | null> {
    const user = await this.usersService.findOne(email);
    if (user && user.password && (await bcrypt.compare(pass, user.password))) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { password, ...result } = user.toObject() as Record<
        string,
        unknown
      >;
      return result as Record<string, unknown>;
    }
    return null;
  }

  login(user: { email?: string; _id?: string; [key: string]: unknown }) {
    const payload = { email: user.email, sub: user._id };
    return {
      access_token: this.jwtService.sign(payload),
      user: user,
    };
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
      throw new Error('Email đã tồn tại');
    }

    const otp = randomInt(1000, 9999).toString();
    const hashOtp = createHash('sha256')
      .update(`${otp}${process.env.REQUEST_REGISTER_OTP_SECRET}`)
      .digest('hex');
    await this.cacheManager.set(
      `${REGISTER_OTP_PREFIX}:${email}`,
      hashOtp,
      REGISTER_OTP_TTL,
    );
    console.log('send otp to', email, otp);
    this.client.emit('register_otp_requested', { email, otp });
    return { message: 'Mã OTP đã được gửi đến email của bạn' };
  }

  async verifyRegisterOtp(email: string, otp: string) {
    const hashOtp = await this.cacheManager.get(
      `${REGISTER_OTP_PREFIX}:${email}`,
    );
    if (!hashOtp) {
      throw new Error('Mã OTP đã hết hạn');
    }
    const hashOtpVerify = createHash('sha256')
      .update(`${otp}${process.env.REQUEST_REGISTER_OTP_SECRET}`)
      .digest('hex');
    if (hashOtp !== hashOtpVerify) {
      throw new Error('Mã OTP không chính xác');
    }
    await this.cacheManager.del(`${REGISTER_OTP_PREFIX}:${email}`);
    return { message: 'Xác thực OTP thành công' };
  }
}
