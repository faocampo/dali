import { expect, test } from 'vitest';
import { boardFileError, importedTitle, isArchive } from './board-file';

const file = (name: string, size = 1) => ({ name, size }) as File;
test('board format names and size limits match the two conversion routes', () => {
  for (const ext of ['png','JPEG','jpg','ZIP','bs.zip']) {
    const item = file('Workshop.v2.' + ext);
    const limit = (ext.toLowerCase().endsWith('zip') ? 32 : 16) * 1024 * 1024;
    expect(importedTitle(item)).toBe('Workshop.v2');
    expect(isArchive(item)).toBe(limit === 32 * 1024 * 1024);
    expect(boardFileError(file(item.name, limit))).toBe('');
    expect(boardFileError(file(item.name, limit + 1))).toContain('up to');
    expect(boardFileError(file(item.name, 0))).toContain('non-empty');
  }
});
test('unsupported exports explain the alternative and titles respect grapheme boundaries', () => {
  for (const ext of ['rtb','csv','pdf','svg','png.exe'])
    expect(boardFileError(file('Export.' + ext))).toContain('PNG or JPEG');
  expect(importedTitle(file('.jpg'))).toBe('Imported board');
  expect(importedTitle(file('👩‍🎨'.repeat(201) + '.jpg'))).toBe('👩‍🎨'.repeat(200));
});
