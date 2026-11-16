import { mockupEnvelope } from "../mockups/catalog.js";
import type { TemplateEnvelope, TemplateObject } from "./types.js";
export type LegacyTemplateId = 'blank' | 'brainstorm' | 'mood-board' | 'storyboard';

type TemplateText = {
  kind: 'text';
  xywh: [number, number, number, number];
  text: string;
  fontSize: number;
  weight?: string;
};

type TemplateShape = {
  kind: 'shape';
  xywh: [number, number, number, number];
  text: string;
  shape?: string;
  fill: string;
};

type TemplateSticky = {
  kind: 'sticky';
  xywh: [number, number, number, number];
  text: string;
  colour: string;
};

export type TemplatePrimitive = TemplateText | TemplateShape | TemplateSticky;

export type BoardTemplate = {
  id: string;
  name: string;
  boardTitle: string;
  description: string;
  primitives: readonly TemplatePrimitive[];
};

const heading = (text: string): TemplateText => ({
  kind: 'text',
  xywh: [80, 55, 800, 64],
  text,
  fontSize: 42,
  weight: "600",
});

export const LEGACY_TEMPLATES: readonly BoardTemplate[] = [
  {
    id: 'blank',
    name: 'Blank',
    boardTitle: 'Untitled board',
    description: 'Start with an empty infinite canvas.',
    primitives: [],
  },
  {
    id: 'brainstorm',
    name: 'Brainstorm',
    boardTitle: 'Brainstorm',
    description: 'A central idea with four independent prompts.',
    primitives: [
      heading('Brainstorm'),
      {
        kind: 'shape',
        xywh: [365, 245, 230, 130],
        text: 'Big idea',
        shape: "ellipse",
        fill: 'Yellow',
      },
      { kind: 'sticky', xywh: [90, 160, 220, 180], text: 'What do we know?', colour: 'Blue' },
      { kind: 'sticky', xywh: [650, 160, 220, 180], text: 'What could change?', colour: 'Green' },
      { kind: 'sticky', xywh: [90, 400, 220, 180], text: 'Questions', colour: 'Purple' },
      { kind: 'sticky', xywh: [650, 400, 220, 180], text: 'Next ideas', colour: 'Yellow' },
    ],
  },
  {
    id: 'mood-board',
    name: 'Mood Board',
    boardTitle: 'Mood Board',
    description: 'A loose visual field for references, colours, and notes.',
    primitives: [
      heading('Mood Board'),
      { kind: 'shape', xywh: [80, 155, 300, 200], text: 'Drop image', fill: 'Blue' },
      { kind: 'shape', xywh: [410, 155, 210, 200], text: 'Drop image', fill: 'Purple' },
      { kind: 'shape', xywh: [650, 155, 230, 200], text: 'Drop image', fill: 'Green' },
      { kind: 'shape', xywh: [80, 395, 540, 145], text: 'Colour / texture', fill: 'Orange' },
      { kind: 'sticky', xywh: [650, 395, 230, 145], text: 'Mood and references', colour: 'Yellow' },
    ],
  },
  {
    id: 'storyboard',
    name: 'Storyboard',
    boardTitle: 'Storyboard',
    description: 'Three editable visual panels with freeform notes.',
    primitives: [
      heading('Storyboard'),
      { kind: 'shape', xywh: [70, 155, 250, 220], text: 'Add visual', fill: 'White' },
      { kind: 'shape', xywh: [355, 155, 250, 220], text: 'Add visual', fill: 'White' },
      { kind: 'shape', xywh: [640, 155, 250, 220], text: 'Add visual', fill: 'White' },
      { kind: 'sticky', xywh: [70, 405, 250, 145], text: 'Notes', colour: 'Yellow' },
      { kind: 'sticky', xywh: [355, 405, 250, 145], text: 'Notes', colour: 'Yellow' },
      { kind: 'sticky', xywh: [640, 405, 250, 145], text: 'Notes', colour: 'Yellow' },
    ],
  },
] as const;

const exercise = (id: string, name: string, description: string, sections: readonly (readonly [string, string, string])[]): BoardTemplate => ({
  id, name, boardTitle: name, description,
  primitives: [heading(name),
    { kind: 'text', xywh: [80, 125, 1600, 60], text: description, fontSize: 20 },
    ...sections.flatMap(([label, instruction, example], index): TemplatePrimitive[] => {
      const x = 80 + index * 320;
      return [
        { kind: 'shape', xywh: [x, 220, 280, 80], text: label, fill: 'Purple' },
        { kind: 'text', xywh: [x, 320, 280, 110], text: instruction, fontSize: 20 },
        { kind: 'sticky', xywh: [x, 460, 280, 200], text: `Example: ${example}`, colour: 'Yellow' },
      ];
    }),
  ],
});

