import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication): void {
  if (
    process.env.NODE_ENV === 'production' ||
    process.env.SWAGGER_ENABLED === 'false'
  ) {
    return;
  }

  const config = new DocumentBuilder()
    .setTitle('AniCloud API')
    .setDescription('Api anicloud application')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        in: 'header',
      },
      'access-token', // ім'я схеми (за замовчуванням 'bearer')
    )
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, documentFactory);
}
