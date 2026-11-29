import { canJoinLane, diagramMetadata, isDiagramConnector, isUmlCompartment } from './metadata.js';
import { laneAtPoint } from './lane-geometry.js';

/** Pure graph planning. All validation and authority targets are known before a native write. */
export type DiagramObject = {
  id: string; family: string; role: string; ownerId?: string;
  label: string; displayName: string; selected: boolean;
  x: number; y: number; w: number; h: number; rotate?: number;
  sourceId?: string; targetId?: string; connector: boolean; external?: boolean; nativeParent?: string;
};
export type DiagramEdit =
  | { type: 'rename'; id: string; label: string; expectedLabel: string }
  | { type: 'connect'; sourceId: string; targetId: string; role: string; label: string }
  | { type: 'retarget'; id: string; sourceId: string; targetId: string }
  | { type: 'add-section'; id: string; label: string }
  | { type: 'add-lane'; id: string; label: string; below?: boolean }
  | { type: 'remove-section'; id: string }
  | { type: 'delete'; id: string; alsoDelete?: string[] }
  | { type: 'move-lane'; id: string; direction: -1 | 1 }
  | { type: 'remove-lane'; id: string; destination: string | null; expected: string; alsoDelete?: string[] }
  | { type: 'assign-lane'; id: string; laneId: string | null }
  | { type: 'move'; id: string; dx: number; dy: number; alsoMove?: string[] };
