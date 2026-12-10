import { Loader2, Trash2, Upload } from 'lucide-react';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const IMAGE_ACCEPT_ATTR = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';

/**
 * Validates file type (JPG, JPEG, PNG, WEBP) and size (<= 5MB).
 * Returns { valid: true } or { valid: false, error: string }.
 */
export function validateImageFile(file, maxSizeBytes = MAX_IMAGE_SIZE_BYTES) {
  if (!file) {
    return { valid: false, error: 'Please select an image file.' };
  }

  const lowerName = (file.name || '').toLowerCase();
  const hasValidExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasValidType = ALLOWED_IMAGE_TYPES.includes(file.type);

  if (!hasValidType || !hasValidExt) {
    return {
      valid: false,
      error: 'Invalid file type. Only JPG, JPEG, PNG, and WEBP images are allowed.',
    };
  }

  if (file.size > maxSizeBytes) {
    const maxMb = Math.round(maxSizeBytes / (1024 * 1024));
    return {
      valid: false,
      error: `Image size exceeds ${maxMb}MB limit. Please choose a smaller file.`,
    };
  }

  return { valid: true, error: '' };
}

export function UploadProgressBar({ progress, label = 'Uploading image...' }) {
  if (progress === null || progress === undefined) return null;

  return (
    <div className="w-full space-y-1">
      <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
        <span className="inline-flex items-center gap-1.5">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2563EB]" />
          {label}
        </span>
        <span className="font-semibold text-[#14213D]">{progress}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-[#2563EB] transition-all duration-150"
          style={{ width: `${Math.max(4, Math.min(100, progress))}%` }}
        />
      </div>
    </div>
  );
}

export function ImageActionButtons({
  inputId,
  hasImage,
  uploading = false,
  onFileSelect,
  onRemove,
  chooseLabel = 'Choose Image',
  replaceLabel = 'Replace',
  removeLabel = 'Remove',
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label
        htmlFor={inputId}
        className={`btn-secondary cursor-pointer py-1.5 px-3 text-xs ${
          uploading ? 'pointer-events-none opacity-60' : ''
        }`}
      >
        {uploading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Upload className="h-3.5 w-3.5" />
        )}
        <span>{uploading ? 'Uploading...' : hasImage ? replaceLabel : chooseLabel}</span>
      </label>
      <input
        id={inputId}
        type="file"
        accept={IMAGE_ACCEPT_ATTR}
        disabled={uploading}
        onChange={onFileSelect}
        className="sr-only"
      />
      {hasImage && onRemove && !uploading && (
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-red-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>{removeLabel}</span>
        </button>
      )}
    </div>
  );
}
