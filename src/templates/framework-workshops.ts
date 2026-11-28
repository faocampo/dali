import { heading, label, link, tile, type Bounds, type Workshop } from './workshop-canvas.js';
import type { TemplateObject } from './types.js';

function roadmap(): TemplateObject[] {
  const objects = heading('Outcome roadmap', 'Set a customer outcome for each horizon. Move the supporting feature and release as confidence changes.', '#1f4d50');
  const horizons = [
    ['Now', 'Goal: easier setup', 'Feature: pickup checklist', 'Release: west gate pilot', 'Testing', '#15635c', '#ddf0dc'],
    ['Next', 'Goal: fewer missed pickups', 'Feature: arrival reminder', 'Release: second market', 'Proposed', '#345e87', '#dce9f6'],
    ['Later', 'Goal: repeat visits', 'Feature: seasonal pass', 'Release: partner trial', 'Exploring', '#715080', '#efdef0'],
  ] as const;
  for (const [i, [title, goal, feature, release, status, dark, tint]] of horizons.entries()) {
    const x = i * 382;
    objects.push(tile('horizon-' + i, [x, 160, 316, 105], title, dark, { size: 39, ink: '#ffffff', bold: true }),
      tile('goal-' + i, [x, 293, 316, 114], goal, tint, { size: 24, bold: true }),
      tile('feature-' + i, [x, 421, 316, 86], feature, '#f6f5ed'),
      tile('release-' + i, [x, 519, 316, 86], release, '#f6f5ed'),
      tile('status-dot-' + i, [x + 4, 631, 24, 24], '', dark, { type: 'ellipse' }),
      label('status-' + i, [x + 42, 627, 270, 44], status, 20, dark, true));
  }
  objects.push(link('now-next', 'horizon-0', 'horizon-1', '#387365'),
    link('next-later', 'horizon-1', 'horizon-2', '#6b6890'));
  return objects;
}

function opportunityTree(): TemplateObject[] {
  const ink = '#2b5260';
  return [
    ...heading('Opportunity solution tree', 'Start with a measurable outcome. Trace one customer need to competing solutions, then test a risky assumption.', ink),
    tile('outcome', [324, 154, 480, 82], 'Outcome  /  More first-time pickups', '#215769', { ink: '#ffffff', size: 25, bold: true, center: true }),
    tile('timing', [20, 303, 385, 92], 'Opportunity\n“I can’t tell when my order is ready.”', '#badfd1', { center: true }),
    tile('location', [710, 303, 395, 92], 'Opportunity\n“I can’t find the pickup entrance.”', '#badfd1', { center: true }),
    tile('alert', [0, 462, 236, 92], 'Solution\nSend a ready alert', '#d5e4f7', { center: true }),
    tile('display', [264, 462, 236, 92], 'Solution\nDisplay a pickup ETA', '#d5e4f7', { center: true }),
    tile('pin', [658, 462, 236, 92], 'Solution\nShare a map pin', '#d5e4f7', { center: true }),
    tile('photo', [920, 462, 236, 92], 'Solution\nShow an entrance photo', '#d5e4f7', { center: true }),
    tile('test-alert', [0, 622, 467, 95], 'Assumption test\nSend five trial alerts. Do visitors notice them?', '#f7dea5'),
    tile('test-photo', [688, 622, 468, 95], 'Assumption test\nCan newcomers find the gate from one photo?', '#f7dea5'),
    link('outcome-timing', 'outcome', 'timing', '#618877', [0.3, 1], [0.5, 0]),
    link('outcome-location', 'outcome', 'location', '#618877', [0.7, 1], [0.5, 0]),
    link('timing-alert', 'timing', 'alert', '#6a869d', [0.32, 1], [0.5, 0]),
    link('timing-display', 'timing', 'display', '#6a869d', [0.68, 1], [0.5, 0]),
    link('location-pin', 'location', 'pin', '#6a869d', [0.32, 1], [0.5, 0]),
    link('location-photo', 'location', 'photo', '#6a869d', [0.68, 1], [0.5, 0]),
    link('alert-test', 'alert', 'test-alert', '#a38b54', [0.5, 1], [0.35, 0]),
    link('photo-test', 'photo', 'test-photo', '#a38b54', [0.5, 1], [0.65, 0]),
  ];
}