export type DiagramPatch = {
  id: string; bounds?: [number, number, number, number]; owner?: string | null; label?: string;
  endpoints?: [string, string];
};
export type DiagramAddition = {
  role: string; family: string; label: string; bounds: [number, number, number, number];
  owner?: string; endpoints?: [string, string]; prototype?: string;
};
export const changedDiagramItem = 'This item changed while you were editing. Review it and apply your change again.';
export const changedDiagramLane = 'This lane or its destination changed. Review the activities and choose again.';
const missing = 'This target is no longer available. Choose another target.';
const byPosition = (a: DiagramObject, b: DiagramObject) => a.y - b.y || a.x - b.x || a.id.localeCompare(b.id);
const signature = (n: DiagramObject) => [n.id, n.role, n.ownerId, n.nativeParent, n.x, n.y, n.w, n.h, n.rotate ?? 0, n.label, n.sourceId, n.targetId];
export function laneSnapshot(rows: DiagramObject[], id: string, alsoDelete: string[] = []) {
  return JSON.stringify(rows.filter(n => n.id === id || n.ownerId === id || alsoDelete.includes(n.id) || alsoDelete.includes(n.ownerId ?? '')).sort(byPosition).map(signature));
}
export function laneUnderActivity(rows: DiagramObject[], activity: DiagramObject, dx: number, dy: number) {
  const cx = activity.x + dx + activity.w / 2, cy = activity.y + dy + activity.h / 2;
  return laneAtPoint(rows.filter(n => n.role === 'lane'), cx, cy);
}
export function planDiagramEdit(rows: DiagramObject[], cmd: DiagramEdit) {
  const indexed = new Map(rows.map(n => [n.id, n]));
  const targets = new Set<string>(), patches: DiagramPatch[] = [], removed = new Set<string>(), additions: DiagramAddition[] = [];
  const get = (id: string, role?: string) => {
    const n = indexed.get(id);
    if (!n || (role && n.role !== role)) throw new Error(missing);
    targets.add(id);
    return n;
  };
  const patch = (id: string, changes: Omit<DiagramPatch, 'id'>) => { get(id); patches.push({ id, ...changes }); };
  const owned = (id: string) => rows.filter(n => n.ownerId === id).sort(byPosition);
  const grouped = (id: string) => rows.filter(n => n.nativeParent === id);
  const move = (n: DiagramObject, dx: number, dy: number) => {
    patch(n.id, { bounds: [n.x + dx, n.y + dy, n.w, n.h] });
  };
  const moveTree = (root: DiagramObject, dx: number, dy: number, visited = new Set<string>()) => {
    if (visited.has(root.id)) return;
    visited.add(root.id);
    // Attached arrows follow their endpoints. Native group bounds follow their children.
    if (!(root.connector && (root.sourceId || root.targetId)) && root.role !== 'group' && root.role !== 'mindmap') move(root, dx, dy);
    else get(root.id);
    for (const child of [...owned(root.id), ...grouped(root.id)]) moveTree(child, dx, dy, visited);
  };
  const erase = (id: string) => { get(id); removed.add(id); };
  const sections = (condition: DiagramObject) => owned(condition.id).filter(n => n.role === 'section');
  const removeTree = (root: DiagramObject) => {
    if (removed.has(root.id)) return;
    if (root.role === 'lane' && owned(root.id).length) throw new Error('Choose where to keep the activities before removing this lane.');
    erase(root.id);
    for (const child of owned(root.id)) {
      if (root.role === 'boundary') patch(child.id, { owner: null });
      else removeTree(child);
    }
    if (root.role === 'group' || root.role === 'mindmap') for (const child of grouped(root.id)) removeTree(child);
  };
  const text = (label: string) => { if (!label.trim()) throw new Error('Enter a name before saving.'); return label.trim(); };
  const requireObject = (n: DiagramObject) => { if (n.external) throw new Error(missing); return n; };
  if (cmd.type === 'connect' || cmd.type === 'retarget') {
    const source = requireObject(get(cmd.sourceId)), target = requireObject(get(cmd.targetId));
    if (source.id === target.id || source.connector || target.connector) throw new Error('Choose two different symbols.');
    if (cmd.type === 'connect') {
      const meta = diagramMetadata(cmd.role, undefined);
      if (!meta || !isDiagramConnector(meta.role)) throw new Error('Choose a connector type.');
      additions.push({ role: cmd.role, family: meta.family, label: cmd.label,
        bounds: [0, 0, 1, 1], endpoints: [source.id, target.id] });
    } else {
      const line = requireObject(get(cmd.id));
      if (!line.connector) throw new Error('Select a connector to reattach.');
      if (line.sourceId) get(line.sourceId);
      if (line.targetId) get(line.targetId);
      patch(line.id, { endpoints: [source.id, target.id] });
    }
  } else {
    const n = cmd.type === 'move' || cmd.type === 'delete' ? get(cmd.id) : requireObject(get(cmd.id));
    switch (cmd.type) {
      case 'rename':
        if (n.label !== cmd.expectedLabel) throw new Error(changedDiagramItem);
        patch(n.id, { label: text(cmd.label) });
        break;
      case 'move': {
        if (!Number.isFinite(cmd.dx) || !Number.isFinite(cmd.dy) || (n.connector && !cmd.alsoMove?.length)) throw new Error('Choose a movable symbol.');
        const moving = new Set<string>();
        const roots = [n, ...(cmd.alsoMove ?? []).map(id => get(id))];
        for (const root of roots) {
          const classifier = isUmlCompartment(root.role) && root.ownerId ? get(root.ownerId, 'uml-class') : root;
          moveTree(classifier, cmd.dx, cmd.dy, moving);
        }
        const projected = rows.map(row => moving.has(row.id) && row.role === 'lane' ? {...row, x:row.x+cmd.dx, y:row.y+cmd.dy} : row);
        for (const item of roots) if (canJoinLane(item.role) && !item.nativeParent && !moving.has(item.ownerId ?? '') &&
          (!item.ownerId || indexed.get(item.ownerId)?.role === 'lane')) {
          const dest = laneUnderActivity(projected, item, cmd.dx, cmd.dy);
          if (item.ownerId !== dest?.id) {
            if (item.ownerId) get(item.ownerId);
            if (dest) get(dest.id);
            patch(item.id, { owner: dest?.id ?? null });
          }
        }
        break;
      }
      case 'assign-lane': {
        get(n.id, 'activity');
        if (n.ownerId) get(n.ownerId, 'lane');
        const dest = cmd.laneId ? get(cmd.laneId, 'lane') : null;
        if (dest && dest.id !== n.ownerId) {
          const previous = n.ownerId ? get(n.ownerId) : null;
          const x = previous ? n.x - previous.x : (dest.w - n.w) / 2;
          const y = previous ? n.y - previous.y : (dest.h - n.h) / 2;
          move(n, dest.x + Math.max(0, Math.min(x, dest.w - n.w)) - n.x, dest.y + Math.max(0, Math.min(y, dest.h - n.h)) - n.y);
        }
        patch(n.id, { owner: dest?.id ?? null });
        break;
      }
      case 'add-section': {
        get(n.id, 'condition');
        const current = sections(n), last = current.at(-1), first = current[0];
        const h = last?.h ?? 30, x = first?.x ?? n.x, w = first?.w ?? n.w;
        const y = n.y + n.h;
        const height = last && first && current.length > 1 ? Math.max(h + 12, (last.y - first.y) / (current.length - 1)) : Math.max(h + 12, n.h / (current.length || 1));
        patch(n.id, { bounds: [n.x, n.y, n.w, n.h + height] });
        additions.push({ role: 'section', family: n.family, owner: n.id, label: text(cmd.label), bounds: [x, y, w, h], prototype: last?.id });
        if (last) get(last.id);
        break;
      }
      case 'add-lane': {
        get(n.id, 'lane');
        if (cmd.below) {
          const gap = 4;
          const y = n.y + n.h + gap;
          let nextTop = y + n.h + gap;
          const following = rows.filter(row => row.role === 'lane' && row.y > n.y &&
            row.x < n.x + n.w && row.x + row.w > n.x).sort(byPosition);
          for (const row of following) {
            if (row.y >= nextTop) break;
            moveTree(row, 0, nextTop - row.y);
            nextTop += row.h + gap;
          }
          additions.push({ role: 'lane', family: n.family, label: text(cmd.label), bounds: [n.x, y, n.w, n.h], prototype: n.id });
          break;
        }
        // Append below the existing lanes in this column, keeping other work in place.
        const last = rows.filter(o => o.role === 'lane' && o.x < n.x + n.w && o.x + o.w > n.x).sort(byPosition).at(-1) ?? n;
        get(last.id);
        additions.push({ role: 'lane', family: n.family, label: text(cmd.label), bounds: [n.x, last.y + last.h + 12, n.w, n.h], prototype: n.id });
        break;
      }
      case 'remove-section': {
        get(n.id, 'section');
        const parent = get(n.ownerId ?? '', 'condition');
        if (sections(parent).length < 2) throw new Error('Keep at least one section in this frame.');
        erase(n.id);
        break;
      }
      case 'move-lane': {
        get(n.id, 'lane');
        const lanes = rows.filter(o => o.role === 'lane').sort(byPosition);
        const other = lanes[lanes.indexOf(n) + cmd.direction];
        if (!other) throw new Error('This lane is already at the edge.');
        const upper = cmd.direction < 0 ? other : n, lower = cmd.direction < 0 ? n : other;
        const gap = Math.max(0, lower.y - (upper.y + upper.h));
        moveTree(lower, 0, upper.y - lower.y);
        moveTree(upper, 0, lower.h + gap);
        break;
      }
      case 'remove-lane': {
        get(n.id, 'lane');
        if (laneSnapshot(rows, n.id, cmd.alsoDelete) !== cmd.expected) throw new Error(changedDiagramLane);
        if (cmd.destination && indexed.get(cmd.destination)?.role !== 'lane') throw new Error(changedDiagramLane);
        const dest = cmd.destination ? get(cmd.destination, 'lane') : null;
        if (dest && (dest.id === n.id || cmd.alsoDelete?.includes(dest.id))) throw new Error('Choose another lane.');
        for (const child of owned(n.id)) {
          if (dest) moveTree(child, dest.x - n.x, dest.y - n.y);
          patch(child.id, { owner: dest?.id ?? null });
        }
        erase(n.id);
        for (const id of cmd.alsoDelete ?? []) removeTree(get(id));
        break;
      }
      case 'delete': {
        removeTree(n);
        for (const id of cmd.alsoDelete ?? []) removeTree(get(id));
        break;
      }
    }
  }
  for (const id of removed) {
    const row = indexed.get(id)!;
    if (row.role === 'section' && row.ownerId && !removed.has(row.ownerId)) {
      const condition = get(row.ownerId, 'condition');
      if (sections(condition).every(section => removed.has(section.id))) throw new Error('Keep at least one section in this frame.');
    }
  }
  const edited = new Set(patches.map(patch => patch.id));
  for (const line of rows) if (line.connector) {
    if (removed.has(line.sourceId ?? '') || removed.has(line.targetId ?? '')) erase(line.id);
    if (removed.has(line.id) || edited.has(line.sourceId ?? '') || edited.has(line.targetId ?? '')) {
      get(line.id);
      if (line.sourceId && indexed.has(line.sourceId)) get(line.sourceId);
      if (line.targetId && indexed.has(line.targetId)) get(line.targetId);
    }
  }
  const ids = [...targets].sort();
  // Fingerprint the affected closure so a reservation delay cannot redirect a stale edit.
  const stamp = JSON.stringify([ids.map(id => signature(indexed.get(id)!)), patches, [...removed].sort(), additions]);
  return { ids, patches, removed: [...removed], additions, stamp };
}
