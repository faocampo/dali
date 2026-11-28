export const diagramRoles = {
  flow: ['start-end', 'action', 'decision', 'input-output', 'trapezoid', 'oval', 'pentagon', 'rounded-rectangle', 'flow-arrow'],
  sequence: ['participant', 'lifeline', 'activation', 'condition', 'section', 'call', 'return'],
  swimlanes: ['lane', 'activity', 'crossing-arrow'],
  c4: ['person', 'software-system', 'container', 'component', 'boundary', 'relationship'],
} as const;

export type DiagramFamily = keyof typeof diagramRoles;
export type DiagramRole = typeof diagramRoles[DiagramFamily][number];
export type DiagramMetadata = { family: DiagramFamily; role: DiagramRole; ownerId?: string };

const families = new Map<string, DiagramFamily>();
for (const family of Object.keys(diagramRoles) as DiagramFamily[]) {
  for (const role of diagramRoles[family]) families.set(role, family);
}

export function diagramMetadata(role: unknown, owner: unknown): DiagramMetadata | undefined {
  const family = typeof role === 'string' ? families.get(role) : undefined;
  if (!family) return;
  return { family, role: role as DiagramRole, ...(typeof owner === 'string' && owner ? { ownerId: owner } : {}) };
}

export function readDiagramMetadata(model: unknown): DiagramMetadata | undefined {
  const map = (model as { yMap?: { get(key: string): unknown } } | null)?.yMap;
  return map && diagramMetadata(map.get('daliDiagramRole'), map.get('daliDiagramOwner'));
}

export function validDiagramOwner(role: DiagramRole, parent: unknown) {
  if (role === 'section') return parent === 'condition';
  if (role === 'lifeline' || role === 'activation') return parent === 'participant' || (role === 'activation' && parent === 'lifeline');
  if (role === 'activity') return parent === 'lane';
  return ['person', 'container', 'component', 'software-system'].includes(role) && parent === 'boundary';
}

export function isDiagramConnector(role: DiagramRole) {
  return ['flow-arrow', 'call', 'return', 'crossing-arrow', 'relationship'].includes(role);
}
