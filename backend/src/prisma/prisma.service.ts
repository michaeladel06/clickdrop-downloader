import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

/*
  Prisma 7 drops the Rust query engine binary in favour of driver adapters, so
  the Postgres connection is owned by node-postgres via PrismaPg and handed to
  the client, rather than being read from the schema's datasource block.
*/
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const connectionString =
      process.env.DATABASE_URL ||
      "postgresql://neondb_owner:npg_nDaGJtAwR8Z2@ep-super-math-b41vbykb.c-6.us-east-2.aws.neon.tech/neondb?sslmode=require";
    super({ adapter: new PrismaPg({ connectionString }) });
  }

  async onModuleInit(): Promise<void> {
    // Connect in the background so Neon's scale-to-zero wakeup (3-8 s) does
    // not block NestJS module initialisation and hit Vercel's cold-start
    // timeout. The first real query will await the connection automatically.
    this.$connect()
      .then(() => this.logger.log("Database connected"))
      .catch((err: Error) => this.logger.error(`Database connection failed: ${err.message}`));
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
