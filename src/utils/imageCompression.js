import imageCompression from "browser-image-compression";

/**
 * Browser-side upload preparation for KYC, selfie and profile images.
 *
 * Large camera images are compressed before they reach FormData so low-memory
 * mobile browsers do not have to hold and transfer the original 8-20MB file.
 */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const TARGET_MAX_MB = 1.2;
export const MAX_IMAGE_DIMENSION = 1200;

const COMPRESSIBLE_IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png"]);
const ALLOWED_UPLOAD_TYPES = new Set([...COMPRESSIBLE_IMAGE_TYPES, "application/pdf"]);
const COMPRESSED_FILES = new WeakSet();

export const UPLOAD_STAGES = {
  PREPARING: "Preparing image...",
  COMPRESSING: "Compressing image...",
  UPLOADING: "Uploading...",
  SUCCESS: "Upload successful.",
  FAILED: "Upload failed. Please try another photo.",
};

const friendlyFailure = () => new Error(UPLOAD_STAGES.FAILED);

const markCompressed = (file, degraded = false) => {
  try {
    if (!COMPRESSED_FILES.has(file)) COMPRESSED_FILES.add(file);
    Object.defineProperty(file, "__socketmonnieCompressionDegraded", {
      value: degraded,
      enumerable: false,
      configurable: true,
    });
  } catch (_) {
    // Non-extensible File objects are still usable; the WeakSet is enough.
  }
  return file;
};

export function isCompressibleImage(file) {
  return Boolean(file && COMPRESSIBLE_IMAGE_TYPES.has(String(file.type || "").toLowerCase()));
}

export function validateUploadFile(file) {
  if (!file || typeof file === "string" || typeof file.size !== "number") {
    throw new Error("Invalid file selected. Please choose an image or PDF.");
  }
  if (!file.size) {
    throw new Error("That file is empty. Please choose another photo.");
  }
  const type = String(file.type || "").toLowerCase();
  if (!ALLOWED_UPLOAD_TYPES.has(type)) {
    throw new Error("Unsupported file type. Use a JPEG, PNG, or PDF file.");
  }
  return true;
}

const compressionOptions = (maxSizeMB, initialQuality, maxWidthOrHeight = MAX_IMAGE_DIMENSION) => ({
  maxSizeMB,
  maxWidthOrHeight,
  initialQuality,
  useWebWorker: true,
  libURL: "/browser-image-compression.js",
  fileType: "image/jpeg",
  maxIteration: 8,
  preserveExif: false,
});

const toJpegFile = (compressed, original) => {
  if (compressed.type === "image/jpeg") return compressed;
  const baseName = String(original.name || "image").replace(/\.[^.]+$/, "");
  try {
    return new File([compressed], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch (_) {
    return compressed;
  }
};

/**
 * Return a file that is safe to upload.
 * - Images are resized to <=1200px and converted to JPEG at ~80% quality.
 * - PDFs pass through unchanged but are still size-checked.
 * - If compression fails, the original is used only when it already passes
 *   the 5MB backend limit.
 */
export async function prepareImageForUpload(file, onStage = () => {}, compressor = imageCompression) {
  validateUploadFile(file);

  if (!isCompressibleImage(file)) {
    if (file.size > MAX_UPLOAD_BYTES) throw friendlyFailure();
    return file;
  }

  if (COMPRESSED_FILES.has(file)) {
    if (file.size > MAX_UPLOAD_BYTES) throw friendlyFailure();
    return file;
  }

  onStage(UPLOAD_STAGES.PREPARING);
  onStage(UPLOAD_STAGES.COMPRESSING);

  let compressed = null;
  try {
    compressed = await compressor(file, compressionOptions(TARGET_MAX_MB, 0.8));
    compressed = toJpegFile(compressed, file);
  } catch (error) {
    console.error("Image compression failed:", error);
    if (file.size <= MAX_UPLOAD_BYTES) return markCompressed(file, true);
    throw friendlyFailure();
  }

  if (compressed.size > MAX_UPLOAD_BYTES) {
    try {
      compressed = await compressor(file, compressionOptions(0.8, 0.6, 1000));
      compressed = toJpegFile(compressed, file);
    } catch (error) {
      console.error("Second-pass image compression failed:", error);
    }
  }

  if (compressed.size > MAX_UPLOAD_BYTES) {
    if (file.size <= MAX_UPLOAD_BYTES) return markCompressed(file, true);
    throw friendlyFailure();
  }

  return markCompressed(compressed, false);
}

/**
 * Rebuild a FormData payload with every file entry compressed first.
 * Field names and non-file values are preserved exactly.
 */
export async function prepareUploadFormData(formData, onStage = () => {}, compressor = imageCompression) {
  if (!formData || typeof formData.forEach !== "function") {
    throw new Error("Invalid upload payload.");
  }

  const prepared = new FormData();
  for (const [key, value] of formData.entries()) {
    if (typeof File !== "undefined" && value instanceof File) {
      const safeFile = await prepareImageForUpload(value, onStage, compressor);
      prepared.append(key, safeFile, safeFile.name || "upload.jpg");
    } else {
      prepared.append(key, value);
    }
  }
  return prepared;
}
