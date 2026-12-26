import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    if (process.env.SKIP_DB_CONNECT === 'true') return;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await this.$connect();
        return;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        this.logger.warn(`Database connect attempt ${attempt}/3 failed: ${message}`);
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 1500 * attempt));
        }
      }
    }
    this.logger.error('Initial DB connection failed after 3 attempts; continuing with lazy query connect.');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
