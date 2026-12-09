import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private prisma: PrismaClient | null = null;
  private available = false;

  get isAvailable(): boolean {
    return this.available;
  }

  get client(): PrismaClient {
    if (!this.prisma) {
      throw new Error('Prisma client is not available (persistence deferred).');
    }
    return this.prisma;
  }

  async onModuleInit(): Promise<void> {
    if (!process.env.DATABASE_URL) {
      this.logger.warn('DATABASE_URL not set; using in-memory stores.');
      return;
    }
    try {
      this.prisma = new PrismaClient();
      await this.prisma.$connect();
      this.available = true;
      this.logger.log('Connected to PostgreSQL via Prisma');
    } catch (err) {
      this.prisma = null;
      this.available = false;
      this.logger.warn(
        `PostgreSQL unavailable; using in-memory stores. ${
          (err as Error).message
        }`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.prisma) {
      await this.prisma.$disconnect();
    }
  }
}