export const EXERCISE_TEMPLATES: readonly BoardTemplate[] = [
  exercise('customer-roles', 'Customer roles', 'Describe one role, then explore what helps them succeed.', [
    ['Role', 'Who uses or supports the product?', 'Workspace coordinator'],
    ['Goals', 'What outcome matters to this person?', 'Prepare weekly review'],
    ['Activities', 'Describe the work they do today.', 'Gather updates from the team'],
    ['Needs', 'What would make the work easier?', 'A clear next action'],
    ['Context', 'Where and when does this work happen?', 'Before the weekly planning session'],
  ]),
  exercise('pmf', 'PMF: pains and gains', 'Connect customer jobs to proposed value. Record evidence separately.', [
    ['Customer jobs', 'What is the customer trying to accomplish?', 'Find the next action'],
    ['Pains', 'What makes that job difficult?', 'Repeated setup'],
    ['Gains', 'What improvement would matter?', 'Faster handoff'],
    ['Proposed value', 'Describe a possible response.', 'A reusable starting point'],
    ['Evidence', 'Record what you actually observed.', 'Three interviews mention repeated setup'],
  ]),
  exercise('assumptions', 'Assumptions and findings', 'Make a hypothesis explicit, test it, and record what you learned.', [
    ['Assumption', 'State a hypothesis to investigate.', 'Hypothesis: new members need a checklist'],
    ['Test / question', 'Choose a way to learn.', 'Interview three volunteers'],
    ['Finding', 'Separate observed evidence from interpretation.', 'Evidence: two volunteers missed the first step'],
    ['Next step', 'Decide what to try next.', 'Test a short welcome checklist'],
  ]),
  exercise('design-sprint', 'Design sprint', 'Move through five stages. Keep questions and observations editable.', [
    ['Understand', 'Explore the people and problem.', 'Choose a first-use problem'],
    ['Define', 'Choose a focused question.', 'How might we clarify the first action?'],
    ['Sketch', 'Explore more than one approach.', 'Sketch two approaches'],
    ['Decide', 'Choose an approach to prototype.', 'Compare the two sketches'],
    ['Test', 'Observe people trying the idea.', 'Ask three volunteers to try the prototype'],
  ]),
  exercise('roadmap', 'Roadmap', 'Arrange goals, features, releases and statuses. Move cards as priorities change.', [
    ['Now', 'Describe the current focus.', 'Goal: easier setup\nFeature: checklist\nRelease: first pilot\nStatus: exploring'],
    ['Next', 'Describe a possible next focus.', 'Goal: clearer handoffs\nFeature: review notes\nRelease: next pilot\nStatus: proposed'],
    ['Later', 'Keep future possibilities visible.', 'Goal: shared learning\nFeature: idea library\nRelease: future trial\nStatus: idea'],
  ]),
];

export const BUILTIN_TEMPLATES: readonly BoardTemplate[] = [...LEGACY_TEMPLATES, ...EXERCISE_TEMPLATES];
const fills: Record<string, string> = { Purple: '#eee8ff', Blue: '#d9ecff', Green: '#def3df', Yellow: '#fff3b0', Orange: '#ffe1bf', White: '#ffffff' };

/** Pure canonical source shared by browser preparation and server admission. */
export function builtinEnvelope(id: string): TemplateEnvelope | undefined {
  if (id.startsWith('mockup-')) return mockupEnvelope(id);
  const template = BUILTIN_TEMPLATES.find(item => item.id === id);
  if (!template || !template.primitives.length) return;
  const objects: TemplateObject[] = [];
  template.primitives.forEach((primitive, index) => {
    const key = `object-${index}`;
    const props = { xywh: JSON.stringify(primitive.xywh), text: [{ insert: primitive.text }] };
    if (primitive.kind === 'text') objects.push({ id: key, kind: 'text', props: { ...props, fontSize: primitive.fontSize, fontWeight: primitive.weight ?? '400' } });
    else objects.push({ id: key, kind: 'shape', props: { ...props, shapeType: primitive.kind === 'shape' ? primitive.shape ?? 'rect' : 'rect', shapeStyle: 'General', filled: true, fillColor: fills[primitive.kind === 'shape' ? primitive.fill : primitive.colour], strokeColor: '#6b6179', fontSize: 24, radius: 0.08 } });
  });
  if (id === 'design-sprint') for (let index = 0; index < 5; index++) objects.push({ id: `stage-${index}`, kind: 'affine:frame', props: { xywh: JSON.stringify([64 + index * 320, 200, 312, 484]), title: [{ insert: ['Understand', 'Define', 'Sketch', 'Decide', 'Test'][index] }], childElementIds: Object.fromEntries([2 + index * 3, 3 + index * 3, 4 + index * 3].map(n => [`object-${n}`, true])) } });
  if (id === 'roadmap') {
    // Each card and status symbol is an ordinary editable native shape.
    for (let column = 0; column < 3; column++) {
      const note = objects.find(object => object.id === `object-${4 + column * 3}`)!;
      const lines = (note.props.text as { insert: string }[])[0]!.insert.replace('Example: ', '').split('\n');
      note.props.text = [{ insert: `Example: ${lines[0]}` }]; note.props.xywh = JSON.stringify([80 + column * 320, 460, 280, 90]);
      lines.slice(1).forEach((line, index) => objects.push({ id: `card-${column}-${index}`, kind: 'shape', props: { ...note.props, xywh: JSON.stringify([80 + column * 320, 570 + index * 110, 280, 90]), text: [{ insert: line }] } }));
      objects.push({ id: `icon-${column}`, kind: 'shape', props: { xywh: JSON.stringify([320 + column * 320, 240, 24, 24]), shapeType: 'ellipse', shapeStyle: 'General', filled: true, fillColor: '#6840e8', strokeColor: '#4e2aa5' } });
    }
    for (let column = 0; column < 2; column++) objects.push({ id: `arrow-${column}`, kind: 'connector', props: { source: { id: `object-${2 + column * 3}`, position: [1, 0.5] }, target: { id: `object-${5 + column * 3}`, position: [0, 0.5] }, mode: 0, stroke: '#6b6179', strokeWidth: 2, rearEndpointStyle: 'Arrow' } });
  }
  return { version: 1, serializer: 'blocksuite-0.22.4', objects, assets: [] };
}

export function templateWireContent(envelope: TemplateEnvelope) {
  return { ...envelope, assets: envelope.assets.map(({ key, mime, bytes }) => ({ key, mime, size: bytes.length })) };
}

export async function templateContentDigest(envelope: TemplateEnvelope) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(templateWireContent(envelope))));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
