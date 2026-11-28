import type { MockupEntry } from './catalog.js';
import type { TemplateObject } from '../templates/types.js';
import { block, colors, label, placeControl } from './control-kit.js';

const { ink, muted, teal, mint, line, pale, paper, orange } = colors;

function browserChrome() {
  return [
    block('chrome', [0, 0, 1280, 62], ink), block('left-edge', [0, 62, 3, 735], ink),
    block('right-edge', [1277, 62, 3, 735], ink), block('bottom-edge', [0, 797, 1280, 3], ink),
    ...['#fc947d', '#f6ce72', '#7fd0a7'].map((fill, index) =>
      block('window-dot-' + index, [20 + 20 * index, 24, 13, 13], fill, { shapeType: 'ellipse' })),
    block('address-bar', [224, 12, 832, 38], '#324d4d', { radius: 0.5 }),
    label('address', [244, 12, 792, 38], 'Workspace', 17, '#e3efea', '400', true),
  ];
}

function deviceChrome(tablet: boolean) {
  const width = tablet ? 768 : 390, height = tablet ? 1024 : 844, edge = tablet ? 14 : 10;
  const cap = tablet ? 32 : 26;
  return [
    block('top-bezel', [0, 0, width, cap * 2], ink, { radius: 0.48 }),
    block('top-inset', [edge, cap, width - 2 * edge, cap], paper),
    block('bottom-bezel', [0, height - cap * 2, width, cap * 2], ink, { radius: 0.48 }),
    block('bottom-inset', [edge, height - cap * 2, width - 2 * edge, cap], paper),
    block('left-bezel', [0, cap, edge, height - cap * 2], ink),
    block('right-bezel', [width - edge, cap, edge, height - cap * 2], ink),
    block('camera', [width / 2 - (tablet ? 4 : 31), 7, tablet ? 8 : 62, 10], '#42575b', { radius: 0.5 }),
    // Small status text still needs a clear interior between the native
    // selection handles when the entire portrait screen is fitted to view.
    label('clock', [edge + 6, cap - 17, 96, 64], '9:41', 16, ink, '600', true),
    ...[0, 1, 2].map(i => block('signal-' + i, [width - edge - 65 + i * 5, cap + 15 - i * 3, 3, 4 + i * 3], ink)),
    block('battery', [width - edge - 44, cap + 9, 20, 9], ink, { radius: 0.2 }),
    block('gesture-bar', [width / 2 - 50, height - cap - 13, 100, 5], ink, { radius: 0.5 }),
  ];
}

function workshopRegistration() {
  return [...browserChrome(),
    block('poster', [20, 82, 526, 696], '#214d46', { radius: 0.045 }),
    label('studio', [54, 104, 440, 50], 'Common Ground Studio', 22, '#c3e8ca', '600'),
    label('poster-title', [54, 167, 458, 160], 'The print\nworkshop', 52, paper, '600'),
    // A small print composed from editable, overlapping geometric plates.
    block('print-paper', [84, 379, 380, 270], '#e4cea4'),
    block('print-sun', [237, 395, 166, 166], orange, { shapeType: 'ellipse' }),
    block('print-shadow', [110, 477, 147, 147], '#174a43', { shapeType: 'ellipse' }),
    block('print-strip', [110, 547, 328, 42], '#aa5d43'),
    block('print-line', [110, 602, 328, 10], '#174a43'),
    label('poster-footer', [54, 687, 450, 60], 'Edition 03   /   Summer sessions', 19, '#c3e8ca'),
    label('heading', [606, 112, 596, 74], 'Reserve your seat', 40, ink, '600'),
    label('intro', [608, 193, 574, 48], 'Choose a session and tell us how you’ll attend.', 20, muted),
    label('session-label', [608, 270, 320, 36], 'Workshop', 17, muted, '600'),
    ...placeControl('select-menu', 'workshop', 608, 312, { value: 'Introduction to printmaking' }),
    label('date-label', [608, 394, 320, 36], 'Session date', 17, muted, '600'),
    ...placeControl('date-picker', 'date', 608, 436), ...placeControl('radio-group', 'format', 608, 522),
    ...placeControl('checkbox', 'confirm', 608, 584), block('submit', [608, 665, 244, 64], teal, { radius: 0.18 }),
    label('submit-label', [608, 665, 244, 64], 'Reserve seat', 20, paper, '600', true),
  ];
}

