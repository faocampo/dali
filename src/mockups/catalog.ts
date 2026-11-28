import type { TemplateEnvelope, TemplateObject } from '../templates/types.js';
import { controlEntries, controlObjects } from './control-kit.js';
import { deviceScreenEntries, deviceScreenObjects } from './device-screens.js';

export type MockupEntry = Readonly<{
  id: string;
  revision: 1;
  name: string;
  category: 'screens' | 'components';
  device: string;
  width: number;
  height: number;
  description: string;
  keywords: readonly string[];
}>;

export const MOCKUP_CATALOG: readonly MockupEntry[] = Object.freeze([
  { id: 'mockup-blank-desktop', revision: 1, name: 'Blank Desktop', category: 'screens', device: 'Desktop', width: 1280, height: 800, description: 'A spacious starting point for your next application.', keywords: ['blank', 'desktop', 'web'] },
  { id: 'mockup-blank-tablet', revision: 1, name: 'Blank Tablet', category: 'screens', device: 'Tablet', width: 768, height: 1024, description: 'A portrait screen with room to explore.', keywords: ['blank', 'tablet', 'portrait'] },
  { id: 'mockup-blank-phone', revision: 1, name: 'Blank Phone', category: 'screens', device: 'Phone', width: 390, height: 844, description: 'A compact canvas for mobile ideas.', keywords: ['blank', 'phone', 'mobile'] },
  { id: 'mockup-dashboard', revision: 1, name: 'Dashboard', category: 'screens', device: 'Desktop', width: 1280, height: 800, description: 'Editable navigation, project cards and status labels.', keywords: ['projects', 'overview', 'team'] },
  { id: 'mockup-sign-in', revision: 1, name: 'Sign-in', category: 'screens', device: 'Desktop', width: 1280, height: 800, description: 'A welcoming entry with editable fields and actions.', keywords: ['login', 'account', 'form'] },
  { id: 'mockup-product-list', revision: 1, name: 'Product list', category: 'screens', device: 'Desktop', width: 1280, height: 800, description: 'A curated collection with search, categories and product cards.', keywords: ['shop', 'collection', 'catalog', 'commerce'] },
  { id: 'mockup-screen-shell', revision: 1, name: 'Screen shell', category: 'components', device: 'Component', width: 480, height: 320, description: 'Editable window chrome for framing an idea.', keywords: ['window', 'browser', 'outline'] },
  { id: 'mockup-navigation', revision: 1, name: 'Navigation', category: 'components', device: 'Component', width: 640, height: 72, description: 'A grouped navigation bar with editable labels.', keywords: ['menu', 'header', 'links'] },
  { id: 'mockup-panel', revision: 1, name: 'Panel', category: 'components', device: 'Component', width: 320, height: 200, description: 'A lavender content panel with editable text.', keywords: ['card', 'container'] },
  { id: 'mockup-button', revision: 1, name: 'Button', category: 'components', device: 'Component', width: 176, height: 52, description: 'A clear primary action, ready for your own label.', keywords: ['action', 'primary', 'submit'] },
  { id: 'mockup-text-input', revision: 1, name: 'Text input', category: 'components', device: 'Component', width: 320, height: 56, description: 'An editable visual field for forms.', keywords: ['field', 'form', 'entry'] },
  { id: 'mockup-label', revision: 1, name: 'Label', category: 'components', device: 'Component', width: 224, height: 44, description: 'Simple text for names, captions and guidance.', keywords: ['text', 'caption', 'heading'] },
  { id: 'mockup-image-placeholder', revision: 1, name: 'Image placeholder', category: 'components', device: 'Component', width: 320, height: 200, description: 'An editable visual space for a future image.', keywords: ['media', 'picture', 'image'] },
  ...deviceScreenEntries, ...controlEntries,
].map(entry => Object.freeze({ ...entry, keywords: Object.freeze(entry.keywords) })) as MockupEntry[]);

export function searchMockups(category: MockupEntry['category'], query: string) {
  const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return MOCKUP_CATALOG.filter(entry => entry.category === category && terms.every(term =>
    [entry.name, entry.device, entry.description, ...entry.keywords].join(' ').toLocaleLowerCase().includes(term)));
}

