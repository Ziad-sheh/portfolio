import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

// Structural release checks complement the real-browser interaction review.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const exists = relative => fs.existsSync(path.join(root, relative));
const entryFiles = ['index.html', 'work.html', 'about.html'];
const dataFiles = ['work-data.js', 'background-data.js', 'choices.js', 'personal-touches.js', 'bts-content.js', 'image-dimensions.js', 'brands.js', 'captions.js', 'lines-data.js', 'edition.js', 'details.js'];
const stylesheetFiles = ['site.css', 'fonts.css', 'opening.css', 'collection.css', 'brands.css', 'localisation.css', 'lines.css', 'edition.css', 'cinema.css', 'portrait.css'];
const runtimeFiles = [...entryFiles, ...dataFiles, ...stylesheetFiles, 'panorama.js', 'site.js', 'hero-deck.js', 'cinema.js', 'legacy-route.js', 'favicon.svg', 'robots.txt', 'sitemap.xml'];
const allFiles = [];

function inventory(directory = '') {
  for (const item of fs.readdirSync(path.join(root, directory), { withFileTypes: true })) {
    if (item.name === '.git') continue;
    const relative = path.posix.join(directory, item.name);
    check(!item.isSymbolicLink(), `Symlink is not deployable with branch Pages: ${relative}`);
    if (item.isDirectory()) inventory(relative);
    else if (item.isFile()) allFiles.push(relative);
  }
}
inventory();

