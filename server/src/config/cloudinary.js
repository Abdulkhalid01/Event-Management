import { v2 as cloudinary } from 'cloudinary';
import env from './env.js';
import { ApiError } from '../utils/ApiError.js';

export function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinary.cloudName?.trim() &&
      env.cloudinary.apiKey?.trim() &&
      env.cloudinary.apiSecret?.trim()
  );
}

function ensureConfigured() {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      500,
      'Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    );
  }

  cloudinary.config({
    cloud_name: env.cloudinary.cloudName.trim(),
    api_key: env.cloudinary.apiKey.trim(),
    api_secret: env.cloudinary.apiSecret.trim(),
    secure: true,
  });
}

/**
 * Streams an in-memory file buffer directly to Cloudinary without touching local disk.
 * Returns { imageUrl, publicId }.
 */
export async function uploadBufferToCloudinary(buffer, options = {}) {
  if (!buffer || !Buffer.isBuffer(buffer)) {
    throw new ApiError(400, 'Invalid image file data.');
  }

  ensureConfigured();

  const uploadOptions = {
    folder: options.folder || 'eventhub',
    resource_type: 'image',
    use_filename: false,
    unique_filename: true,
    overwrite: false,
  };

  if (options.publicId) {
    uploadOptions.public_id = options.publicId;
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
      if (error || !result) {
        const rawMessage = error?.message || 'Cloudinary image upload failed.';
        let hint = '';
        if (/invalid cloud_name|cloud_name mismatch/i.test(rawMessage)) {
          hint =
            ' Verify CLOUDINARY_CLOUD_NAME in server/.env matches the exact lowercase Cloud Name under Product Environment Credentials in your Cloudinary Dashboard (not the display name).';
        } else if (
          error?.http_code === 403 ||
          /\b403\b|forbidden|missing permissions/i.test(rawMessage)
        ) {
          hint =
            ' Cloudinary denied asset creation (403 Forbidden: missing "create" permission). Verify your Cloudinary account email/plan status and ensure the API Key in server/.env has Upload/Admin permissions for this Product Environment under Cloudinary Console -> Settings -> API Keys (or generate a full-access root API key pair).';
        }
        return reject(new ApiError(502, `Image upload failed: ${rawMessage}.${hint}`));
      }
      return resolve({
        imageUrl: result.secure_url,
        publicId: result.public_id,
      });
    });

    stream.end(buffer);
  });
}

/**
 * Deletes an image asset from Cloudinary by publicId.
 */
export async function deleteFromCloudinary(publicId) {
  if (!publicId || !isCloudinaryConfigured()) {
    return { skipped: true };
  }

  ensureConfigured();

  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: 'image',
      invalidate: true,
    });
    return result;
  } catch (error) {
    console.error(`Failed to delete Cloudinary asset (${publicId}):`, error.message);
    return { error: error.message };
  }
}

export default cloudinary;
