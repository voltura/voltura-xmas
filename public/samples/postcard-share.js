export function canSharePostcard(file) {
  try {
    return typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] }) === true;
  } catch {
    return false;
  }
}

export async function sharePostcard(file) {
  if (!canSharePostcard(file)) return 'save';
  try {
    // Call the native sheet in the click handler's activation window.
    await navigator.share({ files: [file] });
    return 'shared';
  } catch (error) {
    return error?.name === 'AbortError' ? 'cancelled' : 'save';
  }
}
