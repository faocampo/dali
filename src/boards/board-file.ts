export const boardAccept = '.zip,application/zip,.png,.jpg,.jpeg,image/png,image/jpeg';
export const boardFormats = 'Dalí ZIP · editable board up to 32 MB. Miro PNG or JPEG · one reference image up to 16 MB.';
export const isArchive = (file: File) => /\.zip$/i.test(file.name);
export function boardFileError(file: File) {
  const archive = isArchive(file);
  if (!archive && !/\.(png|jpe?g)$/i.test(file.name))
    return 'Choose an exported Dalí board (.zip) or export your Miro board as a PNG or JPEG image.';
  const limit = archive ? 32 : 16;
  if (!file.size || file.size > limit * 1024 * 1024)
    return 'Choose a non-empty file up to ' + limit + ' MB.';
  return '';
}
export function importedTitle(file: File) {
  const title = file.name.replace(/(?:(?:\.bs)?\.zip|\.png|\.jpe?g)$/i, '').trim() || 'Imported board';
  return Array.from(new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(title))
    .slice(0, 200).map(part => part.segment).join('');
}
