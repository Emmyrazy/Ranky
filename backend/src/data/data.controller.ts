import { Controller, Post, Body, Get, Param, UseInterceptors, UploadedFile, ParseFilePipe, MaxFileSizeValidator, FileTypeValidator } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DataService } from './data.service';
import { CreateDrugDto } from './dto/create-drug.dto';

@Controller('data')
export class DataController {
  constructor(private readonly dataService: DataService) {}

  @Post('manual')
  async createManual(@Body() createDrugDto: CreateDrugDto) {
    const result = await this.dataService.createManual(createDrugDto);
    return { success: true, data: result };
  }

  @Get()
  async findAll() {
    const result = await this.dataService.findAll();
    return { success: true, data: result };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const result = await this.dataService.findOne(id);
    return { success: true, data: result };
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 5 }), // 5MB max
          // new FileTypeValidator({ fileType: 'text/csv' }), // Removing exact fileType validation for CSV as mime types can vary (e.g. application/vnd.ms-excel)
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    if (!file.originalname.endsWith('.csv')) {
      throw new Error('Only .csv files are allowed');
    }
    const result = await this.dataService.processCsvUpload(file.buffer);
    return { success: true, ...result };
  }
}
