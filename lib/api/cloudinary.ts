import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export interface UploadResult {
  public_id: string;
  secure_url: string;
  format: string;
  width?: number;
  height?: number;
  bytes: number;
}

export async function uploadFile(
  file: Buffer | string,
  folder: string = 'chat-files',
  options?: {
    resource_type?: 'image' | 'raw' | 'auto';
    allowed_formats?: string[];
  }
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const uploadOptions: any = {
      folder,
      resource_type: options?.resource_type || 'auto',
    };

    if (options?.allowed_formats) {
      uploadOptions.allowed_formats = options.allowed_formats;
    }

    cloudinary.uploader.upload(
      file as string,
      uploadOptions,
      (error, result) => {
        if (error) {
          reject(error);
        } else if (result) {
          resolve({
            public_id: result.public_id!,
            secure_url: result.secure_url!,
            format: result.format!,
            width: result.width,
            height: result.height,
            bytes: result.bytes!,
          });
        } else {
          reject(new Error('Upload failed: No result returned'));
        }
      }
    );
  });
}

export async function deleteFile(publicId: string): Promise<void> {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.destroy(publicId, (error, result) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

export { cloudinary };

