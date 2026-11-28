import { frame, heading, label, link, tile, type Workshop } from './workshop-canvas.js';
import type { TemplateObject } from './types.js';

function brainstorm(): TemplateObject[] {
  const ink = '#43335f';
  return [
    ...heading('Brainstorm', 'Start at the question. Write several answers on each branch, then pick one to test.', ink),
    tile('challenge', [415, 258, 300, 192], 'How might we\nmake a first visit\nfeel familiar?', '#49406c', { type: 'ellipse', ink: '#ffffff', size: 24, bold: true, center: true }),
    tile('observe', [8, 160, 320, 92], 'What do we know?', '#d7ecdc', { size: 26, bold: true }),
    tile('observed', [8, 261, 320, 76], 'People look for a landmark.', '#eff7ef'),
    tile('invert', [8, 421, 320, 92], 'Reverse a constraint', '#ffcfc6', { size: 26, bold: true }),
    tile('reverse', [8, 522, 320, 76], 'What if there were no signs?', '#fff1e9'),
    tile('borrow', [800, 160, 320, 92], 'Borrow an idea', '#dcd5fe', { size: 26, bold: true }),
    tile('analogy', [800, 261, 320, 76], 'A trail map marks the start.', '#f2effc'),
    tile('try', [800, 421, 320, 92], 'Try it this week', '#fce586', { size: 26, bold: true }),
    tile('experiment', [800, 522, 320, 76], 'Draw a welcome route.', '#fff7d2'),
    link('to-observe', 'challenge', 'observe', '#6a8c70', [0, 0.35], [1, 0.5]),
    link('to-invert', 'challenge', 'invert', '#c27871', [0, 0.65], [1, 0.5]),
    link('to-borrow', 'challenge', 'borrow', '#8372ad', [1, 0.35]),
    link('to-try', 'challenge', 'try', '#ac8627', [1, 0.65]),
  ];
}

function moodBoard(): TemplateObject[] {
  return [
    ...heading('Mood board', 'Collect references for a neighborhood night market. Keep the details that express the mood.', '#263950'),
    tile('direction', [0, 148, 520, 360], '', '#24364b'),
    tile('moon', [48, 188, 100, 100], '', '#ffd890', { type: 'ellipse' }),
    tile('canopy-a', [160, 212, 186, 146], '', '#e47668', { type: 'triangle' }),
    tile('canopy-b', [270, 242, 180, 116], '', '#e5a890', { type: 'triangle' }),
    tile('scene-title', [30, 377, 460, 90], 'After dusk', '#24364b', { size: 42, ink: '#fff4d9', bold: true }),
    tile('type-study', [540, 148, 320, 214], 'Aa\nMarket lettering', '#f4bfaa', { ink: '#502d31', size: 33, bold: true }),
    tile('texture', [878, 148, 232, 214], '', '#c8ded2'),
    ...[0, 1, 2, 3].map(i => tile('stripe-' + i, [900 + i * 48, 172, 18, 162], '', '#457b69')),
    label('palette-label', [545, 394, 530, 34], 'Palette', 22, '#263950', true),
    ...['#24364b', '#e47668', '#ffd890', '#c8ded2', '#f4bfaa'].map((color, i) =>
      tile('swatch-' + i, [544 + i * 114, 439, 100, 68], '', color)),
    tile('collect', [0, 535, 520, 100], 'Add a reference image here and note one detail to borrow.', '#ecece2'),
    tile('keywords', [540, 535, 570, 100], 'Warm light   /   Painted signs   /   Canvas awnings', '#f7e9d9', { ink: '#574132', size: 21 }),
  ];
}