const config = read('_config.yml');
const exclusions = [...config.matchAll(/^\s*-\s+([^#\n]+?)\s*$/gm)].map(match => match[1].replace(/^['"]|['"]$/g, ''));
const isExcluded = relative => exclusions.some(excluded => relative === excluded || relative.startsWith(excluded + '/'));
for (const relative of ['README.md', 'RESEARCH.md', 'scripts', 'assets/apple-media.json']) {
  check(exclusions.includes(relative), `Pages must exclude source-side file/directory: ${relative}`);
}
check(!exists('.nojekyll'), '.nojekyll would bypass the configured source-side exclusions');

const deployedFiles = allFiles.filter(relative => !isExcluded(relative) && !relative.split('/').some(part => /^[._#]/.test(part) || part.endsWith('~')));
for (const relative of deployedFiles) {
  const size = fs.statSync(path.join(root, relative)).size;
  check(size <= 100 * 1024 * 1024, `File exceeds GitHub 100 MiB limit: ${relative}`);
  check(!/(?:^|\/)(?:node_modules|review|release|original)(?:\/|$)/.test(relative), `Non-runtime directory would be published: ${relative}`);
  check(!/(?:asset-manifest|publishing-plan|design-plan|assets-from-ziad|prepare_|-review\.)/.test(relative), `Source-side artifact would be published: ${relative}`);
}
const publishedBytes = deployedFiles.reduce((sum, relative) => sum + fs.statSync(path.join(root, relative)).size, 0);
check(publishedBytes < 1024 ** 3, `Site exceeds 1 GiB Pages size limit: ${publishedBytes} bytes`);

for (const relative of runtimeFiles) {
  check(exists(relative), `Required runtime file is missing: ${relative}`);
  if (!exists(relative)) continue;
  const source = read(relative);
  check(!/localhost|127\.0\.0\.1|file:\/\/|\/Users\/|\/private\/|\/var\/folders\//i.test(source), `Local machine reference in runtime: ${relative}`);
  check(!/original\/|about-source\.html|proposal\.(?:js|css)|asset-sources\.md|publishing-plan\.md/.test(source), `Preview dependency in runtime: ${relative}`);
  check(!isExcluded(relative), `Runtime entry is excluded from Pages: ${relative}`);
  if (relative.endsWith('.js')) {
    try { new vm.Script(source, { filename: relative }); }
    catch (error) { failures.push(`JavaScript syntax error in ${relative}: ${error.message}`); }
  }
}
check(!/<meta[^>]+(?:noindex|nofollow)/i.test(read('index.html')), 'Homepage must be indexable');
check(/rel="canonical" href="https:\/\/ziad-sheh\.github\.io\/portfolio\/"/.test(read('index.html')), 'Homepage canonical URL is missing or wrong');

// Evaluate only repository JavaScript in a DOM-shaped inert context, without network or browser access.
const nodes = new Map();
function node(selector) {
  if (!nodes.has(selector)) nodes.set(selector, {
    innerHTML: '', textContent: '', style: {}, dataset: {}, open: false, isConnected: true,
    addEventListener() {}, setAttribute() {}, querySelector: node, querySelectorAll: () => [],
    classList: { add() {}, remove() {} }, pause() {}, focus() {},
  });
  return nodes.get(selector);
}
const context = {
  window: {
    matchMedia: () => ({ matches: true, addEventListener() {} }), addEventListener() {},
    // Keep campaign rendering checks independent from the real deck's input and animation tests.
    createHeroDeck: () => ({ sync() {}, setMotionPaused() {} }),
  },
  document: { querySelector: node, querySelectorAll: () => [], addEventListener() {}, hidden: false },
  AbortController, navigator: {}, location: { hash: '' }, IntersectionObserver: class { observe() {} }, console,
};
vm.createContext(context);
for (const relative of dataFiles) vm.runInContext(read(relative), context, { filename: relative });
const projects = context.window.PORTFOLIO_PROJECTS;
const choices = context.window.COVER_CHOICES;
const touches = context.window.PERSONAL_TOUCHES;
const homepageProjects = projects.filter(project => !project.parent);
check(projects.length === 22, `Expected 19 standalone cases, one collection and two child campaigns; found ${projects.length}`);
check(homepageProjects.length === 20, 'Homepage must include 19 campaigns and one localisation collection');
check(choices.length === projects.length, `Expected ${projects.length} case covers; found ${choices.length}`);
check(new Set(choices.map(choice => choice.slug)).size === projects.length, 'Case covers contain duplicate slugs');
check(choices[1].slug === 'apple-across-markets', 'Regional leadership collection must sit in the top row, directly after Relax');
for (const project of projects) {
  check(choices.some(choice => choice.slug === project.slug), `Case has no cover: ${project.slug}`);
  check(Boolean(touches[project.slug]), `Campaign has no layout/handwriting data: ${project.slug}`);
  if (project.parent) {
    const parent = projects.find(parent => parent.slug === project.parent);
    check(parent?.layout === 'collection', `Missing parent collection: ${project.slug}`);
    check(parent?.sections.some(section => section.type === 'collection' && section.items.includes(project.slug)), `Child is unreachable from collection: ${project.slug}`);
  }
  for (const section of project.sections.filter(section => section.type === 'collection')) {
    check(section.items.length >= 2 && new Set(section.items).size === section.items.length, `Invalid collection cards: ${project.slug}`);
    check(section.items.every(slug => projects.find(child => child.slug === slug)?.parent === project.slug), `Collection points outside its child cases: ${project.slug}`);
  }
}
for (const choice of choices) {
  check(Boolean(choice.alt), `Cover lacks descriptive alt text: ${choice.slug}`);
  check(!('why' in choice || 'need' in choice), `Internal review request remains in cover data: ${choice.slug}`);
}

const canonicalFlag = process.argv.indexOf('--canonical');
const canonicalSource = canonicalFlag >= 0
  ? fs.readFileSync(process.argv[canonicalFlag + 1], 'utf8')
  : execFileSync('git', ['show', '3e927e7:work-data.js'], { cwd: root, encoding: 'utf8' });
const approvedContext = {window: {}};
vm.runInNewContext(canonicalSource, approvedContext);
// The 2026-09-08 browser audit confirmed both former Velar 360 links unavailable.
// Keep the film/story baseline, omitting only the retired links and their instruction.
const approvedVelar = approvedContext.window.PORTFOLIO_PROJECTS.find(project => project.slug === 'velar-vr');
approvedVelar.sections = approvedVelar.sections.filter(section => section.type !== 'links' || section.label !== 'Explore in 360°');
approvedVelar.primaryCaption = 'Panoramic preview of the Arabic film.';
// Maintain public citations without changing approved stories, roles, credits or media.
// `loop` was a never-rendered preview pointer; it was removed with its files on 2026-09-23.
function editorialContent(value) {
  if (Array.isArray(value)) return value.map(editorialContent);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => key !== 'sources' && key !== 'href' && key !== 'loop').map(([key, child]) => [key, editorialContent(child)]));
}
// September 18: Ziad authorised the regional leadership case and the connected
// Health role correction. Freeze those edits while retaining all other stories.
const authorisedEdits = new Map([
  // 16 December. Keep the new campaign separate from the pre-existing editorial baseline.
  ['apple-mac-does-that', 'dc2fe6fcd9bcf6ad8982975dcbeca3453fdaaec5acbb3042c0a10136e987c921'],
  ['apple-privacy', 'a0ce6ee3c2a8b698a2880181bd95dfb5ef4d74fe0020864862d95066f50b8f7b'],
  ['apple-across-markets', '821b0c3eacb76e3048a3112693c46e6bf03cb69b7de37cfac1963bff49df5f29'],
  ['apple-iphone-launch-localisation', 'e65b6be49410adf69a5cd53a762cac59ed785c049235a72e3e11c1d109f50b1f'],
  ['apple-health-localisation', '789018f16d5b7e0b1a0761469f8d894eccba6c3d411196a9bf840841e006f58d'],
  ['apple-arabic-localisation', '104e48905b42df6c37fd52a789600c3467defe0cd5935f33e87bc7cdf76fcaf3'], // rehashed 2026-09-23 after the dead loop field was dropped; story unchanged
]);
const unchanged = list => editorialContent(list.filter(project => !authorisedEdits.has(project.slug)));
check(JSON.stringify(unchanged(projects)) === JSON.stringify(unchanged(approvedContext.window.PORTFOLIO_PROJECTS)), 'Unrelated campaign stories, roles, credits or media differ from the approved editorial baseline');
for (const [slug, digest] of authorisedEdits) {
  const project = projects.find(project => project.slug === slug);
  check(project && createHash('sha256').update(JSON.stringify(editorialContent(project))).digest('hex') === digest, `Campaign editorial baseline differs: ${slug}`);
}
const sourceLinks = [];
function collectLinks(value) {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (key === 'href') sourceLinks.push(child);
    else collectLinks(child);
  }
}
collectLinks(projects);
check(sourceLinks.length >= 65, 'Campaign source coverage has been reduced');
check(sourceLinks.every(href => /^https:\/\//.test(href)), 'Campaign source links must use HTTPS');

const localReferences = new Set();
function reference(value, owner) {
  const decoded = value.replace(/&amp;/g, '&').trim();
  if (!decoded || /^(?:https?:|mailto:|tel:|data:|#)/i.test(decoded) || decoded.includes('${')) return;
  const filename = decoded.split(/[?#]/)[0];
  check(!path.isAbsolute(filename), `Root-absolute link would escape /portfolio/: ${owner} -> ${filename}`);
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(owner), filename));
  check(!resolved.startsWith('../'), `Reference escapes the site root: ${owner} -> ${filename}`);
  check(exists(resolved), `Missing local dependency: ${owner} -> ${filename}`);
  check(!isExcluded(resolved), `Dependency excluded from Pages: ${owner} -> ${filename}`);
  localReferences.add(resolved);
}
function auditHtml(html, owner) {
  for (const match of html.matchAll(/\b(?:href|src|poster)="([^"]*)"/g)) reference(match[1], owner);
  check(!/>\s*(?:Design notes|Cover selection|Review covers|Open proposal|Local preview|Show all campaigns)\s*(?:[↗↓])?\s*</i.test(html), `Draft controls in rendered HTML: ${owner}`);
  check(!/(?:undefined|\[object Object\])/.test(html), `Missing data rendered into HTML: ${owner}`);
}
for (const relative of entryFiles) auditHtml(read(relative), relative);
for (const {slug} of projects) {
  const relative = 'work/' + slug + '.html';
  const image = 'media/share/' + slug + '.jpg';
  reference(relative,'index.html');
  reference(image,'index.html');
  if (!exists(relative)) continue;
  const page = read(relative);
  const base = 'https://ziad-sheh.github.io/portfolio/';
  auditHtml(page, relative);
  check(page.includes(`<meta property="og:url" content="${base + relative}">`), 'Incorrect project URL: '+slug);
  check(page.includes(`<meta property="og:image" content="${base + image}">`), 'Incorrect project card: '+slug);
  check(page.includes(`location.replace('../index.html#project=${slug}')`), 'Missing project redirect: '+slug);
  const edit = context.window.EDITION[slug];
  check(page.includes(context.window.portfolioEscapeHtml(edit.lead).replaceAll('&#39;',"'")), 'Stale project description: '+slug);
}
for (const name of ['brother.jpg','velar-vr.mp4','velar-vr-2.mp4']) reference('media/details/' + name, 'index.html');
reference('media/reel/cut.mp4','index.html');
for (let i = 0; i < 5; i++) {
  reference(`media/reel/frame-${i}.jpg`, 'index.html');
  reference(`media/reel/thumb-${i}.jpg`, 'index.html');
}
for (const relative of stylesheetFiles) {
  if (!exists(relative)) continue;
  for (const match of read(relative).matchAll(/url\(\s*['"]?([^'"\s)]+)['"]?\s*\)/g)) reference(match[1], relative);
}
let renderedCases = 0;
const renderedCaptionSources = new Set();
const renderedSourceLinks = [];
function auditCaption(film, markup) {
  const caption = context.window.FILM_CAPTIONS[film];
  if (!caption) return;
  reference(caption.src, 'index.html');
  check(markup.includes(`src="${caption.src}"`), `Caption missing from film player: ${film}`);
  check(markup.includes('srclang="en"'), `English caption language missing: ${film}`);
  check(markup.includes('kind="subtitles"'), `Subtitle kind missing: ${film}`);
  check(!caption.default || / default(?:>|\s)/.test(markup), `Default subtitles missing: ${film}`);
  renderedCaptionSources.add(film);
}
try {
  vm.runInContext(read('site.js') + '\n globalThis.releaseAudit = {caseMarkup, backgroundNotes, captionTracks};', context, { filename: 'site.js' });
  const gridHtml = node('#project-grid').innerHTML;
  check((gridHtml.match(/data-campaign=/g) || []).length === homepageProjects.length, 'Rendered homepage must contain only top-level campaigns and collections');
  for (const project of projects.filter(project => project.parent)) check(!gridHtml.includes(project.slug), `Child campaign leaked onto homepage: ${project.slug}`);
  auditHtml(gridHtml, 'index.html');
  auditHtml(node('#listening-room').innerHTML, 'index.html');
  auditHtml(context.window.portfolioDetails.focusImage, 'index.html');
  check((gridHtml.match(/class="film-break"/g) || []).length === 3, 'Missing in-wall moments');
  check(context.window.PORTFOLIO_LINES.every(item => projects.some(project => project.slug === item.slug)), 'A decoded line points to a missing campaign');
  auditHtml(context.releaseAudit.backgroundNotes(), 'index.html');
  for (const project of projects) {
    try {
      const choice = choices.find(item => item.slug === project.slug);
      const html = context.releaseAudit.caseMarkup(project, choice);
      auditHtml(html, 'index.html');
      const edit = context.window.EDITION[project.slug];
      check(edit && html.includes(context.window.portfolioEscapeHtml(edit.part)), 'Missing first-person credit: '+project.slug);
      check(html.includes(context.window.portfolioEscapeHtml(project.role)), 'Exact role missing: '+project.slug);
      for (const section of project.sections.filter(s=>s.type==='copy'||s.type==='campaign')) {
        if (section.label === 'My role') continue;
        const story = edit.story[section.type==='campaign'?'campaign':section.label];
        check(story?.every(p=>html.includes(context.window.portfolioEscapeHtml(p))), 'Missing story: '+project.slug+'/'+section.label);
      }
      const decodedLine = context.window.PORTFOLIO_LINES.find(item => item.slug === project.slug);
      check(!decodedLine || html.includes('class="case-section case-copy case-line"'), `Decoded line missing from its case: ${project.slug}`);
      if (project.layout === 'collection') {
        const children = project.sections.find(section => section.type === 'collection').items;
        check(!html.includes('<video'), 'Collection overview must not render campaign players');
        check((html.match(/data-collection-project=/g) || []).length === children.length, 'Collection does not render every campaign card');
      }
      if (project.parent) check((html.match(/data-film-section=/g) || []).length === 1, `Child case must have its own campaign player: ${project.slug}`);
      for (const section of project.sections.filter(section => section.type === 'campaign')) {
        check(section.variants.length > 1, `Campaign needs market versions: ${section.id}`);
        check(new Set(section.variants.map(film => film.language)).size === section.variants.length, `Duplicate language controls: ${section.id}`);
        if (section.id === 'iphone-launch') check(section.variants[0].language === 'French', 'iPhone launch must open with the French film');
        for (const film of section.variants) {
          reference(film.src, 'index.html');
          reference(film.poster, 'index.html');
          check(Boolean(film.market && film.treatment && film.source?.href), `Market film lacks attribution: ${section.id}/${film.language}`);
          // Language changes insert these tracks after the initial render.
          auditCaption(film.src, context.releaseAudit.captionTracks(film.src));
        }
        check(html.includes(`id="film-${section.id}"`), `Missing campaign player: ${section.id}`);
      }
      for (const video of html.matchAll(/<video\b[^>]*src="([^"]+)"[^>]*>([\s\S]*?)<\/video>/g)) {
        auditCaption(video[1], video[2]);
      }
      if (project.primaryCaption) {
        const caption = project.primaryCaption.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
        check(html.includes(caption), `Approved primary-media caption is not rendered: ${project.slug}`);
      }
      const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map(match => match[1].replace(/&amp;/g, '&'));
      renderedSourceLinks.push(...hrefs.filter(href => /^https:\/\//.test(href)));
      check(html.includes('id="case-title"'), `Case has no visible title: ${project.slug}`);
      renderedCases++;
    } catch (error) { failures.push(`Case render failed (${project.slug}): ${error.message}`); }
  }
} catch (error) { failures.push(`Site initialization failed: ${error.message}`); }
for (const [film, caption] of Object.entries(context.window.FILM_CAPTIONS)) {
  check(renderedCaptionSources.has(film), `Caption is not attached to a visible film: ${film}`);
  check(exists(film), `Captioned film is missing: ${film}`);
  check(exists(caption.src), `Caption track is missing: ${caption.src}`);
  if (!exists(film) || !exists(caption.src)) continue;
  const vtt = read(caption.src);
  check(vtt.startsWith('WEBVTT\n'), `Invalid WebVTT header: ${caption.src}`);
  check(!/NOTE|draft|\/tmp\/|\/Users\//i.test(vtt), `Editorial notes leaked into subtitles: ${caption.src}`);
  const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', path.join(root, film)], {encoding:'utf8'}));
  const seconds = stamp => stamp.split(':').reduce((total, value) => total * 60 + Number(value), 0);
  const cues = [...vtt.matchAll(/^(\d{2}:\d{2}:\d{2}\.\d{3}) --> (\d{2}:\d{2}:\d{2}\.\d{3})(?:[^\n]*)\n([^]*?)(?=\n\n|$)/gm)];
  check(cues.length > 0, `Empty caption track: ${caption.src}`);
  let previousEnd = 0;
  for (const cue of cues) {
    const start = seconds(cue[1]), end = seconds(cue[2]);
    check(start >= previousEnd && end > start && end <= duration + .05, `Caption overlap or out-of-film timing: ${caption.src} at ${cue[1]}`);
    check(cue[3].trim().length > 0 && cue[3].trim().split('\n').length <= 2, `Caption must have one or two readable lines: ${caption.src} at ${cue[1]}`);
    check(cue[3].trim().split('\n').every(line => line.length <= 42), `Subtitle line too long: ${caption.src} at ${cue[1]}`);
    previousEnd = end;
  }
}
// Each campaign player also exposes its selected source as a playback fallback.
const fallbackSources = projects.flatMap(project => project.sections.filter(section => section.type === 'campaign').map(section => section.variants[0].source.href));
check(renderedSourceLinks.length === sourceLinks.length + fallbackSources.length, 'Unexpected number of rendered source links');
const frequency = values => [...values.reduce((map, value) => map.set(value, (map.get(value) || 0) + 1), new Map())].sort();
check(JSON.stringify(frequency([...sourceLinks, ...fallbackSources])) === JSON.stringify(frequency(renderedSourceLinks)), 'Rendered campaign source links differ from canonical content');

const legacyCode = read('legacy-route.js');
function legacyDestination(route, query) {
  let destination;
  const legacyContext = {
    URL, URLSearchParams,
    document: { body: { dataset: { legacyRoute: route } } },
    window: { PORTFOLIO_PROJECTS: projects, location: {
      href: `https://ziad-sheh.github.io/portfolio/${route}.html${query}`,
      search: query, replace: value => { destination = value; },
    } },
  };
  vm.runInNewContext(legacyCode, legacyContext);
  return destination;
}
for (const project of projects) {
  check(legacyDestination('work', `?project=${project.slug}`) === `https://ziad-sheh.github.io/portfolio/index.html#project=${project.slug}`, `Legacy case URL does not preserve campaign: ${project.slug}`);
  check(read('work.html').includes(`index.html#project=${project.slug}`), `Legacy no-JS campaign link missing: ${project.slug}`);
}
check(legacyDestination('work', '?project=missing') === 'https://ziad-sheh.github.io/portfolio/index.html#work', 'Unknown legacy campaign does not return to the collection');
check(legacyDestination('about', '') === 'https://ziad-sheh.github.io/portfolio/index.html#about', 'Legacy About URL is broken');
for (const relative of ['fonts/Caveat-OFL.txt', 'fonts/DM-Sans-OFL.txt', 'fonts/Bricolage-Grotesque-OFL.txt', 'fonts/Alexandria-OFL.txt']) check(exists(relative), `Font licence missing: ${relative}`);

if (failures.length) {
  console.error(`Release verification failed (${failures.length} checks):\n${failures.map(message => '- ' + message).join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`Release verified: ${renderedCases} cases rendered, ${sourceLinks.length} source links preserved, ${localReferences.size} local dependencies found.`);
  console.log(`Legacy routes passed. ${deployedFiles.length} deployable files; ${(publishedBytes / 1024 ** 2).toFixed(1)} MiB. No symlinks, oversized files, local paths or draft controls.`);
  console.log('Pages exclusions checked statically. Browser interactions and the built/live Pages output require separate verification.');
}
