import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module.js';
import { EmployeesModule } from './employees/employees.module.js';
import { SeedModule } from './seed/seed.module.js';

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
        // MySQL 8 + mysql2 terbaru: izinkan ambil public key (aman untuk DB lokal/Docker)
        extra: { allowPublicKeyRetrieval: true },
      }),
    }),
    AuthModule,
    EmployeesModule,
    SeedModule,
  ],
})
export class AppModule {}