function businessModelCanvas(): TemplateObject[] {
  const objects = heading('Business Model Canvas', 'Describe a refill service for neighborhood markets. Challenge one assumption in each block.', '#283f44', 1410);
  // Standard nine-block topology. The two financial blocks sit below the five operating columns.
  const blocks: { id: string; name: string; example: string; bounds: Bounds; fill: string }[] = [
    { id: 'partners', name: 'Key partners', example: 'Market hosts\nContainer suppliers', bounds: [0, 158, 264, 404], fill: '#d9e9e2' },
    { id: 'activities', name: 'Key activities', example: 'Refill and sanitize\nCollect empties', bounds: [272, 158, 264, 198], fill: '#e5efe5' },
    { id: 'resources', name: 'Key resources', example: 'Wash station\nReusable containers', bounds: [272, 364, 264, 198], fill: '#e5efe5' },
    { id: 'value', name: 'Value propositions', example: 'Refill staples on the weekly market trip.\n\nReturn the container at any partner stall.', bounds: [544, 158, 264, 404], fill: '#f6ce84' },
    { id: 'relationships', name: 'Customer relationships', example: 'In-person first refill\nReminder before market day', bounds: [816, 158, 282, 198], fill: '#dce8f3' },
    { id: 'channels', name: 'Channels', example: 'Market stalls\nNeighborhood newsletter', bounds: [816, 364, 282, 198], fill: '#dce8f3' },
    { id: 'segments', name: 'Customer segments', example: 'Regular market shoppers\n\nSmall households without bulk storage', bounds: [1106, 158, 264, 404], fill: '#c9dbec' },
    { id: 'cost', name: 'Cost structure', example: 'Container deposits, washing, stock and staffing', bounds: [0, 570, 680, 148], fill: '#e8d9e7' },
    { id: 'revenue', name: 'Revenue streams', example: 'Per-refill price and a seasonal subscription', bounds: [688, 570, 682, 148], fill: '#d7e6be' },
  ];
  for (const { id, name, example, bounds, fill } of blocks) {
    const [x, y, w, h] = bounds;
    objects.push(tile(id, bounds, '', fill),
      label(id + '-heading', [x + 18, y + 16, w - 34, 68], name, 24, '#293e42', true),
      label(id + '-example', [x + 18, y + 87, w - 34, h - 98], example, 19, '#34484a'));
  }
  objects.push(label('credit', [0, 742, 1370, 54], 'Business Model Canvas by Strategyzer.com   ·   Adapted layout and examples   ·   CC BY-SA 3.0', 18, '#33494b'));
  const credit = objects[objects.length - 1]!;
  credit.props.text = [
    { insert: 'Business Model Canvas by ' },
    { insert: 'Strategyzer.com', attributes: { link: 'https://www.strategyzer.com/library/the-business-model-canvas' } },
    { insert: '   ·   Adapted layout and examples   ·   ' },
    { insert: 'CC BY-SA 3.0', attributes: { link: 'https://creativecommons.org/licenses/by-sa/3.0/' } },
  ];
  return objects;
}

function doubleDiamond(): TemplateObject[] {
  return [
    ...heading('Double Diamond', 'Explore the problem, choose a focus, generate alternatives and test what to deliver.', '#353e67'),
    tile('problem-space', [0, 150, 534, 318], 'Discover\n& Define', '#acd3ea', { type: 'diamond', ink: '#243f61', size: 30, bold: true, center: true }),
    tile('solution-space', [628, 150, 534, 318], 'Develop\n& Deliver', '#f5bd9c', { type: 'diamond', ink: '#69402e', size: 30, bold: true, center: true }),
    link('define-develop', 'problem-space', 'solution-space', '#685b76'),
    tile('discover', [0, 500, 264, 86], 'Discover', '#314b72', { ink: '#ffffff', size: 25, bold: true }),
    tile('define', [277, 500, 264, 86], 'Define', '#526d91', { ink: '#ffffff', size: 25, bold: true }),
    tile('develop', [622, 500, 264, 86], 'Develop', '#885039', { ink: '#ffffff', size: 25, bold: true }),
    tile('deliver', [899, 500, 264, 86], 'Deliver', '#a26143', { ink: '#ffffff', size: 25, bold: true }),
    label('discover-work', [6, 610, 250, 100], 'Observe visitors looking for a stall. Where do they pause?'),
    label('define-work', [283, 610, 250, 100], 'Agree on the need: a landmark visible from both gates.'),
    label('develop-work', [628, 610, 250, 100], 'Sketch a flag, a floor trail and a map. Compare them.'),
    label('deliver-work', [905, 610, 250, 100], 'Pilot one marker at dusk. Count wrong turns and adapt.'),
  ];
}

