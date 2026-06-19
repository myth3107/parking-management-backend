import { storageBucket } from '../config/firebase';
import { ApiError } from '../utils/ApiError';
import { HTTP_STATUS } from '../common/constants';

/**
 * Firebase Storage Service Layer for managing ticket media files
 */
export class StorageService {
  /**
   * Safe getter for the Firebase Storage bucket.
   */
  private static getBucket() {
    if (!storageBucket) {
      throw new ApiError(
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        'Cloud Storage is not initialized. Check Firebase Admin SDK configurations.',
      );
    }
    return storageBucket;
  }

  /**
   * Checks if a file exists in the bucket.
   * @param path Storage file path (e.g. 'tickets/TICKET_ID/customer.jpg')
   */
  static async fileExists(path: string): Promise<boolean> {
    const file = this.getBucket().file(path);
    const [exists] = await file.exists();
    return exists;
  }

  /**
   * Generates a secure, temporary signed URL to view a ticket photo.
   * @param path Storage file path
   * @returns Expiring URL string (valid for 1 hour)
   */
  static async getSignedPhotoUrl(path: string): Promise<string> {
    const file = this.getBucket().file(path);

    const [url] = await file.getSignedUrl({
      action: 'read',
      expires: Date.now() + 60 * 60 * 1000, // Expire in 1 hour
    });

    return url;
  }

  /**
   * Downloads a ticket photo as a raw binary Buffer.
   * @param path Storage file path
   */
  static async getTicketPhoto(path: string): Promise<Buffer> {
    const file = this.getBucket().file(path);
    const [content] = await file.download();
    return content;
  }

  /**
   * Deletes a file from the Storage bucket.
   * @param path Storage file path
   */
  static async deleteFile(path: string): Promise<void> {
    const file = this.getBucket().file(path);
    await file.delete();
  }
}
