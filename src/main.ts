// src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as dotenv from 'dotenv';
import * as cookieParser from 'cookie-parser';

dotenv.config(); // ensure .env is loaded for this simple test

// --- ENV TEST (remove after verifying) ---
console.log('--- ENV TEST START ---');
console.log('ADMIN_TOKEN =', process.env.ADMIN_TOKEN);
console.log('EXPA_TOKEN =', process.env.EXPA_TOKEN);
console.log('EXPA_ENDPOINT =', process.env.EXPA_ENDPOINT);
console.log('LC_ID =', process.env.LC_ID);
console.log('FRONTEND_URL =', process.env.FRONTEND_URL);
console.log('--- ENV TEST END ---');
// -----------------------------------------

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS so your frontend (FRONTEND_URL) can call backend (credentials needed)
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  app.enableCors({
    origin: frontendUrl,
    credentials: true,
  });

  // parse cookies
  app.use(cookieParser());

  const config = new DocumentBuilder()
    .setTitle('Search Tool API')
    .setDescription('EXPA-based authentication & opportunity search')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = Number(process.env.PORT || 3000);
  await app.listen(port);
  console.log(`Server listening on ${port}`);
}
bootstrap();
