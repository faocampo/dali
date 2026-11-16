export type ScreenBound = readonly [number, number, number, number];
export type ScreenGeometryNode = {
  id: string;
  bound: ScreenBound;
  children?: readonly string[];
  derived?: boolean;
};
export type ScreenGeometry = { origin: ScreenBound; descendants: ScreenGeometryNode[] };

export function validScreenBound(value: readonly number[]): value is ScreenBound {
  return value.length === 4 && value.every(Number.isFinite) && value[2]! >= 0 && value[3]! >= 0;
}

/** Capture a complete, unique closure; cycles and unloaded children deny the gesture. */
export function captureScreenGeometry(origin: ScreenBound, children: readonly string[], resolve: (id: string) => ScreenGeometryNode | undefined): ScreenGeometry | null {
  if (!validScreenBound(origin)) return null;
  const visited = new Set<string>(), visiting = new Set<string>(), descendants: ScreenGeometryNode[] = [];
  const visit = (id: string): boolean => {
    if (visiting.has(id)) return false;
    if (visited.has(id)) return true;
    const node = resolve(id);
    if (!node || node.id !== id || !validScreenBound(node.bound)) return false;
    visiting.add(id);
    for (const child of node.children ?? []) if (!visit(child)) return false;
    visiting.delete(id); visited.add(id);
    descendants.push({ ...node, bound: [...node.bound], children: node.children ? [...node.children] : undefined });
    return true;
  };
  return children.every(visit) ? { origin: [...origin], descendants } : null;
}

/** Derived groups follow their leaves; applying an absolute start delta avoids drift. */
export function resizeScreenGeometry(snapshot: ScreenGeometry, next: ScreenBound): { id: string; bound: ScreenBound }[] | null {
  if (!validScreenBound(next)) return null;
  const dx = next[0] - snapshot.origin[0], dy = next[1] - snapshot.origin[1];
  const result = snapshot.descendants.filter(node => !node.derived).map(node => ({
    id: node.id, bound: [node.bound[0] + dx, node.bound[1] + dy, node.bound[2], node.bound[3]] as ScreenBound,
  }));
  return result.every(node => validScreenBound(node.bound)) ? result : null;
}