function shape(id: string, xywh: number[], text: string, fillColor = '#ffffff', color = '#272038', fontSize = 20, extra: Record<string, unknown> = {}): TemplateObject {
  return { id, kind: 'shape', props: {
    xywh: JSON.stringify(xywh), shapeType: 'rect', shapeStyle: 'General', filled: true,
    fillColor, strokeColor: fillColor, strokeWidth: 0, radius: 0.06,
    ...(text ? { text: [{ insert: text }] } : {}), color, fontSize, fontWeight: '400',
    textAlign: 'left', textHorizontalAlign: 'left', textVerticalAlign: 'center', padding: [12, 20], ...extra,
  } };
}

function screen(entry: MockupEntry, children: TemplateObject[]): TemplateEnvelope {
  return { version: 1, serializer: 'blocksuite-0.22.4', assets: [], objects: [...children, {
    id: 'screen', kind: 'affine:frame', props: {
      xywh: JSON.stringify([0, 0, entry.width, entry.height]), title: [{ insert: entry.name }],
      background: '#ffffff', daliMockupScreen: 1, childElementIds: Object.fromEntries(children.map(child => [child.id, true])),
    },
  }] };
}

/** A fresh graph per request keeps caller edits outside the canonical source. */
export function mockupEnvelope(id: string): TemplateEnvelope | undefined {
  const entry = MOCKUP_CATALOG.find(entry => entry.id === id);
  if (!entry) return;
  if (id === 'mockup-dashboard') return dashboardEnvelope();
  if (id.startsWith('mockup-blank-')) return screen(entry, []);
  const deviceScreen = deviceScreenObjects(id);
  if (deviceScreen) return screen(entry, deviceScreen);
  if (entry.category === 'components') {
    let objects: TemplateObject[];
    const kit = controlObjects(id);
    if (kit) objects = kit;
    else if (id === 'mockup-screen-shell') objects = [
      shape('outline', [0, 0, 480, 320], '', '#ffffff', '#272038', 20, { strokeColor: '#91859f', strokeWidth: 2, radius: 0.025 }),
      shape('toolbar', [1, 1, 478, 48], '', '#eee8ff'),
      shape('indicator', [20, 18, 12, 12], '', '#6840c7', '#ffffff', 20, { shapeType: 'ellipse' }),
      shape('title', [52, 4, 400, 40], 'Screen title', '#eee8ff', '#43227b', 16, { padding: [8, 12] }),
    ];
    else if (id === 'mockup-navigation') objects = [
      shape('bar', [0, 0, 640, 72], '', '#33205d'),
      shape('brand', [8, 8, 192, 56], 'Studio', '#33205d', '#ffffff', 24),
      shape('overview', [232, 12, 144, 48], 'Overview', '#6840c7', '#ffffff', 18),
      shape('projects', [392, 12, 144, 48], 'Projects', '#33205d', '#e4d9fa', 18),
      shape('help', [536, 12, 96, 48], 'Help', '#33205d', '#e4d9fa', 18),
    ];
    else if (id === 'mockup-panel') objects = [shape('panel', [0, 0, 320, 200], 'Panel title\nA place for your content', '#eee8ff', '#43227b', 20)];
    else if (id === 'mockup-button') objects = [shape('button', [0, 0, 176, 52], 'Continue', '#6840c7', '#ffffff', 20, { textHorizontalAlign: 'center', textAlign: 'center' })];
    else if (id === 'mockup-text-input') objects = [shape('input', [0, 0, 320, 56], 'Enter text', '#ffffff', '#665b75', 20, { strokeColor: '#91859f', strokeWidth: 1 })];
    else if (id === 'mockup-label') objects = [shape('label', [0, 0, 224, 44], 'Text label', '#ffffff', '#272038', 20, { padding: [8, 12] })];
    else objects = [shape('image-space', [0, 0, 320, 200], 'Image placeholder', '#d9f3ec', '#125f50', 20, { strokeColor: '#247b68', strokeWidth: 1, textAlign: 'center', textHorizontalAlign: 'center' })];
    if (objects.length > 1) objects.push({ id: 'component', kind: 'group', props: {
      xywh: JSON.stringify([0, 0, entry.width, entry.height]), title: [{ insert: entry.name }], children: Object.fromEntries(objects.map(object => [object.id, true])),
    } });
    return { version: 1, serializer: 'blocksuite-0.22.4', objects, assets: [] };
  }
  if (id === 'mockup-sign-in') return screen(entry, [
    shape('welcome-panel', [0, 0, 560, 800], '', '#33205d'),
    shape('brand', [48, 44, 448, 64], 'Studio', '#33205d', '#ffffff', 30),
    shape('welcome-title', [48, 216, 448, 156], 'Make room for\ngreat ideas.', '#33205d', '#ffffff', 48, { fontWeight: '600' }),
    shape('welcome-description', [48, 392, 448, 100], 'One place to plan, create\nand move forward together.', '#33205d', '#e4d9fa', 22),
    shape('welcome-note', [48, 648, 448, 72], 'Your next chapter starts here.', '#4b3278', '#ffffff', 20),
    shape('heading', [648, 104, 544, 76], 'Welcome back', '#ffffff', '#272038', 36, { fontWeight: '600' }),
    shape('intro', [648, 184, 544, 48], 'Sign in to your workspace', '#ffffff', '#665b75', 20),
    shape('email-label', [648, 272, 544, 44], 'Email address'),
    shape('email', [668, 324, 504, 64], 'you@example.com', '#f5f3fa', '#665b75', 20, { strokeColor: '#91859f', strokeWidth: 1 }),
    shape('password-label', [648, 412, 544, 44], 'Password'),
    shape('password', [668, 464, 504, 64], 'Enter your password', '#f5f3fa', '#665b75', 20, { strokeColor: '#91859f', strokeWidth: 1 }),
    shape('forgot', [648, 540, 544, 48], 'Forgot password?', '#ffffff', '#6840c7', 18),
    shape('submit', [668, 616, 504, 64], 'Sign in', '#6840c7', '#ffffff', 22, { textHorizontalAlign: 'center', textAlign: 'center' }),
    shape('signup', [648, 700, 544, 48], 'New here? Create an account', '#ffffff', '#665b75', 18),
  ]);
  if (id === 'mockup-product-list') {
    const objects = [
      shape('nav', [0, 0, 1280, 96], '', '#33205d'),
      shape('brand', [32, 16, 240, 64], 'Studio Goods', '#33205d', '#ffffff', 28),
      shape('nav-collection', [728, 24, 176, 48], 'Collection', '#6840c7', '#ffffff', 18),
      shape('nav-about', [920, 24, 128, 48], 'About', '#33205d', '#e4d9fa', 18),
      shape('nav-bag', [1064, 24, 176, 48], 'Bag (0)', '#33205d', '#e4d9fa', 18),
      shape('heading', [32, 128, 760, 76], 'Product collection', '#ffffff', '#272038', 36, { fontWeight: '600' }),
      shape('intro', [32, 208, 760, 48], 'Thoughtful essentials for your everyday workspace.', '#ffffff', '#665b75', 20),
      shape('search', [880, 144, 352, 64], 'Search products', '#f5f3fa', '#665b75', 18, { strokeColor: '#91859f', strokeWidth: 1 }),
      shape('filter-all', [48, 284, 136, 48], 'All items', '#eee8ff', '#43227b', 18),
      shape('filter-desk', [200, 284, 152, 48], 'Desk', '#f5f3fa', '#665b75', 18),
      shape('filter-paper', [368, 284, 152, 48], 'Paper', '#f5f3fa', '#665b75', 18),
      shape('count', [1000, 284, 232, 48], '3 considered essentials', '#ffffff', '#665b75', 16),
    ];
    [['Daily planner', 'Undated · 160 pages', '$24', '#eee8ff', '#6840c7'],
     ['Desk organizer', 'A place for everything', '$38', '#d9f3ec', '#247b68'],
     ['Softcover notebook', 'Ideas, sketches, discoveries', '$16', '#f8edda', '#b17833']].forEach(([name, detail, price, fill, ink], index) => {
      const x = 48 + index * 400;
      objects.push(
        shape('card-' + index, [x, 364, 384, 364], '', '#f5f3fa'),
        shape('product-image-' + index, [x + 16, 380, 352, 184], '', fill),
        shape('product-object-' + index, [x + 112, 404, 160, 136], '', ink, '#ffffff', 20, { radius: 0.03 }),
        shape('product-detail-' + index, [x + 132, 424, 120, 16], '', fill),
        shape('product-name-' + index, [x + 8, 580, 368, 56], name!, '#f5f3fa', '#272038', 24, { fontWeight: '600' }),
        shape('product-description-' + index, [x + 8, 636, 368, 44], detail!, '#f5f3fa', '#665b75', 17),
        shape('product-price-' + index, [x + 8, 680, 160, 44], price!, '#f5f3fa', '#43227b', 20),
      );
    });
    return screen(entry, objects);
  }
}

