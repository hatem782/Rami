import { INestApplicationContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { Server, ServerOptions } from 'socket.io';
import { resolveCorsOrigins } from '../config/cors';

export class ConfiguredSocketIoAdapter extends IoAdapter {
  private readonly origins: string[];

  constructor(app: INestApplicationContext, config: ConfigService) {
    super(app);
    this.origins = resolveCorsOrigins(config);
  }

  override createIOServer(port: number, options?: ServerOptions): Server {
    const merged: ServerOptions = {
      ...options,
      cors: {
        origin: this.origins.length > 0 ? this.origins : false,
        credentials: true,
      },
    };
    return super.createIOServer(port, merged) as Server;
  }
}
