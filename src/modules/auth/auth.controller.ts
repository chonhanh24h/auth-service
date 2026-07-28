import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthService } from './auth.service';

@Controller()
export class AuthController {
  constructor(private authService: AuthService) {}

  @MessagePattern({ cmd: 'login' })
  async login(@Payload() data: { email?: string; password?: string }) {
    const user = await this.authService.validateUser(
      data.email || '',
      data.password || '',
    );
    if (user) {
      return this.authService.login(user);
    }
    return { error: 'Invalid credentials' };
  }

  @MessagePattern({ cmd: 'register' })
  async register(@Payload() userData: Record<string, unknown>) {
    return this.authService.register(userData);
  }

  @MessagePattern({ cmd: 'request-register-otp' })
  async requestRegisterOtp(@Payload() data: { email: string }) {
    return this.authService.sendOtp(data.email);
  }
}
