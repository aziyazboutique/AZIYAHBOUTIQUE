import { BadGatewayException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { MediaStoragePort, UploadedMediaResult, UploadMediaFile } from './media-storage.interface';

@Injectable()
export class CloudinaryMediaAdapter implements MediaStoragePort {
  private readonly cloudName: string;
  private readonly apiKey: string;
  private readonly apiSecret: string;

  constructor(private readonly configService: ConfigService) {
    this.cloudName = this.configService.get<string>('CLOUDINARY_CLOUD_NAME', '');
    this.apiKey = this.configService.get<string>('CLOUDINARY_API_KEY', '');
    this.apiSecret = this.configService.get<string>('CLOUDINARY_API_SECRET', '');
  }

  async uploadImage(file: UploadMediaFile, folder = 'aziyah-boutique'): Promise<UploadedMediaResult> {
    if (!this.cloudName || !this.apiKey || !this.apiSecret) {
      throw new BadGatewayException('Cloudinary credentials are not configured');
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${this.apiSecret}`;
    const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

    const formData = new FormData();
    const blob = new Blob([new Uint8Array(file.buffer)], { type: file.mimeType });
    formData.append('file', blob, file.originalName);
    formData.append('api_key', this.apiKey);
    formData.append('timestamp', String(timestamp));
    formData.append('folder', folder);
    formData.append('signature', signature);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new BadGatewayException(`Cloudinary upload failed: ${errorText}`);
    }

    const data = (await res.json()) as {
      secure_url: string;
      public_id: string;
      bytes: number;
    };

    return {
      url: data.secure_url,
      publicId: data.public_id,
      provider: 'cloudinary',
      mimeType: file.mimeType,
      sizeBytes: data.bytes ?? file.size,
    };
  }
}
