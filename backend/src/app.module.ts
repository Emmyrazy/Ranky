import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataModule } from './data/data.module';
import { Drug } from './data/entities/drug.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: 'database.sqlite',
      entities: [Drug],
      synchronize: true, // auto-create tables
    }),
    DataModule,
  ],
})
export class AppModule {}
