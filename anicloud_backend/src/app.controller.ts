import { Controller,  } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller()
// @UseGuards(JwtAuthGuard, AccessGuard)
export class AppController {
  constructor(private readonly appService: AppService) {}

  // @Get()
  // @Authorize({ roles: [RoleName.ADMINUSER, RoleName.ADMINCONTENT] })
  // getHello(): string {
  //   return this.appService.getHello();
  // }

  // @Get('1')
  // getHello1(): string {
  //   return this.appService.getHello();
  // }

  // @Get('2')
  // @Authorize({ roles: [RoleName.USER] })
  // getHello2(): string {
  //   return this.appService.getHello();
  // }

  // @Get('3')
  // @Authorize({ permissions: [Permission.USERS_CREATE] })
  // getHello3(): string {
  //   return this.appService.getHello();
  // }

  // @Get('4')
  // // @Authorize()
  // @Public()
  // getHello4(): string {
  //   return this.appService.getHello();
  // }
}
