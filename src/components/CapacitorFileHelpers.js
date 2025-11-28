// src/components/CapacitorFileHelpers.js
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

/**
 * Convert a Blob to base64 string (no "data:..." prefix).
 * Used on both web (before saving to native) and native flows.
 */
export const blobToBase64 = async (blob) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      // reader.result like "data:application/pdf;base64,AAAA..."
      const result = reader.result;
      const base64 = String(result).split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

/**
 * Save base64 data to device (Documents folder) and trigger Share sheet to open file.
 * fileName should include extension.
 * mimeType is optional (for clarity).
 */
export const saveAndOpen = async (base64Data, fileName, mimeType = '') => {
  try {
    // Write inside app Documents directory
    await Filesystem.writeFile({
      path: fileName,
      data: base64Data,
      directory: Directory.Documents,
      recursive: true,
    });

    // Retrieve a usable URI for sharing/opening
    const uriResult = await Filesystem.getUri({
      path: fileName,
      directory: Directory.Documents,
    });

    // Use Share plugin to let user open / save / share the file
    await Share.share({
      title: fileName,
      text: 'File exported',
      url: uriResult.uri,
      dialogTitle: 'Open file',
    });

    return { success: true, uri: uriResult.uri };
  } catch (err) {
    console.error('saveAndOpen failed', err);
    return { success: false, error: err };
  }
};
export default { blobToBase64, saveAndOpen };