function storyboard(): TemplateObject[] {
  const objects = heading('Storyboard', 'Tell the story of a pickup in three moments. Edit the scene, the action and the question underneath.', '#253b4e');
  const panels = [
    ['Arrival', 'A visitor reaches the market.', 'Can they find the pickup point?', '#dbece7'],
    ['The choice', 'They compare two pickup times.', 'Which date feels unambiguous?', '#ffe1ab'],
    ['Confirmation', 'A receipt appears on the phone.', 'What reassures them it worked?', '#dfddf7'],
  ] as const;
  for (const [i, [title, action, question, fill]] of panels.entries()) {
    const x = i * 380;
    objects.push(tile('scene-' + i, [x, 155, 350, 216], '', fill),
      label('moment-' + i, [x, 392, 350, 50], title, 30, '#253b4e', true),
      label('action-' + i, [x, 452, 344, 72], action, 21),
      tile('question-' + i, [x, 545, 350, 84], question, fill, { size: 19 }));
  }
  objects.push(
    tile('awning', [33, 180, 168, 76], '', '#41917f', { type: 'triangle' }),
    tile('stall', [52, 253, 132, 73], '', '#fcfbf1'),
    tile('counter', [44, 270, 148, 12], '', '#246556'),
    tile('head', [242, 218, 42, 42], '', '#34505b', { type: 'ellipse' }),
    tile('body', [218, 270, 90, 56], '', '#34505b', { type: 'triangle' }),
    tile('choice-a', [407, 200, 140, 115], 'Sat\n10 am', '#fff7d5', { bold: true, center: true, size: 23 }),
    tile('choice-b', [562, 200, 140, 115], 'Sun\n2 pm', '#b15e32', { ink: '#ffffff', bold: true, center: true, size: 23 }),
    tile('phone', [851, 171, 156, 184], '', '#414269', { radius: 0.12 }),
    tile('screen', [860, 183, 138, 156], '', '#fafaff'),
    tile('ticket', [875, 213, 108, 92], 'Pickup\n02:00', '#dfddf7', { center: true, size: 20, bold: true, inset: 2 }),
  );
  return objects;
}

function customerRoles(): TemplateObject[] {
  const ink = '#274b4d';
  return [
    ...heading('Customer roles', 'Choose one person. Connect their goal to the daily work, needs and setting that shape it.', ink),
    tile('role', [0, 158, 340, 365], '', '#245b60'),
    tile('portrait-head', [133, 188, 74, 74], '', '#ffe4ad', { type: 'ellipse' }),
    tile('portrait-body', [89, 278, 162, 70], '', '#99cfbe', { type: 'ellipse' }),
    tile('role-label', [16, 370, 308, 122], 'Example: Market\ncoordinator', '#245b60', { size: 26, center: true, bold: true, ink: '#ffffff' }),
    tile('goal', [394, 158, 650, 85], 'Goal   /   Open the market on time', '#a9d6bd', { size: 26, bold: true }),
    tile('activities', [394, 267, 310, 117], 'Activities\nConfirm stalls and deliveries.', '#e3f0e9'),
    tile('needs', [734, 267, 310, 117], 'Needs\nSpot changes before setup.', '#f4e5b5'),
    tile('context', [394, 410, 650, 113], 'Context\nOutdoors, on a phone, before the first delivery.', '#e4ebf0'),
    label('interview', [0, 566, 1040, 86], 'Ask next   What changed the last time you opened late?', 24, ink, true),
  ];
}

function valueFit(): TemplateObject[] {
  return [
    ...heading('Pains, gains & product fit', 'Choose one customer job. Match its strongest pain or gain to a specific offer and evidence.', '#52364c'),
    tile('job', [0, 158, 316, 274], 'CUSTOMER JOB\n\nFind a reliable\npickup time.', '#643d62', { size: 27, ink: '#ffffff', bold: true, center: true }),
    tile('pain', [394, 158, 270, 122], 'Pain\nTimes change after booking.', '#f5c3ba'),
    tile('gain', [394, 310, 270, 122], 'Gain\nConfidence before traveling.', '#b7ddcb'),
    tile('offer', [746, 191, 330, 210], 'Proposed value\n\nReserve a slot and receive a change alert.', '#e0cdea', { size: 23, bold: true }),
    tile('evidence', [0, 480, 1076, 98], 'Evidence   /   Example: Two visitors checked their reservation twice before leaving.', '#f5ebda'),
    label('experiment', [0, 612, 1076, 56], 'Next experiment   Ask visitors to book from a paper prototype.', 22, '#52364c'),
    link('job-pain', 'job', 'pain', '#ad6a67', [1, 0.35]),
    link('job-gain', 'job', 'gain', '#569884', [1, 0.65]),
    link('pain-offer', 'pain', 'offer', '#977ba0', [1, 0.5], [0, 0.3]),
    link('gain-offer', 'gain', 'offer', '#977ba0', [1, 0.5], [0, 0.7]),
  ];
}

