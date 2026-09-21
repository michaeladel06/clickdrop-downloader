import { ValidationPipe, VersioningType } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { ExpressAdapter, type NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import express, { json, type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { AUTH, type Auth } from "./auth/auth.instance";
import { AppConfigService } from "./config/app-config.service";

const server = express();
let isReady = false;

export async function createApp(expressInstance: express.Express = server): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule,
    new ExpressAdapter(expressInstance),
    {
      bufferLogs: false,
      bodyParser: false,
    },
  );
  const config = app.get(AppConfigService);

  app.set("trust proxy", true);

  const { toNodeHandler } = await import("better-auth/node");
  const auth = app.get<Auth>(AUTH);
  const authHandler = toNodeHandler(auth);
  const jsonParser = json({ limit: "1mb" });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.url.startsWith("/api/auth")) return void authHandler(req, res);
    if (req.url.startsWith("/api/v2")) {
      req.url = req.url.replace(/^\/api/, "");
    }
    return jsonParser(req, res, next);
  });

  app.enableShutdownHooks();

  // Helmet calls res.removeHeader() which internally does Object.keys(res[kOutHeaders]).
  // On Vercel's serverless response wrapper kOutHeaders starts as null, causing a crash.
  // Patching it to an empty object before helmet runs is the minimal safe fix.
  app.use((req: Request, res: Response, next: NextFunction) => {
    const r = res as unknown as Record<string, unknown>;
    const kOutHeaders = Object.getOwnPropertySymbols(res).find(
      (s) => s.toString() === "Symbol(kOutHeaders)",
    );
    if (kOutHeaders && r[kOutHeaders as unknown as string] === null) {
      r[kOutHeaders as unknown as string] = Object.create(null);
    }
    next();
  });

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
      contentSecurityPolicy: config.isProduction ? undefined : false,
    }),
  );

  app.enableVersioning({ type: VersioningType.URI, defaultVersion: "2" });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.enableCors({
    origin: (_origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      callback(null, true);
    },
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-API-Key",
      "X-Admin-Token",
      "X-Request-Id",
      "Accept",
      "Range",
    ],
    exposedHeaders: ["Content-Disposition", "Content-Range", "X-Request-Id"],
    credentials: false,
    maxAge: 3600,
  });

  if (config.swaggerEnabled) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle("Vidyoza API v2")
      .setDescription(
        "Robust social media download engine — media info, download jobs with live SSE progress, secure file delivery.",
      )
      .setVersion("2.0.0")
      .addApiKey({ type: "apiKey", in: "header", name: "X-API-Key" }, "api-key")
      .addApiKey({ type: "apiKey", in: "header", name: "X-Admin-Token" }, "admin-token")
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup("docs", app, document, {
      swaggerOptions: { persistAuthorization: true, tagsSorter: "alpha" },
    });
  }

  await app.init();
  return app;
}

export default async function handler(req: Request, res: Response) {
  if (!isReady) {
    await createApp(server);
    isReady = true;
  }
  return server(req, res);
}

if (!process.env.VERCEL) {
  void (async () => {
    const app = await createApp(server);
    const config = app.get(AppConfigService);
    await app.listen(config.port, "0.0.0.0");
    console.log(
      `Vidyoza API v2 listening on http://0.0.0.0:${config.port}` +
        (config.swaggerEnabled ? " (docs at /docs)" : ""),
    );
  })();
}
