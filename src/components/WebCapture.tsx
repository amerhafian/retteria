import type { CaptureUpload } from '../capture-client';

export function previewFromUpload(upload: CaptureUpload): string {
  if (upload.kind === 'blob') return URL.createObjectURL(upload.file);
  return upload.uri;
}