function assumptions(): TemplateObject[] {
  return [
    ...heading('Assumptions and findings', 'Place each assumption by impact and evidence. Take the riskiest one through a small test.', '#323e58'),
    label('matrix-title', [0, 150, 620, 55], 'What needs evidence?', 27, '#323e58', true),
    tile('risk', [0, 215, 290, 136], 'High impact\nWeak evidence', '#e9a98f', { bold: true }),
    tile('validate', [302, 215, 290, 136], 'High impact\nStrong evidence', '#b9d9c6', { bold: true }),
    tile('watch', [0, 363, 290, 136], 'Low impact\nWeak evidence', '#f4e4ce'),
    tile('known', [302, 363, 290, 136], 'Low impact\nStrong evidence', '#dbe6dc'),
    tile('hypothesis', [672, 164, 420, 118], 'Example: Vendors will post stock before opening.', '#f3d6c3', { size: 22 }),
    tile('test', [672, 334, 420, 98], 'Test   /   Ask three vendors to log stock during setup.', '#d7e0ee'),
    tile('finding', [672, 484, 420, 98], 'Finding   /   Two needed both hands to unload.', '#d7e0ee'),
    tile('decision', [0, 615, 1092, 85], 'Next step   /   Try a one-tap stock update after unloading.', '#35445f', { ink: '#ffffff', bold: true }),
    link('test-hypothesis', 'hypothesis', 'test', '#697995', [0.5, 1], [0.5, 0]),
    link('record-finding', 'test', 'finding', '#697995', [0.5, 1], [0.5, 0]),
  ];
}

function designSprint(): TemplateObject[] {
  const objects = heading('Design sprint', 'Frame a question, sketch options, choose one, build a prototype and learn from a realistic test.', '#1e4356', 1460);
  const stages = [
    ['Map', 'Where does pickup break down?', 'Example: Visitors miss the second entrance.', '#c1ded3'],
    ['Sketch', 'Draw two possible routes.', 'Try a landmark or a numbered trail.', '#b5daea'],
    ['Decide', 'Choose one route to test.', 'Use the landmark route at dusk.', '#e4d0ea'],
    ['Prototype', 'Build the smallest convincing version.', 'Print the signs at actual size.', '#f8c3aa'],
    ['Test', 'Watch someone complete the route.', 'Note each pause or wrong turn.', '#f1db83'],
  ] as const;
  for (const [i, [title, question, example, fill]] of stages.entries()) {
    const x = i * 312;
    const members = [
      tile('stage-title-' + i, [x + 12, 203, 268, 100], title, fill, { size: 32, bold: true }),
      label('question-' + i, [x + 22, 327, 250, 108], question, 22),
      tile('exercise-' + i, [x + 12, 463, 268, 148], example, '#f4f4ef', { size: 20 }),
    ];
    objects.push(...members, frame('stage-' + i, [x, 184, 292, 449], 'Day ' + (i + 1) + ' · ' + title, members));
  }
  return objects;
}

export const creativeStarters: Workshop[] = [
  { id: 'brainstorm', name: 'Brainstorm', category: 'Ideation', description: 'Branch from one question into four ways to generate a testable idea.', compose: brainstorm },
  { id: 'mood-board', name: 'Mood Board', category: 'Visual design', description: 'Build an art direction from color, lettering, texture and collected references.', compose: moodBoard },
  { id: 'storyboard', name: 'Storyboard', category: 'Storytelling', description: 'Illustrate three moments in a visit and identify what to test in each.', compose: storyboard },
];

export const discoveryWorkshops: Workshop[] = [
  { id: 'customer-roles', name: 'Customer roles', category: 'Product discovery', description: 'Map a customer’s daily work, goals, needs and context before an interview.', compose: customerRoles },
  { id: 'pmf', name: 'PMF: pains and gains', category: 'Product discovery', description: 'Connect a customer job to pains, gains, a proposed offer and field evidence.', compose: valueFit },
  { id: 'assumptions', name: 'Assumptions and findings', category: 'Product discovery', description: 'Prioritize hypotheses in an impact–evidence matrix and run a small test.', compose: assumptions },
  { id: 'design-sprint', name: 'Design sprint', category: 'Design thinking', description: 'Take a question from a journey map to a tested prototype in five editable frames.', compose: designSprint },
];