/** Version-one synthetic screen shared with authoritative insertion admission. */
function dashboardEnvelope(): TemplateEnvelope {
  const objects: TemplateObject[] = [];
  const panel = (id: string, xywh: number[], text: string, fillColor: string, color = '#272038', fontSize = 20) => {
    objects.push({ id, kind: 'shape', props: {
      xywh: JSON.stringify(xywh), shapeType: 'rect', shapeStyle: 'General', filled: true,
      fillColor, strokeColor: fillColor, strokeWidth: 0, radius: 0.06,
      ...(text ? { text: [{ insert: text }] } : {}), color, fontSize, fontWeight: '400', textAlign: 'left',
      textHorizontalAlign: 'left', textVerticalAlign: 'center', padding: [12, 20],
    } });
  };
  panel('navigation', [0, 0, 240, 800], '', '#33205d');
  panel('brand', [24, 32, 192, 64], 'Studio', '#33205d', '#ffffff', 30);
  panel('nav-overview', [16, 136, 208, 56], 'Overview', '#6840c7', '#ffffff');
  panel('nav-projects', [16, 208, 208, 56], 'Projects', '#33205d', '#e4d9fa');
  panel('nav-team', [16, 280, 208, 56], 'Team', '#33205d', '#e4d9fa');
  panel('nav-settings', [16, 696, 208, 56], 'Settings', '#33205d', '#e4d9fa');
  panel('heading', [272, 28, 624, 72], 'Project overview', '#ffffff', '#272038', 32);
  panel('action', [1024, 40, 208, 52], 'New project', '#6840c7', '#ffffff');
  panel('intro', [272, 108, 928, 48], 'A clear view of your team’s progress', '#ffffff', '#665b75', 18);
  panel('active', [272, 192, 296, 152], '12 active projects', '#eee8ff', '#43227b', 24);
  panel('complete', [592, 192, 296, 152], '8 completed', '#d9f3ec', '#125f50', 24);
  panel('due', [912, 192, 320, 152], '3 due this week', '#f2eff8', '#483b5c', 24);
  panel('projects-label', [272, 384, 928, 60], 'Recent projects', '#ffffff', '#272038', 24);
  panel('project-one', [272, 464, 656, 72], 'Website refresh', '#f5f3fa');
  panel('status-one', [952, 476, 256, 48], 'In progress', '#eee8ff', '#43227b', 18);
  panel('project-two', [272, 552, 656, 72], 'Customer onboarding', '#f5f3fa');
  panel('status-two', [952, 564, 256, 48], 'Ready for review', '#d9f3ec', '#125f50', 18);
  panel('project-three', [272, 640, 656, 72], 'Design library', '#f5f3fa');
  panel('status-three', [952, 652, 256, 48], 'Planning', '#f2eff8', '#483b5c', 18);
  objects.push({ id: 'screen', kind: 'affine:frame', props: { xywh: '[0,0,1280,800]', title: [{ insert: 'Dashboard' }], background: '#ffffff', daliMockupScreen: 1, childElementIds: Object.fromEntries(objects.map(object => [object.id, true])) } });
  return { version: 1, serializer: 'blocksuite-0.22.4', objects, assets: [] };
}
