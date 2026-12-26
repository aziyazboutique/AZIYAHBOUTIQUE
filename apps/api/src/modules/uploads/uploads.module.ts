import {
  BadRequestException,
  Controller,
  Inject,
  Module,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import * as multer from 'multer';
import { MEDIA_STORAGE_PORT, MediaStoragePort } from '../../adapters/storage/media-storage.interface';

@ApiTags('Media Uploads')
@ApiBearerAuth()
@Controller('uploads')
export class UploadsController {
  constructor(@Inject(MEDIA_STORAGE_PORT) private readonly storage: MediaStoragePort) {}

  @Post()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: multer.memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          return cb(new BadRequestException('Only image files are allowed'), false);
        }
        return cb(null, true);
      },
    }),
  )
  async uploadImage(
    @UploadedFile() file: Express.Multer.File,
    @Query('folder') folder = 'products',
  ) {
    if (!file) {
      throw new BadRequestException('No image file provided');
    }
    return this.storage.uploadImage(
      {
        buffer: file.buffer,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
      },
      folder,
    );
  }
}

@Module({
  controllers: [UploadsController],
})
export class UploadsModule {}
