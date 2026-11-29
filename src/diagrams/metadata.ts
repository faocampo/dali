export const diagramRoles = {
  flow: ['start-end', 'action', 'decision', 'input-output', 'trapezoid', 'oval', 'pentagon', 'rounded-rectangle', 'flow-arrow'],
  sequence: ['participant', 'lifeline', 'activation', 'condition', 'section', 'call', 'return'],
  swimlanes: ['lane', 'activity', 'crossing-arrow'],
  c4: ['person', 'software-system', 'container', 'component', 'boundary', 'relationship'],
  uml: ['uml-class', 'uml-interface', 'uml-actor', 'uml-use-case', 'uml-association', 'uml-dependency', 'uml-composition', 'uml-attributes', 'uml-operations'],
} as const;

export type DiagramFamily = keyof typeof diagramRoles;
export type DiagramRole = typeof diagramRoles[DiagramFamily][number];
export type DiagramMetadata = { family: DiagramFamily; role: DiagramRole | 'shape'; ownerId?: string };

const families = new Map<string, DiagramFamily>();
for (const family of Object.keys(diagramRoles) as DiagramFamily[]) {
  for (const role of diagramRoles[family]) families.set(role, family);
}

export function diagramMetadata(role: unknown, owner: unknown): DiagramMetadata | undefined {
  if (role === undefined && typeof owner === 'string' && owner) return { family: 'swimlanes', role: 'shape', ownerId: owner };
  const family = typeof role === 'string' ? families.get(role) : undefined;
  if (!family) return;
  return { family, role: role as DiagramRole, ...(typeof owner === 'string' && owner ? { ownerId: owner } : {}) };
}

export function readDiagramMetadata(model: unknown): DiagramMetadata | undefined {
  const map = (model as { yMap?: { get(key: string): unknown } } | null)?.yMap;
  return map && diagramMetadata(map.get('daliDiagramRole'), map.get('daliDiagramOwner'));
}

export function canJoinLane(role: string) {
  return (role === 'shape' || families.has(role)) && !isDiagramConnector(role) &&
    !['lane', 'section', 'lifeline', 'activation', 'uml-attributes', 'uml-operations'].includes(role);
}

export function validDiagramOwner(role: string, parent: unknown) {
  if (parent === 'lane') return canJoinLane(role);
  if (role === 'uml-attributes' || role === 'uml-operations') return parent === 'uml-class';
  if (role === 'section') return parent === 'condition';
  if (role === 'lifeline' || role === 'activation') return parent === 'participant' || (role === 'activation' && parent === 'lifeline');
  return ['person', 'container', 'component', 'software-system'].includes(role) && parent === 'boundary';
}

export function isUmlCompartment(role: string) {
  return role === 'uml-attributes' || role === 'uml-operations';
}

const connectorRoles = ['flow-arrow', 'call', 'return', 'crossing-arrow', 'relationship', 'uml-association', 'uml-dependency', 'uml-composition'] as const;

export function isDiagramConnector(role?: string): role is typeof connectorRoles[number] {
  return connectorRoles.some(value => value === role);
}

/** Use the same notation in gallery previews, inserted examples and hand-drawn connections. */
export function diagramConnectorStyle(role: string) {
  return {
    strokeStyle: role === 'return' || role === 'uml-dependency' ? 'dash' : 'solid',
    ...(role === 'uml-composition' ? { frontEndpointStyle: 'Diamond' } as const : {}),
    rearEndpointStyle: role === 'uml-association' || role === 'uml-composition' ? 'None' : 'Arrow',
  } as const;
}