function sprintPlanning(): TemplateObject[] {
  const objects = heading('Sprint planning', 'Bring the backlog and recent capacity. Agree on a goal, select work and make a delivery plan.', '#273f55');
  objects.push(tile('why', [0, 150, 1180, 120], 'Why is this sprint valuable?\nHelp a first-time visitor complete a pickup without assistance.', '#285763', { ink: '#ffffff', size: 26, bold: true }),
    label('what', [0, 311, 530, 54], 'What can we finish?', 30, '#285763', true),
    label('how', [667, 311, 513, 54], 'How will we do it?', 30, '#5d4974', true));
  const pairs = [
    ['Offer clear pickup instructions', 'Draft the arrival message and test its reading order.'],
    ['Show the correct market entrance', 'Photograph both gates and verify the map pin.'],
    ['Confirm order handoff', 'Connect the receipt and rehearse a pickup.'],
  ] as const;
  for (const [i, [item, plan]] of pairs.entries()) {
    const y = 380 + i * 110;
    objects.push(tile('backlog-' + i, [0, y, 515, 89], item, '#d1e8de', { size: 22 }),
      tile('delivery-' + i, [667, y, 513, 89], plan, '#e9dfee'),
      link('delivery-link-' + i, 'backlog-' + i, 'delivery-' + i, '#7e8293'));
  }
  objects.push(tile('done', [0, 735, 1180, 80], 'Definition of Done   /   One complete pickup tested on a phone, with accessible instructions.', '#e7eff1'));
  return objects;
}

function retrospective(): TemplateObject[] {
  const objects = heading('4Ls retrospective', 'Recall the last milestone. Add observations, compare themes and choose an action with an owner.', '#513951');
  objects.push(tile('milestone', [0, 142, 1106, 77], 'Milestone   /   First evening market', '#573d60', { ink: '#ffffff', size: 24, bold: true }));
  const quadrants = [
    ['Loved', 'Which moment should we repeat?', 'Vendors welcomed first-time visitors.', '#c7e6d6', '#275a4c'],
    ['Loathed', 'What repeatedly got in the way?', 'The loading gate stayed blocked.', '#f5c6b9', '#713c36'],
    ['Longed for', 'What did we wish we had?', 'A shared stall map before opening.', '#f4df92', '#5c4822'],
    ['Learned', 'What surprised us?', 'Visitors followed flags before signs.', '#dacce9', '#583d68'],
  ] as const;
  for (const [i, [name, ask, sample, fill, ink]] of quadrants.entries()) {
    const x = (i % 2) * 563, y = 244 + Math.floor(i / 2) * 181;
    objects.push(tile('quadrant-' + i, [x, y, 543, 165], '', fill),
      label('heading-' + i, [x + 19, y + 14, 495, 44], name, 30, ink, true),
      label('ask-' + i, [x + 20, y + 68, 494, 38], ask, 20, ink),
      label('observation-' + i, [x + 20, y + 111, 495, 50], sample, 19, ink));
  }
  objects.push(tile('action', [0, 636, 690, 90], 'Action   /   Mark the loading zone before setup.', '#eee8ec'),
    tile('owner', [710, 636, 396, 90], 'Owner   /   Site lead, by Friday', '#eee8ec'));
  return objects;
}

export const frameworkWorkshops: Workshop[] = [
  { id: 'roadmap', name: 'Roadmap', category: 'Roadmaps', description: 'Sequence outcomes across Now, Next and Later, with movable features, releases and status markers.', compose: roadmap },
  { id: 'opportunity-tree', name: 'Opportunity solution tree', category: 'Product discovery', description: 'Connect a desired outcome to customer opportunities, solutions and assumption tests.', compose: opportunityTree },
  { id: 'business-model-canvas', name: 'Business Model Canvas', category: 'Business modeling', description: 'Map a business across Strategyzer’s nine linked questions about value, customers and finances.', compose: businessModelCanvas },
  { id: 'double-diamond', name: 'Double Diamond', category: 'Design thinking', description: 'Explore a problem and its potential solutions with two cycles of divergence and convergence.', compose: doubleDiamond },
  { id: 'sprint-planning', name: 'Sprint planning', category: 'Planning', description: 'Agree on a Sprint Goal, select backlog items and connect each one to a delivery plan.', compose: sprintPlanning },
  { id: 'retrospective-4ls', name: '4Ls retrospective', category: 'Retrospectives', description: 'Capture what the team loved, loathed, longed for and learned, then assign one change.', compose: retrospective },
];
