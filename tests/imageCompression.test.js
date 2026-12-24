import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_UPLOAD_BYTES,
  UPLOAD_STAGES,
  prepareImageForUpload,
  prepareUploadFormData,
  validateUploadFile,
} from "../src/utils/imageCompression.js";

const makeFile = (bytes, name, type) =>
  new File([new Uint8Array(bytes)], name, { type, lastModified: Date.now() });

const compressorReturning = (size) => async () => makeFile(size, "compressed.jpg", "image/jpeg");

test("validateUploadFile accepts allowed image/PDF types and rejects invalid files", () => {
  assert.equal(validateUploadFile(makeFile(1024, "a.jpg", "image/jpeg")), true);
  assert.equal(validateUploadFile(makeFile(1024, "a.pdf", "application/pdf")), true);
  assert.throws(() => validateUploadFile(makeFile(1024, "a.webp", "image/webp")), /Unsupported file type/);
  assert.throws(() => validateUploadFile(makeFile(0, "empty.jpg", "image/jpeg")), /empty/i);
});

test("12MB Android camera image is compressed to a safe size using the required options", async () => {
  const original = makeFile(12 * 1024 * 1024, "camera.jpg", "image/jpeg");
  const stages = [];
  let capturedOptions = null;

  const result = await prepareImageForUpload(
    original,
    (stage) => stages.push(stage),
    async (file, options) => {
      capturedOptions = options;
      return makeFile(800 * 1024, "compressed.jpg", "image/jpeg");
    }
  );

  assert.ok(result.size <= 1.5 * 1024 * 1024);
  assert.ok(stages.includes(UPLOAD_STAGES.PREPARING));
  assert.ok(stages.includes(UPLOAD_STAGES.COMPRESSING));
  assert.equal(capturedOptions.maxWidthOrHeight, 1200);
  assert.equal(capturedOptions.fileType, "image/jpeg");
  assert.equal(capturedOptions.initialQuality, 0.8);
});

test("image already below 1MB is still passed through the compressor", async () => {
  const original = makeFile(500 * 1024, "small.png", "image/png");
  let calls = 0;

  const result = await prepareImageForUpload(original, () => {}, async () => {
    calls += 1;
    return makeFile(400 * 1024, "small.jpg", "image/jpeg");
  });

  assert.equal(calls, 1);
  assert.equal(result.type, "image/jpeg");
  assert.ok(result.size <= MAX_UPLOAD_BYTES);
});

test("compressed image over 10MB is rejected and the oversized original is not uploaded", async () => {
  const original = makeFile(12 * 1024 * 1024, "camera.jpg", "image/jpeg");

  await assert.rejects(
    () => prepareImageForUpload(original, () => {}, compressorReturning(11 * 1024 * 1024)),
    /Upload failed\. Please try another photo\./
  );
});

test("compressed image between 5MB and 10MB is accepted", async () => {
  const original = makeFile(12 * 1024 * 1024, "camera.jpg", "image/jpeg");
  const result = await prepareImageForUpload(
    original,
    () => {},
    compressorReturning(8 * 1024 * 1024)
  );
  assert.ok(result.size > 5 * 1024 * 1024);
  assert.ok(result.size <= MAX_UPLOAD_BYTES);
});

test("compression failure keeps a safe original, but rejects an oversized one", async () => {
  const smallOriginal = makeFile(2 * 1024 * 1024, "camera.jpg", "image/jpeg");
  const fallback = await prepareImageForUpload(smallOriginal, () => {}, async () => {
    throw new Error("browser ran out of memory");
  });
  assert.equal(fallback, smallOriginal);

  const largeOriginal = makeFile(12 * 1024 * 1024, "camera.jpg", "image/jpeg");
  await assert.rejects(
    () => prepareImageForUpload(largeOriginal, () => {}, async () => { throw new Error("out of memory"); }),
    /Upload failed\. Please try another photo\./
  );
});

test("PDF uploads pass through without compression but still obey the size limit", async () => {
  const pdf = makeFile(1024, "nin.pdf", "application/pdf");
  let calls = 0;
  const result = await prepareImageForUpload(pdf, () => {}, async () => { calls += 1; return pdf; });
  assert.equal(result, pdf);
  assert.equal(calls, 0);

  await assert.rejects(
    () => prepareImageForUpload(makeFile(11 * 1024 * 1024, "big.pdf", "application/pdf"), () => {}, async () => {}),
    /Upload failed\. Please try another photo\./
  );
});

test("prepareUploadFormData preserves field names and non-file values", async () => {
  const formData = new FormData();
  formData.append("documentType", "nin");
  formData.append("nin", "12345678901");
  formData.append("file", makeFile(10 * 1024 * 1024, "camera.jpg", "image/jpeg"));

  const prepared = await prepareUploadFormData(
    formData,
    () => {},
    compressorReturning(700 * 1024)
  );

  assert.equal(prepared.get("documentType"), "nin");
  assert.equal(prepared.get("nin"), "12345678901");
  const file = prepared.get("file");
  assert.equal(file.type, "image/jpeg");
  assert.ok(file.size <= MAX_UPLOAD_BYTES);
});
