// src/components/CapacitorFileHelpers.js
// Helper utilities for saving blobs/base64 and invoking Android "Share / Open" using Capacitor.
//
// Works with @capacitor/filesystem and @capacitor/share
// NOTE: If your Capacitor version uses slightly different Directory names, see notes below.

import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';
import { Toast } from '@capacitor/toast';

// convert a Blob to a base64 string (no "data:*" prefix)
export async function blobToBase64(blob) {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = (e) => reject(e);
    reader.onload = () => {
      const dataUrl = reader.result; // "data:application/pdf;base64,...."
      // strip prefix
      const base64 = String(dataUrl).split(',')[1];
      resolve(base64);
    };
    reader.readAsDataURL(blob);
  });
}

// convert a dataUrl (data:...) to base64 (strip prefix)
export function dataUrlToBase64(dataUrl) {
  if (!dataUrl) return null;
  return dataUrl.split(',')[1];
}

// Check if running natively (capacitor mobile) vs browser
export function isNativePlatform() {
  // Capacitor.getPlatform() returns 'ios'|'android'|'web'
  try {
    const p = Capacitor.getPlatform ? Capacitor.getPlatform() : (Capacitor.platform || 'web');
    return p !== 'web';
  } catch (e) {
    return false;
  }
}

// request storage permission (Android)
// Note: Capacitor Filesystem exposes checkPermissions/requestPermissions
export async function requestStoragePermission() {
  try {
    // checkPermissions returns an object of permission keys
    const perms = await Filesystem.checkPermissions();
    // different Capacitor versions use different keys; handle both
    // prefer 'publicStorage' (Android-specific), fallback to 'read'/'write'
    if (perms.publicStorage === 'granted' || perms.publicStorage === 'granted') {
      return true;
    }
    // request
    await Filesystem.requestPermissions();
    const after = await Filesystem.checkPermissions();
    // test again
    if (after.publicStorage === 'granted' || after.read === 'granted') {
      return true;
    }
  } catch (err) {
    console.warn('requestStoragePermission failed', err);
  }
  return false;
}

/*
  saveAndOpen(base64Data, filename, mime)
  - base64Data: base64 string WITHOUT data: prefix
  - filename: string, e.g. "quotation_123.pdf"
  - mime: MIME type, e.g. 'application/pdf' or Excel mime
*/
export async function saveAndOpen(base64Data, filename, mime = 'application/octet-stream') {
  // If not native, throw so caller can fallback to browser download
  if (!isNativePlatform()) {
    throw new Error('Not native platform');
  }

  // Target path: we write to the app's external files area. For user-accessible Download folder,
  // using Directory.External (or Directory.ExternalStorage depending on Capacitor version) with path 'Download/...' works on many Android installs.
  // If that fails on some devices, we fall back to writing to cache and then sharing.

  // Primary attempt: write into external Download folder
  const tryPaths = [
    { directory: Directory.External, subpath: `Download/${filename}` }, // preferred
    { directory: Directory.Documents, subpath: filename },               // fallback (may be private)
    { directory: Directory.Cache, subpath: filename },                   // last-resort
  ];

  let wrotePath = null;
  let writeResult = null;

  for (const p of tryPaths) {
    try {
      // write file (data is base64 string)
      writeResult = await Filesystem.writeFile({
        path: p.subpath,
        data: base64Data,
        directory: p.directory,
        recursive: true,
      });
      // getUri to create a shareable path
      const uriRes = await Filesystem.getUri({ path: p.subpath, directory: p.directory });
      wrotePath = uriRes && (uriRes.uri || uriRes.path || uriRes.nativeURL);
      // Break on success
      if (wrotePath) break;
    } catch (err) {
      // try next
      // console.debug('write failed for', p, err);
    }
  }

  // If we couldn't write a file, throw
  if (!wrotePath) {
    throw new Error('Failed to write file to device storage');
  }

  // On Android the Filesystem.getUri result typically starts with "file://"
  // Use Share plugin to present the file or open in another app
  try {
    await Share.share({
      title: filename,
      text: filename,
      url: wrotePath, // should be file://... or content://...
    });
    // try to show a toast to inform user
    try {
      Toast.show({ text: 'File saved and share dialog opened.' });
    } catch (_) {}
    return { success: true, path: wrotePath };
  } catch (shareErr) {
    // If share fails, still return path
    console.warn('Share failed, but file written at', wrotePath, shareErr);
    return { success: false, path: wrotePath, error: shareErr };
  }
}

