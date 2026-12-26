import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { MediaStoragePort, UploadedMediaResult, UploadMediaFile } from './media-storage.interface';

@Injectable()
export class LocalMediaAdapter implements MediaStoragePort {
  private readonly uploadsDir: string;
  private readonly publicUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.uploadsDir = path.resolve(process.cwd(), 'uploads');
    this.publicUrl = this.configService.get<string>('API_PUBLIC_URL', 'http://localhost:4000');
  }

  async uploadImage(file: UploadMediaFile, folder = 'products'): Promise<UploadedMediaResult> {
    const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '');
    const targetDir = path.join(this.uploadsDir, safeFolder);
    await fs.mkdir(targetDir, { recursive: true });

    const ext = path.extname(file.originalName || '.png') || '.png';
    const fileName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    const fullPath = path.join(targetDir, fileName);

    await fs.writeFile(fullPath, file.buffer);

    return {
      url: `${this.publicUrl}/uploads/${safeFolder}/${fileName}`,
      publicId: `${safeFolder}/${fileName}`,
      provider: 'local',
      mimeType: file.mimeType,
      sizeBytes: file.size,
    };
  }
}
