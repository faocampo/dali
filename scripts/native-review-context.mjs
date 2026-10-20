/** Manual review must use the actual window, including OS resize and zoom. */
export function nativeReviewContextOptions(baseURL) {
  return { baseURL, viewport: null };
}
