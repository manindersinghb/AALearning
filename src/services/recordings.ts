import { Directory, File, Paths } from 'expo-file-system';
const directory = new Directory(Paths.document, 'practice-recordings');
export async function keepRecording(uri: string, id: string) {
  if (!/^[a-zA-Z0-9-]+$/.test(id)) throw new Error('Invalid recording identifier.');
  directory.create({ intermediates: true, idempotent: true });
  const file = new File(uri);
  const destination = new File(directory, `${id}.m4a`);
  file.copy(destination);
  try { file.delete(); } catch { /* The app cache can clean up the temporary source later. */ }
  return destination.uri;
}
export async function recordingUrl(uri: string) { return uri; }
export async function deleteRecordingFile(uri: string) {
  const file = new File(uri);
  const prefix = directory.uri.replace(/\/+$/, '') + '/';
  if (!file.uri.startsWith(prefix)) throw new Error('Unexpected recording location.');
  if (file.exists) file.delete();
}
export function releaseRecordingUrl(_uri: string) {}
