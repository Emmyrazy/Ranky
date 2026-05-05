import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Drug } from './entities/drug.entity';
import { CreateDrugDto } from './dto/create-drug.dto';
const csvParser = require('csv-parser');
import { Readable } from 'stream';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';

@Injectable()
export class DataService {
  constructor(
    @InjectRepository(Drug)
    private drugRepository: Repository<Drug>,
  ) {}

  async createManual(createDrugDto: CreateDrugDto): Promise<Drug> {
    const drug = this.drugRepository.create(createDrugDto);
    return this.drugRepository.save(drug);
  }

  async findAll(): Promise<Drug[]> {
    return this.drugRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<Drug | null> {
    return this.drugRepository.findOne({ where: { id } });
  }

  async processCsvUpload(buffer: Buffer): Promise<any> {
    const results: CreateDrugDto[] = [];
    const errors: any[] = [];
    let rowCount = 0;

    const stream = Readable.from(buffer.toString());
    const rows: any[] = [];

    // First, collect all rows from the CSV
    await new Promise((resolve, reject) => {
      stream
        .pipe(csvParser())
        .on('data', (data) => rows.push(data))
        .on('end', resolve)
        .on('error', reject);
    });

    // Then, process each row sequentially (or in parallel with Promise.all)
    for (const data of rows) {
      rowCount++;
      const dto = plainToInstance(CreateDrugDto, {
        name: data.name || data['Drug Name'],
        composition: data.composition || data['Chemical Composition'],
        clinicalScore: Number(data.clinicalScore || data['Clinical Trial Score']),
        sideEffectScore: Number(data.sideEffectScore || data['Side Effects Score']),
        effectivenessScore: Number(data.effectivenessScore || data['Effectiveness Score']),
      });

      const validationErrors = await validate(dto);
      if (validationErrors.length > 0) {
        errors.push({ row: rowCount, errors: validationErrors.map(e => Object.values(e.constraints || {}).join(', ')) });
      } else {
        results.push(dto);
      }
    }

    if (errors.length > 0) {
      throw new BadRequestException({ message: 'CSV Validation Failed', errors });
    }

    if (results.length === 0) {
      return { inserted: 0, message: 'No valid records found in CSV' };
    }

    // Bulk insert
    const entities = this.drugRepository.create(results);
    await this.drugRepository.save(entities);
    return { inserted: results.length, message: 'Upload successful' };
  }
}
