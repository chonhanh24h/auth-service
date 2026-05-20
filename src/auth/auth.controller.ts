import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthService } from './auth.service';

@Controller()
export class AuthController {
  constructor(private authService: AuthService) {}

  @MessagePattern({ cmd: 'login' })
  async login(@Payload() data: any) {
    const user = await this.authService.validateUser(data.email, data.password);
    if (user) {
      return this.authService.login(user);
    }
    return { error: 'Invalid credentials' };
  }

  @MessagePattern({ cmd: 'register' })
  async register(@Payload() userData: any) {
    return this.authService.register(userData);
  }

  @MessagePattern({ cmd: 'get_profile' })
  async getProfile(@Payload() data: any) {
    return this.authService.findById(data.userId);
  }
}