function notificationSettings() {
  return [...deviceChrome(false),
    label('back', [34, 68, 298, 36], '‹   Account', 17, teal, '600'),
    label('heading', [34, 124, 320, 54], 'Notifications', 32, ink, '600'),
    ...placeControl('segmented-control', 'scope', 34, 203),
    block('summary', [34, 279, 320, 134], mint, { radius: 0.13 }),
    block('status-dot', [54, 300, 12, 12], teal, { shapeType: 'ellipse' }),
    label('summary-title', [54, 324, 280, 36], 'Quiet hours are on', 22, ink, '600'),
    label('summary-detail', [54, 370, 280, 28], '9:00 PM – 7:00 AM', 16, muted),
    ...placeControl('toggle-switch', 'push', 34, 453),
    block('divider', [34, 517, 320, 1], line),
    ...placeControl('list-row', 'digest', 34, 544),
    ...placeControl('list-row', 'schedule', 34, 624, { title: 'Quiet hours', detail: 'Every night' }),
    ...placeControl('bottom-navigation', 'navigation', 34, 730, { first: 'Settings', third: 'Home' }),
  ];
}

function fieldChecklist() {
  return [...deviceChrome(true),
    block('summary', [34, 80, 700, 226], ink, { radius: 0.065 }),
    label('project', [62, 104, 500, 36], 'Field journal    /    Site 04', 18, '#b2dfc9', '600'),
    label('heading', [62, 146, 494, 84], 'Morning survey', 42, paper, '600'),
    label('summary-detail', [64, 236, 450, 40], 'Riverside trail  ·  North section', 18, '#b2dfc9'),
    block('contour-outer', [564, 124, 138, 138], '#385f53', { shapeType: 'ellipse' }),
    block('contour-mid', [583, 143, 100, 100], '#6b9a77', { shapeType: 'ellipse' }),
    block('contour-inner', [602, 162, 62, 62], orange, { shapeType: 'ellipse' }),
    ...placeControl('search-field', 'search', 48, 345, { hint: 'Search checkpoints' }),
    ...placeControl('filter-chips', 'filters', 400, 349),
    label('tasks-title', [48, 443, 600, 52], 'Today’s checkpoints', 27, ink, '600'),
    ...['Trailhead', 'Footbridge', 'Wetland edge'].flatMap((title, i) => {
      const y = 530 + i * 98;
      return [block('marker-' + i, [48, y, 62, 62], i < 2 ? mint : pale, { radius: 0.28 }),
        label('number-' + i, [48, y, 62, 62], '0' + (i + 1), 22, teal, '600', true),
        ...placeControl('list-row', 'point-' + i, 132, y, { title, detail: ['Photo record', 'Water level', 'Habitat notes'][i]! }),
        label('distance-' + i, [540, y + 5, 144, 46], ['0.3 km', '1.1 km', '1.8 km'][i]!, 18, muted)];
    }),
    ...placeControl('progress-bar', 'progress', 48, 864, { caption: '3 of 5 sites surveyed' }),
    ...placeControl('alert-banner', 'sync', 400, 856, { message: 'Field notes synced' }),
  ];
}

const screens = [
  ['browser-window', 'Browser window', 'Desktop', 'Browser chrome with an address bar and room for a web layout.', ['web', 'frame', 'container'], browserChrome],
  ['phone-frame', 'Mobile phone', 'Phone', 'A phone bezel with status indicators and a home gesture bar.', ['mobile', 'device', 'frame', 'container'], () => deviceChrome(false)],
  ['tablet-frame', 'Tablet frame', 'Tablet', 'A large portrait device with a camera and gesture area.', ['device', 'frame', 'container'], () => deviceChrome(true)],
  ['workshop-registration', 'Workshop registration', 'Desktop', 'A browser registration form alongside an editable geometric print.', ['event', 'booking', 'web', 'form'], workshopRegistration],
  ['notification-settings', 'Notification settings', 'Phone', 'A mobile settings screen with preference rows and quiet hours.', ['mobile', 'preferences', 'account'], notificationSettings],
  ['field-checklist', 'Field checklist', 'Tablet', 'A site survey with filters, checkpoints and sync status.', ['survey', 'tasks', 'fieldwork'], fieldChecklist],
] as const;

export const deviceScreenEntries: MockupEntry[] = screens.map(([slug, name, device, description, keywords]) => ({
  id: 'mockup-' + slug, name, device, revision: 1, category: 'screens', description, keywords,
  width: device === 'Phone' ? 390 : device === 'Tablet' ? 768 : 1280,
  height: device === 'Phone' ? 844 : device === 'Tablet' ? 1024 : 800,
}));
export function deviceScreenObjects(id: string): TemplateObject[] | undefined {
  return screens.find(([slug]) => id === 'mockup-' + slug)?.[5]();
}
