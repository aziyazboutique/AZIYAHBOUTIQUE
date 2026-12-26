import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CloudinaryMediaAdapter } from './cloudinary-media.adapter';
import { LocalMediaAdapter } from './local-media.adapter';
import { MEDIA_STORAGE_PORT } from './media-storage.interface';

@Global()
@Module({
  providers: [
    LocalMediaAdapter,
    CloudinaryMediaAdapter,
    {
      provide: MEDIA_STORAGE_PORT,
      inject: [ConfigService, LocalMediaAdapter, CloudinaryMediaAdapter],
      useFactory: (
        configService: ConfigService,
        localAdapter: LocalMediaAdapter,
        cloudinaryAdapter: CloudinaryMediaAdapter,
      ) => {
        const provider = configService.get<string>('STORAGE_PROVIDER', 'local');
        const hasCloudKeys =
          Boolean(configService.get<string>('CLOUDINARY_CLOUD_NAME')) &&
          Boolean(configService.get<string>('CLOUDINARY_API_KEY')) &&
          Boolean(configService.get<string>('CLOUDINARY_API_SECRET'));
        if (provider === 'cloudinary' && hasCloudKeys) {
          return cloudinaryAdapter;
        }
        return localAdapter;
      },
    },
  ],
  exports: [MEDIA_STORAGE_PORT],
})
export class MediaAdapterModule {}
