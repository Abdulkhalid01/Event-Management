import Organization from '../models/Organization.js';
import Event from '../models/Event.js';
import { uploadBufferToCloudinary, deleteFromCloudinary } from '../config/cloudinary.js';

/**
 * Uploads an image buffer to Cloudinary under the specified EventHub folder.
 */
export async function uploadImageBuffer(buffer, folder = 'eventhub/events') {
  return uploadBufferToCloudinary(buffer, { folder });
}

/**
 * Checks whether any Organization or Event in MongoDB still references a Cloudinary publicId.
 */
export async function isPublicIdReferenced(publicId) {
  if (!publicId) return false;

  const [orgMatch, eventMatch] = await Promise.all([
    Organization.exists({
      $or: [{ logoPublicId: publicId }, { 'logo.publicId': publicId }],
    }),
    Event.exists({
      $or: [
        { bannerPublicId: publicId },
        { logoPublicId: publicId },
        { 'landingPageConfig.bannerPublicId': publicId },
        { 'landingPageConfig.sections.publicId': publicId },
        { 'images.publicId': publicId },
      ],
    }),
  ]);

  return Boolean(orgMatch || eventMatch);
}

/**
 * Deletes a Cloudinary asset ONLY if no remaining MongoDB record references its publicId.
 * Call this AFTER the MongoDB document update or deletion has succeeded.
 */
export async function safeDeleteCloudinaryAsset(publicId) {
  if (!publicId || typeof publicId !== 'string') return { skipped: true };

  const stillInUse = await isPublicIdReferenced(publicId);
  if (stillInUse) {
    return { skipped: true, reason: 'Asset still referenced by another record.' };
  }

  return deleteFromCloudinary(publicId);
}

/**
 * Verifies whether the given organization owns the Cloudinary publicId across its org profile or events.
 */
export async function organizationOwnsPublicId(organizationId, publicId) {
  if (!organizationId || !publicId) return false;

  const [orgMatch, eventMatch] = await Promise.all([
    Organization.exists({
      _id: organizationId,
      $or: [{ logoPublicId: publicId }, { 'logo.publicId': publicId }],
    }),
    Event.exists({
      organizationId,
      $or: [
        { bannerPublicId: publicId },
        { logoPublicId: publicId },
        { 'landingPageConfig.bannerPublicId': publicId },
        { 'landingPageConfig.sections.publicId': publicId },
        { 'images.publicId': publicId },
      ],
    }),
  ]);

  return Boolean(orgMatch || eventMatch);
}
