export interface UploadedMediaResult {
  url: string;
  publicId: string;
  provider: 'local' | 'cloudinary';
  mimeType: string;
  sizeBytes: number;
}

export interface UploadMediaFile {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  size: number;
}

export interface MediaStoragePort {
  uploadImage(file: UploadMediaFile, folder?: string): Promise<UploadedMediaResult>;
}

export const MEDIA_STORAGE_PORT = Symbol('MEDIA_STORAGE_PORT');
