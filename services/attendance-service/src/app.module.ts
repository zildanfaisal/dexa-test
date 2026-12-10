import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static';
import { resolve } from 'node:path';
import { AuthModule } from './auth/auth.module.js';
import { AttendancesModule } from './attendances/attendances.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get('DB_HOST'),
        port: Number(config.get('DB_PORT')),
        username: config.get('DB_USER'),
        password: config.get('DB_PASSWORD'),
        database: config.get('DB_NAME'),
        timezone: '+07:00',
        autoLoadEntities: true,
        synchronize: config.get('DB_SYNCHRONIZE') === 'true',
        extra: { allowPublicKeyRetrieval: true },
      }),
    }),
    ServeStaticModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [{
        rootPath: resolve(config.get<string>('UPLOAD_DIR') || './uploads'),
        serveRoot: '/uploads',
      }],
    }),
    AuthModule,
    AttendancesModule,
  ],
})
export class AppModule {}