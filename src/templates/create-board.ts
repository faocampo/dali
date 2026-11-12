import * as Y from 'yjs';
import { templateAccountAuthority } from './api';
import { Text } from '@blocksuite/affine/store';
import { normalizeTextBound } from '@blocksuite/affine/gfx/text';
import type { TextElementModel } from '@blocksuite/affine/model';
import { Bound } from '@blocksuite/global/gfx';
import { ensureCanvasFonts } from '../canvas/canvas-fonts';
import { createStagingWorkspace } from '../canvas/account/board-workspace';
import { authenticatedRecoveryEpoch } from '../canvas/account/doc-source';
import { validDescriptor, type BoardDescriptor } from '../boards/BoardLibrary';
import { validateBoardTitle } from '../boards/operations';
import { getSessionState } from '../auth/session';
import { materializeTemplateObjects } from './native';
import { TemplatePendingStore, type TemplatePending } from './pending';
import type { ReviewedTemplate } from './TemplateDetail';

const pendingStore = new TemplatePendingStore();
const encode = (bytes: Uint8Array) => { let value = ''; for (const byte of bytes) value += String.fromCharCode(byte); return btoa(value); };
export const pendingTemplateBoard = (account: string) => pendingStore.read(account, 'new-board', 'library');
export function assertTemplateBoardAccount(account: string, write = false) {
  const session = getSessionState();
  if (session.phase !== 'authenticated' || session.member?.accountId !== account || session.member.expiresAt <= Date.now()) throw new Error('Account access changed. Reopen your boards.');
  if (write && (session.member.systemRole === 'viewer' || !navigator.onLine)) throw new Error('Reconnect with board creation access to create this board.');
}
async function request(account: string, epoch: string, path: string, init: RequestInit = {}, current: () => void = templateAccountAuthority(account)) {
  current(); assertTemplateBoardAccount(account);
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(path, { ...init, credentials: 'same-origin', cache: 'no-store', signal: controller.signal,
      headers: { 'Content-Type': 'application/json', 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': epoch, ...init.headers } });
    current(); assertTemplateBoardAccount(account);
    if (!response.ok) throw new Error('Board creation could not be confirmed. Check status before trying again.');
    return response;
  } finally { clearTimeout(timer); }
}
export async function checkTemplateBoard(account: string): Promise<BoardDescriptor | undefined> {
  const current = templateAccountAuthority(account); current();
  const saved = await pendingTemplateBoard(account); current(); if (!saved) return;
  const response = await request(account, saved.epoch, '/api/templates/boards/reconcile', { method: 'POST', body: JSON.stringify({ operationId: saved.operationId, epoch: saved.epoch, templateId: saved.sourceBoardId, templateRevision: saved.sourceRevision, digest: saved.digest }) }, current);
  const result = await response.json() as { status: string; result?: BoardDescriptor & { acknowledged?: boolean; operationId?: string; code?: string } };
  current();
  if (result.status === 'completed' && result.result?.acknowledged === false && result.result.operationId === saved.operationId && ['TEMPLATE_NOT_APPLIED', 'TEMPLATE_STAGE_EXPIRED'].includes(result.result.code ?? '')) { await pendingStore.resolve(saved); current(); return; }
  assertTemplateBoardAccount(account);
  if (result.status === 'completed' && result.result && validDescriptor(result.result, account) && result.result.recoveryEpoch === saved.epoch) {
    await pendingStore.resolve(saved); current(); return result.result;
  }
  throw new Error('This board creation is still unconfirmed. Check status again.');
}
export async function createTemplateBoard(account: string, reviewed: ReviewedTemplate, draft: string): Promise<BoardDescriptor> {
  const current = templateAccountAuthority(account); current(); assertTemplateBoardAccount(account, true);
  if (!draft.trim()) throw new Error('Use a board name from 1 to 200 characters.');
  const title = validateBoardTitle(draft, reviewed.name);
  const epoch = await authenticatedRecoveryEpoch(account); current(); assertTemplateBoardAccount(account, true);
  const operationId = crypto.randomUUID();
  const manifest = reviewed.envelope.assets.map(asset => asset.key);
  const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([title, manifest, reviewed.id, reviewed.revision, reviewed.digest, epoch]))))].map(byte => byte.toString(16).padStart(2, '0')).join('');
  current(); assertTemplateBoardAccount(account, true);
  const template = { templateId: reviewed.id, templateRevision: reviewed.revision, sourceDigest: reviewed.digest, digest };
  const saved: TemplatePending = { version: 1, accountId: account, operationId, kind: 'new-board', targetId: 'library', epoch,
    sourceBoardId: reviewed.id, sourceRevision: reviewed.revision, digest };
  if (!await pendingStore.claim(saved)) throw new Error('Check the original board creation before creating another board.');
  current(); assertTemplateBoardAccount(account, true);
  const reserved = await (await request(account, epoch, '/api/imports', { method: 'POST', body: JSON.stringify({ operationId, title, manifest, template }) }, current)).json() as { status: string; result: BoardDescriptor };
  current();
  if (reserved.status !== 'staging' || !validDescriptor(reserved.result, account) || reserved.result.recoveryEpoch !== epoch) throw new Error('The board reservation could not be confirmed. Check status.');
  const workspace = createStagingWorkspace({ descriptor: reserved.result, accountId: account, generation: 0 });
  try {
    const store = workspace.createDoc().getStore(); store.load();
    const page = store.addBlock('affine:page', { title: new Text(title) });
    store.addBlock('affine:surface', {}, page);
    const ids = materializeTemplateObjects(store, structuredClone(reviewed.envelope));
    await ensureCanvasFonts(); current();
    const surface = store.getBlocksByFlavour('affine:surface')[0]!.model as unknown as { getElementById(id: string): TextElementModel };
    // The canvas's initial text-fit pass belongs to the published baseline.
    for (const [index, object] of reviewed.envelope.objects.entries()) if (object.kind === 'text') {
      const model = surface.getElementById(ids[index]!);
      const bound = normalizeTextBound({ yText: model.text, fontFamily: model.fontFamily, fontSize: model.fontSize, fontWeight: model.fontWeight, fontStyle: model.fontStyle, hasMaxWidth: model.hasMaxWidth }, Bound.deserialize(model.xywh), model.hasMaxWidth);
      if (Math.abs(bound.h - model.h) > 1 || (!model.hasMaxWidth && Math.abs(bound.w - model.w) > 1)) model.xywh = bound.serialize();
    }
    store.resetHistory();
    const root = encode(Y.encodeStateAsUpdate(workspace.doc)), content = encode(Y.encodeStateAsUpdate(store.spaceDoc));
    await request(account, epoch, `/api/imports/${operationId}/document`, { method: 'PUT', body: JSON.stringify({ root, content, manifest, templateIds: ids }) }, current);
    for (const asset of reviewed.envelope.assets) await request(account, epoch, `/api/imports/${operationId}/blobs/${encodeURIComponent(asset.key)}`, { method: 'PUT', headers: { 'Content-Type': asset.mime }, body: new Blob([new Uint8Array(asset.bytes)], { type: asset.mime }) }, current);
    current(); assertTemplateBoardAccount(account, true);
    const completed = await (await request(account, epoch, `/api/imports/${operationId}/commit`, { method: 'POST', body: '{}' }, current)).json() as BoardDescriptor;
    current();
    if (!validDescriptor(completed, account) || completed.summary.id !== reserved.result.summary.id || completed.recoveryEpoch !== epoch) throw new Error('The completed board could not be confirmed. Check status.');
    await pendingStore.resolve(saved); current(); return completed;
  } finally { workspace.dispose(); }
}
