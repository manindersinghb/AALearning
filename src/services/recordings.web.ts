import { readValue, writeValue } from './database.web';
export async function keepRecording(uri: string, id: string) {
  const response = await fetch(uri);
  const blob = await response.blob();
  if (!blob.size) throw new Error('No audio was captured. Please try again.');
  await writeValue('recordings', id, blob);
  URL.revokeObjectURL(uri);
  return `idb:${id}`;
}
export async function recordingUrl(uri: string) {
  if (!uri.startsWith('idb:')) throw new Error('Unexpected recording location.');
  const blob = await readValue<Blob>('recordings', uri.slice(4));
  if (!blob) throw new Error('This recording is no longer available.');
  return URL.createObjectURL(blob);
}
export async function deleteRecordingFile(uri: string) {
  if (!uri.startsWith('idb:')) throw new Error('Unexpected recording location.');
  await writeValue('recordings', uri.slice(4), undefined, true);
}
export function releaseRecordingUrl(uri: string) { URL.revokeObjectURL(uri); }
/** Discard only a recorder-owned temporary object URL, never a retained IDB clip. */
export async function discardTemporaryRecording(uri: string) {
  if (!uri.startsWith('blob:')) throw new Error('Unexpected temporary recording location.');
  URL.revokeObjectURL(uri);
}
