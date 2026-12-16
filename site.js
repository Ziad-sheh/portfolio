const projects = new Map(window.PORTFOLIO_PROJECTS.map(project => [project.slug, project]));
const allChoices = window.COVER_CHOICES;
const choices = allChoices.filter(choice => !projects.get(choice.slug).parent);
const touches = window.PERSONAL_TOUCHES;
const behindTheScenes = window.BEHIND_THE_SCENES;
const imageDimensions = window.IMAGE_DIMENSIONS;
const imageSize = src => imageDimensions[src] ? `width="${imageDimensions[src].width}" height="${imageDimensions[src].height}"` : '';
const photoDialog = document.querySelector('#photo-dialog');
let photoIndex = 0;
let photoSet = [];
let surprisePool = [];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const grid = document.querySelector('#project-grid');
const caseDialog = document.querySelector('#case-dialog');
const reviewDialog = document.querySelector('#review-dialog');
const contactDialog = document.querySelector('#contact-dialog');
const escapeHtml = window.portfolioEscapeHtml;
const edition = window.EDITION;
const details = window.portfolioDetails;
const screening = document.querySelector('#screening');
let caseLifetime;
const siteTitle = document.title;
let motionPaused = reducedMotion.matches;
let heroVisible = true;
let currentProject = null;
let returnTarget = null;
let returnScroll = 0;
let hasCaseOrigin = false;
const moments = ['apple-relax-saudi', 'apple-switchers', 'lr-journey-rediscovery'].map(slug => choices.find(choice => choice.slug === slug));

function motionAllowed() { return !motionPaused; }

function syncMotionButton() {
  const button = document.querySelector('#motion-toggle');
  button.textContent = motionPaused ? 'Play motion' : 'Pause motion';
  button.setAttribute('aria-pressed', String(motionPaused));
  const body = document.querySelector('body');
  if (motionPaused) body.classList.add('motion-paused');
  else body.classList.remove('motion-paused');
  document.documentElement?.classList.toggle('motion-playing', !motionPaused && reducedMotion.matches);
}

const previewWanted = new WeakMap();

async function playPreview(video) {
  if (!video || motionPaused || document.hidden || caseDialog.open || reviewDialog.open || contactDialog.open || screening.open) return;
  previewWanted.set(video, true);
  try {
    await video.play();
    if (!previewWanted.get(video) || motionPaused || document.hidden || caseDialog.open || reviewDialog.open || contactDialog.open || !video.isConnected) pausePreview(video);
    else video.classList.add('playing');
  } catch { video.classList.remove('playing'); }
}

function pausePreview(video) { previewWanted.set(video, false); video.pause(); video.classList.remove('playing'); }

const heroDeck = window.createHeroDeck({
  stack: document.querySelector('.moment-stack'), moments, projects, brandMarkup: window.portfolioBrandMarkup,
  open: openCase, play: playPreview, pause: pausePreview,
  onSelect: window.showPrintIntro,
  canPlay: () => heroVisible && !motionPaused && !document.hidden && !caseDialog.open && !reviewDialog.open && !contactDialog.open && !screening.open,
  canAnimate: () => motionAllowed() && !document.hidden,
});
const cinema = window.createCinema?.({projects, openCase, motionAllowed});
function syncHero() { heroDeck.sync(); cinema?.sync(); }

// The two eyes on the i follow the pointer on the opening page only.
const eyes = document.querySelector('.eyes');
let gazeFrame = 0;
function lookAt(event) {
  if (!motionAllowed() || document.querySelector('dialog[open]')) return;
  if (cinema ? !cinema.portrait || window.scrollY > window.innerHeight : !heroVisible) return;
  if (gazeFrame) cancelAnimationFrame(gazeFrame);
  gazeFrame = requestAnimationFrame(() => {
    const bounds = eyes.getBoundingClientRect();
    const x = event.clientX - bounds.x - bounds.width/2;
    const y = event.clientY - bounds.y - bounds.height*.58;
    const distance = Math.max(90, Math.hypot(x,y));
    eyes.style.setProperty('--gaze', `translate(${x/distance*12}px,${y/distance*11}px)`);
    gazeFrame = 0;
  });
}
document.addEventListener('pointermove',event=>{ if(event.pointerType==='mouse') lookAt(event); });
document.addEventListener('pointerdown',lookAt,{passive:true});

new IntersectionObserver(entries => {heroVisible = entries[0].isIntersecting; syncHero();}, {threshold: 0.2}).observe(document.querySelector('.moment-stack'));
document.addEventListener('visibilitychange', () => {if (document.hidden) document.querySelectorAll('video').forEach(pausePreview); syncHero();});
reducedMotion.addEventListener('change', () => {motionPaused = reducedMotion.matches; syncMotionButton(); syncHero(); if (motionPaused) document.querySelectorAll('.project-cover video').forEach(pausePreview);});
document.querySelector('#motion-toggle').addEventListener('click', () => {
  motionPaused = !motionPaused;
  syncMotionButton();
  if (motionPaused) document.querySelectorAll('.project-cover video').forEach(pausePreview);
  syncHero();
});
syncMotionButton();

// Layout follows the approved sequence in choices.js. The index reuses these
// same elements so a change of view never reloads a player or changes the order.
const WALL = {
  'apple-relax-saudi':        ['poster', 12],
  'apple-across-markets':     ['print', 5, -2.5],
  'apple-switchers':          ['triptych', 7, 1.5],
  'apple-snaptacular':        ['billboard', 12, 2],
  'lr-journey-rediscovery':   ['archive', 7, -2],
  'apple-pay-riyadh':         ['print', 5, 3],
  'apple-mac-does-that':      ['displays', 6, -1.5],
  'apple-privacy':            ['displays', 6, 1.5],
  'lvqr-stayhome':            ['print', 5, -2],
  'apple-watch-saudi':        ['plate', 7],
  'apple-ipad-musical':       ['print', 5, 2.5],
  'apple-gaming':             ['plate', 7],
  'apple-arabic-localisation':['triptych', 12, -1],
  'velar-vr':                 ['poster', 12],
  'lr-land-of':               ['plate', 7],
  'lr-ramadan-2019':          ['print', 5, 2],
  'rrs-life-simple':          ['print', 5, -2.5],
  'lr-ready-more':            ['plate', 7],
  'fab-heartbeat':            ['plate', 7],
  'cn-gumball':               ['print', 5, 3],
};
const companionFrames = {
  'apple-switchers': ['assets/img/apple-switchers-khaled.jpg','assets/img/apple-switchers-ziad.jpg'],
  'apple-arabic-localisation': ['assets/img/apple-waiting-room.jpg','assets/img/apple-ultra.jpg'],
  'lr-journey-rediscovery': ['media/details/road.jpg'],
};
function extraFrames(slug) {
  return (companionFrames[slug]||[]).map(src=>`<img class="companion" loading="lazy" alt="" src="${src}" ${imageSize(src)}>`).join('');
}

// The little film and its neighbouring stills are from the same project.
function strip(index) {
  const moment = window.FILM_MOMENTS[index];
  const project = projects.get(moment.slug);
  const frames = [
    ['media/relax-ksa-bts.jpg','media/relax-bts.jpg'],
    ['media/details/airport.jpg','media/details/engineer.jpg'],
    ['media/grid/lvqr-stayhome.jpg','media/lvqr-stayhome.jpg']
  ][index];
  return `<aside class="film-break" aria-label="A detail from ${escapeHtml(project.title)}">
    <div class="strip-label"><span class="hand">${escapeHtml(moment.caption)}</span>
      <button type="button" class="moment-case" data-project="${moment.slug}">${escapeHtml(project.title)} ↗</button>
    </div>
    <div class="contact-strip">
      <img src="${frames[0]}" alt="" loading="lazy">
      <button class="moment-play" type="button" aria-label="Play six seconds of ${escapeHtml(project.title)}" aria-pressed="false">
        <img src="${moment.image}" alt="${escapeHtml(moment.alt)}" loading="lazy">
        <video src="${moment.clip}" preload="none" playsinline aria-hidden="true"></video><span class="play-badge">▶</span>
      </button><img src="${frames[1]}" alt="" loading="lazy">
    </div></aside>`;
}

function noteMarkup(copy) {
  if (!copy.noteImage) return escapeHtml(copy.note);
  return `<img src="${escapeHtml(copy.noteImage)}" alt="${escapeHtml(copy.note)}" ${imageSize(copy.noteImage)}>`;
}

function renderGrid() {
  document.querySelectorAll('.project-cover video').forEach(pausePreview);
  const filmBreaks = {'apple-switchers':0, 'apple-pay-riyadh':1, 'apple-watch-saudi':2};
  grid.innerHTML = `<div class="wall-grid">${choices.map(choice => {
    const project = projects.get(choice.slug);
    const [layout,span,turn=0] = WALL[choice.slug];
    const copy = edition[choice.slug];
    const line = window.PORTFOLIO_LINES.find(item=>item.slug===choice.slug);
    const image = choice.gridImage || choice.image;
    const clip = choice.gridClip || choice.clip;
    const after = filmBreaks[choice.slug];
    return `<article class="project-card wall-card ${layout}" data-campaign="${choice.slug}" style="--span:${span};--turn:${turn}deg">
      <figure class="wall-print">
        <button type="button" class="project-cover" data-project="${choice.slug}" aria-label="Open ${escapeHtml(project.title)}" style="--cover-position:${choice.gridPosition || choice.position};--cover-scale:${choice.gridScale || 1};--cover-origin:${choice.gridOrigin || '50% 50%'}">
          <img class="key-frame" src="${image}" alt="${escapeHtml(choice.gridAlt || choice.alt)}" ${imageSize(image)} loading="lazy">
          ${extraFrames(choice.slug)}
          ${clip ? `<video data-preview src="${clip}" loop muted playsinline preload="none" aria-hidden="true"></video>` : ''}
          <span class="open-hint">Take a look ↗</span>
        </button>
        <figcaption>
          ${line ? `<span class="outdoor-line" lang="ar" dir="rtl">${escapeHtml(line.line)}</span>` : ''}
          <div class="credit">
            <span class="client">${window.portfolioBrandMarkup(project.client)}</span>
            <div><h3><button type="button" data-project="${choice.slug}">${escapeHtml(project.title)}</button></h3>
            <p class="print-role"><span class="index-client">${escapeHtml(project.client)} · </span>${escapeHtml(project.role)}</p></div>
          </div>
          <p class="annotation hand">${noteMarkup(copy)}</p>
        </figcaption>
      </figure>
    </article>${after === undefined ? '' : strip(after)}`;
  }).join('')}</div>`;
  grid.querySelectorAll('[data-project]').forEach(button => button.addEventListener('click', () => openCase(button.dataset.project, button)));
  grid.querySelectorAll('.project-cover').forEach(button => {
    const video = button.querySelector('video');
    if (!video) return;
    button.addEventListener('pointerenter', e => { if (e.pointerType==='mouse') playPreview(video); });
    button.addEventListener('pointerleave', () => pausePreview(video));
    button.addEventListener('focus', () => playPreview(video));
    button.addEventListener('blur', () => pausePreview(video));
  });
  // On phones, let two prints play through once when they settle into view.
  // Leave sound, user playback and the compact index alone.
  if (window.matchMedia('(hover: none)').matches && !navigator.connection?.saveData) {
    const timers = new WeakMap();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const clip = entry.target;
        clearTimeout(timers.get(clip));
        if (entry.intersectionRatio < .65) {
          pausePreview(clip);
          continue;
        }
        timers.set(clip,setTimeout(()=>{
          if (grid.dataset.view !== 'wall' || !motionAllowed()) return;
          if ([...document.querySelectorAll('video')].some(v=>!v.paused && !v.muted)) return;
          clip.loop = false;
          clip.addEventListener('ended',()=>pausePreview(clip),{once:true});
          playPreview(clip);
          observer.unobserve(clip);
        },380));
      }
    },{threshold:[0,.65]});
    grid.querySelectorAll('.poster video,[data-campaign="apple-pay-riyadh"] video').forEach(v=>observer.observe(v));
  }
}

const viewButtons = document.querySelectorAll('.view-options button');
viewButtons.forEach(button=>button.addEventListener('click',()=>{
  grid.querySelectorAll('video').forEach(pausePreview);
  grid.dataset.view = button.dataset.view;
  viewButtons.forEach(item=>item.setAttribute('aria-pressed', String(item===button)));
}));

document.querySelector('#surprise-project').addEventListener('click', event => {
  // Refill after every project has had a turn, rather than repeating one by chance.
  if (!surprisePool.length) surprisePool = choices.map(choice => choice.slug);
  const pick = Math.floor(Math.random() * surprisePool.length);
  openCase(surprisePool.splice(pick, 1)[0], event.currentTarget);
});

function startListeningRoom() {
  const room = document.querySelector('#listening-room');
  room.innerHTML = details.coffee(true);
  details.bindCoffee(room,openCase);
  const film = screening.querySelector('video');
  const watch = document.querySelector('#full-film');
  watch.addEventListener('click', () => {
    document.querySelectorAll('video').forEach(pausePreview);
    screening.showModal();
    film.currentTime = 0;
    film.play().catch(() => {}); // Native controls remain available.
  });
  screening.querySelector('[data-dismiss]').addEventListener('click',()=>screening.close());
  screening.addEventListener('close',()=>{film.pause(); syncHero();});
  screening.querySelector('[data-screen-case]').addEventListener('click',()=>{
    screening.close();
    openCase('apple-relax-saudi',watch);
  });
}

// Keep audition clips, motion previews and full films from talking over each other.
document.addEventListener('play',event=>{
  const active = event.target;
  if (active.tagName !== 'VIDEO') return;
  document.querySelectorAll('video').forEach(other=>{
    if (other !== active && !other.paused && (!active.muted || other.muted)) pausePreview(other);
  });
},true);

grid.addEventListener('click', event => {
  const button = event.target.closest('.moment-play');
  if (!button) return;
  const v = button.querySelector('video');
  if (!v.paused) return v.pause();
  v.currentTime = 0;
  const mark = () => button.setAttribute('aria-pressed',String(!v.paused));
  v.onpause = v.onplay = mark;
  v.play().catch(mark);
});

function resourceLink(href, label) {
  return `<a class="resource-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(label)}</span><span class="resource-arrow" aria-hidden="true">↗</span></a>`;
}

function links(sources = []) {
  return sources.length ? `<div class="source-links">${sources.map(source => resourceLink(source.href, source.title)).join('')}</div>` : '';
}

function captionTracks(src) {
  const caption = window.FILM_CAPTIONS[src];
  if (!caption) return '';
  return `<track kind="subtitles" srclang="en" label="English" src="${escapeHtml(caption.src)}"${caption.default ? ' default' : ''}>`;
}

function filmMarkup(film) {
  return `<figure><video src="${escapeHtml(film.src)}" poster="${escapeHtml(film.poster || '')}" controls playsinline preload="none" aria-label="${escapeHtml(film.title || 'Campaign film')}">${captionTracks(film.src)}</video><figcaption>${film.title ? `<strong>${escapeHtml(film.title)}</strong>` : ''}${escapeHtml(film.caption || '')}${links(film.sources)}</figcaption></figure>`;
}

function campaignMarkup(section) {
  const film = section.variants[0];
  return `<section class="case-section campaign-chapter${section.standalone ? ' campaign-standalone' : ''}" id="campaign-${section.id}">
    ${section.standalone ? '' : `<header class="campaign-heading"><p class="hand">${escapeHtml(section.heading)}</p><h3 tabindex="-1">${escapeHtml(section.title)}</h3></header>`}
    <div class="film-versions" data-film-section="${section.id}">
      <div class="film-language-heading"><span>Watch in</span><span class="film-market" data-current-market aria-live="polite">${escapeHtml(film.market)} · ${escapeHtml(film.treatment)}</span></div>
      <div class="film-language-options" role="group" aria-label="${escapeHtml(section.title)} film language">${section.variants.map((variant, index) => `<button type="button" data-film-version="${index}" aria-pressed="${index === 0}" aria-controls="film-${section.id}">${escapeHtml(variant.language)}</button>`).join('')}</div>
      <video id="film-${section.id}" class="hero-media" src="${escapeHtml(film.src)}" poster="${escapeHtml(film.poster)}" controls playsinline preload="none" aria-label="${escapeHtml(section.title + ' · ' + film.language)}">${captionTracks(film.src)}</video>
      <p class="film-error" hidden>This film couldn’t load. <a href="${escapeHtml(film.source.href)}" target="_blank" rel="noopener noreferrer">Open the official source</a>.</p>
    </div>
    <details class="market-sources"><summary>Official campaign sources</summary>${links(section.variants.map(variant => variant.source).concat(section.sources || []))}</details>
    <div class="case-copy campaign-story"><h3>How it came together</h3><div>${section.paragraphs.map(paragraph => `<p>${escapeHtml(paragraph)}</p>`).join('')}</div></div>
  </section>`;
}

function bindCampaignFilms(project) {
  for (const section of project.sections.filter(section => section.type === 'campaign')) {
    const player = caseDialog.querySelector(`[data-film-section="${section.id}"]`);
    const video = player.querySelector('video');
    const error = player.querySelector('.film-error');
    video.addEventListener('error', () => { error.hidden = false; });
    player.querySelectorAll('[data-film-version]').forEach(button => button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      const film = section.variants[Number(button.dataset.filmVersion)];
      const time = video.currentTime;
      const resume = !video.paused && !video.ended;
      video.pause();
      player.querySelectorAll('[data-film-version]').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
      error.hidden = true;
      error.querySelector('a').href = film.source.href;
      video.innerHTML = captionTracks(film.src);
      video.poster = film.poster;
      video.src = film.src;
      video.setAttribute('aria-label', `${section.title} · ${film.language}`);
      video.onloadedmetadata = () => {
        if (time && time < video.duration) video.currentTime = time;
      };
      // A paused player with preload=none can otherwise lose the position
      // on a second language change before playback resumes.
      if (time > 0) video.preload = 'metadata';
      video.load();
      if (resume) video.play().catch(()=>{});
      player.querySelector('[data-current-market]').textContent = `${film.market} · ${film.treatment}`;
    }));
  }
}

function highlightedCopy(line, focus) {
  if (!focus) return escapeHtml(line);
  // Keep Arabic diacritics with their word and leave punctuation outside the mark.
  return line.split(/([\s.,،!?؟]+)/u).map(word =>
    focus.includes(word) ? `<mark>${escapeHtml(word)}</mark>` : escapeHtml(word)).join('');
}

function bilingualMarkup(section) {
  const buttons = section.items.map(({topic}, i) =>
    `<button type="button" data-pair="${i}" aria-pressed="${i === 0}" aria-controls="copy-pairs">${escapeHtml(topic)}</button>`).join('');
  const pairs = section.items.map((pair, i) => `
    <div class="copy-pair" ${i ? 'hidden' : ''}>
      <p lang="en"><span>${highlightedCopy(pair.en, pair.focus)}</span>${pair.answerEn ? `<strong>${escapeHtml(pair.answerEn)}</strong>` : ''}</p>
      <p lang="ar" dir="rtl"><span>${highlightedCopy(pair.ar, pair.focus)}</span>${pair.answerAr ? `<strong>${escapeHtml(pair.answerAr)}</strong>` : ''}</p>
      <p class="pair-note">${escapeHtml(pair.note)}</p>
    </div>`).join('');
  return `<section class="case-section bilingual" aria-labelledby="copy-title">
    <h3 id="copy-title">${escapeHtml(section.label)}</h3>
    <div class="pair-picker" role="group" aria-label="Compare the English and Arabic copy">${buttons}</div>
    <div id="copy-pairs" aria-live="polite" aria-atomic="true">${pairs}</div>
    ${links(section.sources)}
  </section>`;
}

function coverageItem(item) {
  const context = item.scope || (!item.href && item.author ? item.platform : '');
  return `<article class="coverage-item">
    <div class="source-label">${escapeHtml(item.kind)}<br>${escapeHtml(item.author || item.platform)}
      ${context ? `<p>${escapeHtml(context)}</p>` : ''}
    </div>
    <div>
      ${item.quote ? `<p>“${escapeHtml(item.quote)}”</p>` : ''}
      ${item.summary ? `<p>${escapeHtml(item.summary)}</p>` : ''}
      ${item.href ? resourceLink(item.href, item.linkLabel || 'View source') : ''}
    </div>
  </article>`;
}

function renderSection(section) {
  const label = section.label || section.heading || '';
  const friendlyLabels = {'The project':'How it came together', 'My role':'My part in it', 'Credits':'The team', 'Conversation & coverage':'Out in the world'};
  const heading = `<h3>${escapeHtml(friendlyLabels[label] || label)}</h3>`;
  if (section.type === 'bilingual') return bilingualMarkup(section);
  if (section.type === 'collection') return `<section class="case-section campaign-collection" aria-label="${escapeHtml(label)}"><div class="campaign-card-grid">${section.items.map(slug => {
    const project = projects.get(slug);
    const choice = allChoices.find(choice => choice.slug === slug);
    return `<article class="project-card" data-collection-project="${slug}"><figure class="cover-mount"><button type="button" class="project-cover" data-child-project="${slug}" aria-label="Open ${escapeHtml(project.title)}"><img src="${choice.image}" alt="${escapeHtml(choice.alt)}" ${imageSize(choice.image)}><span class="open-hint">Take a look ↗</span></button><figcaption class="project-annotation hand">${escapeHtml(touches[slug].note)}</figcaption></figure><div class="project-info"><h3><button type="button" data-child-project="${slug}">${escapeHtml(project.title)}</button></h3></div><p class="project-description">${escapeHtml(edition[slug].lead)}</p></article>`;
  }).join('')}</div></section>`;
  if (section.type === 'campaign') return campaignMarkup(section);
  if (section.type === 'social') return `<section class="case-section case-social">${heading}<p>${escapeHtml(section.intro)}</p><div class="social-films">${section.items.map(film => `<figure><video src="${escapeHtml(film.src)}" poster="${escapeHtml(film.poster)}" controls playsinline preload="none" style="aspect-ratio:${escapeHtml(film.aspect)}" aria-label="Health social film · ${escapeHtml(film.title)}"></video><figcaption>${escapeHtml(film.title)}<span>${escapeHtml(film.caption)}</span></figcaption></figure>`).join('')}</div>${links(section.sources)}</section>`;
  if (section.type === 'related') return `<section class="case-section case-related">${heading}<button type="button" class="resource-link" data-related-project="${escapeHtml(section.slug)}"><span><strong>${escapeHtml(section.title)}</strong><span class="related-description">${escapeHtml(section.description)}</span></span><span class="resource-arrow" aria-hidden="true">↗</span></button></section>`;
  if (section.type === 'links') return `<section class="case-section case-links">${heading}${links(section.items)}</section>`;
  if (section.type === 'copy') return `<section class="case-section case-copy">${heading}<div>${section.heading ? `<p><strong>${escapeHtml(section.heading)}</strong></p>` : ''}${(section.paragraphs || []).map(paragraph => `<p>${escapeHtml(paragraph)}</p>`).join('')}${links(section.sources)}</div></section>`;
  if (section.type === 'films') return `<section class="case-section case-films${section.layout === 'compact' ? ' case-films-compact' : ''}">${heading}<div class="film-grid ${section.items.length===1?'single':''}">${section.items.map(filmMarkup).join('')}</div></section>`;
  if (section.type === 'stills') return `<section class="case-section case-stills">${heading}<div class="still-grid">${section.items.map(item=>`<figure><img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.alt || '')}" ${imageSize(item.src)} loading="lazy">${item.caption?`<figcaption>${escapeHtml(item.caption)}</figcaption>`:''}</figure>`).join('')}</div></section>`;
  if (section.type === 'credits') return `<section class="case-section case-credits">${heading}<ul>${section.items.map(item=>`<li><strong>${escapeHtml(item.role)}</strong>${escapeHtml(Array.isArray(item.names)?item.names.join(', '):item.names)}</li>`).join('')}</ul></section>`;
  if (section.type === 'coverage') return `<section class="case-section case-coverage">
    ${heading}${section.intro ? `<p>${escapeHtml(section.intro)}</p>` : ''}
    ${section.items.map(coverageItem).join('')}
  </section>`;
  return '';
}

function btsMarkup(slug) {
  const bts = behindTheScenes[slug];
  if (!bts) return '';
  const media = bts.video
    ? `<figure class="bts-video"><video src="${bts.video}" poster="${bts.poster}" width="${bts.width}" height="${bts.height}" controls playsinline preload="none" aria-label="Switchers behind the scenes">${captionTracks(bts.video)}</video><figcaption>${escapeHtml(bts.caption)}</figcaption></figure>`
    : `<div class="bts-photo-grid">${bts.images.map((item,index)=>`<figure><button type="button" data-bts-photo="${index}" aria-label="View Relax behind-the-scenes photo ${index+1}"><img src="${item.src}" width="${item.width}" height="${item.height}" alt="${escapeHtml(item.alt)}" loading="lazy"><span class="photo-expand" aria-hidden="true">↗</span></button></figure>`).join('')}</div>`;
  return `<section class="case-section case-bts ${bts.video?'bts-with-video':'bts-with-photos'}" id="case-bts"><div class="bts-intro"><h3 class="hand" tabindex="-1">${escapeHtml(bts.heading)}</h3><p>${escapeHtml(bts.intro)}</p></div>${media}</section>`;
}

function showPhoto(index) {
  photoIndex = (index + photoSet.length) % photoSet.length;
  const item = photoSet[photoIndex];
  const img = document.querySelector('#photo-image');
  img.src = item.src;
  img.alt = item.alt;
  img.width = item.width;
  img.height = item.height;
  document.querySelector('#photo-caption').textContent = 'Relax, it’s iPhone · behind the scenes';
  document.querySelector('#photo-count').textContent = `${photoIndex+1} / ${photoSet.length}`;
  if (!photoDialog.open) {
    caseDialog.querySelectorAll('video').forEach(video=>video.pause());
    photoDialog.showModal();
  }
}
document.querySelector('#photo-close').addEventListener('click',()=>photoDialog.close());
document.querySelector('#photo-previous').addEventListener('click',()=>showPhoto(photoIndex-1));
document.querySelector('#photo-next').addEventListener('click',()=>showPhoto(photoIndex+1));
photoDialog.addEventListener('keydown',event=>{
  if (event.key==='ArrowLeft') { event.preventDefault(); showPhoto(photoIndex-1); }
  if (event.key==='ArrowRight') { event.preventDefault(); showPhoto(photoIndex+1); }
});

function bindShare(project) {
  const tools = caseDialog.querySelector('.share-tools');
  const share = tools.querySelector('.copy-project');
  const url = new URL('work/' + project.slug + '.html',location.href).href;
  const field = tools.querySelector('input');
  field.value = url;
  share.onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      share.textContent = 'Link copied ✓';
      setTimeout(()=>{share.textContent = 'Copy project link';},2100);
    } catch {
      field.hidden = false;
      field.select();
    }
  };
}

function nextChoice(project) {
  const parent = projects.get(project.parent);
  const siblings = parent
    ? parent.sections.find(section => section.type === 'collection').items.map(slug => allChoices.find(choice => choice.slug === slug))
    : choices;
  const index = siblings.findIndex(choice => choice.slug === project.slug);
  return siblings[(index + 1) % siblings.length];
}

function returnLabel(project) {
  if (project.parent) return projects.get(project.parent).title;
  if (reviewDialog.open) return 'My background';
  if (returnTarget?.id === 'reel-case') return 'Back to reel';
  if (returnTarget?.dataset?.story) return 'Back to Ziad';
  if (returnTarget?.closest?.('#listen')) return 'Back to the scene';
  if (returnTarget?.closest?.('#prints')) return 'Back to photos';
  return 'Back to work';
}

function caseMarkup(project, choice) {
  const heroFilm = choice.source.endsWith('.mp4') && !choice.crop ? choice.source : null;
  const heroMedia = heroFilm
    ? `<video class="hero-media" src="${escapeHtml(heroFilm)}" poster="${choice.image}" controls playsinline preload="none" aria-label="${escapeHtml(project.slug === 'cn-gumball' ? 'Gumball scene preview, silent' : project.title + ' film')}">${captionTracks(heroFilm)}</video>`
    : `<img class="hero-media" src="${choice.image}" alt="${escapeHtml(choice.alt)}" ${imageSize(choice.image)} style="object-position:${choice.position}">`;
  const extraPrimary = project.primaryFilm && project.primaryFilm !== heroFilm
    ? `<section class="case-section case-films"><h3>${escapeHtml(project.primaryLabel || 'The film')}</h3><div class="film-grid single">${filmMarkup({src:project.primaryFilm,poster:project.poster,title:project.primaryLabel || project.title,caption:project.primaryCaption})}</div></section>` : '';
  const copy = edition[project.slug];
  const sections = project.sections.filter(section => section.label !== 'My role').map(section => {
    const paragraphs = copy.story?.[section.type === 'campaign' ? 'campaign' : section.label];
    if (paragraphs) return {...section, paragraphs};

    if (section.type !== 'films' || !heroFilm) return section;
    return {...section, items:section.items.filter(item=>item.src!==heroFilm)};
  }).filter(section=>section.type!=='films'||section.items.length);
  const touch = touches[project.slug];
  const next = nextChoice(project);
  const nextProject = projects.get(next.slug);
  const heroCaption = project.slug === 'cn-gumball' ? 'Scene preview · silent' : project.slug === 'apple-switchers' ? 'Real voices. Animated selves.' : choice.note;
  const primaryCaption = project.primaryCaption && (!project.primaryFilm || project.primaryFilm === heroFilm) ? project.primaryCaption : '';
  const special = details.scenes[project.slug] || '';
  const isSwitchers = project.slug === 'apple-switchers';
  const story = sections.map((section,index) => renderSection(section) +
    (index === 0 && !isSwitchers ? btsMarkup(project.slug) : '')).join('');
  const chapterNav = project.layout === 'chapters' ? `<nav class="campaign-nav" aria-label="Campaigns in this collection">${sections.filter(section => section.type === 'campaign').map(section => `<button type="button" data-case-jump="campaign-${section.id}">${escapeHtml(section.title)} <span aria-hidden="true">↓</span></button>`).join('')}</nav>` : '';
  let hero = ['collection', 'campaign'].includes(project.layout) ? '' : project.layout === 'chapters' ? chapterNav : `<figure class="case-hero">${heroMedia}${heroCaption || primaryCaption ? `<figcaption>${heroCaption ? `<span>${escapeHtml(heroCaption)}</span>` : ''}${primaryCaption ? `<span class="media-context">${escapeHtml(primaryCaption)}</span>` : ''}</figcaption>` : ''}</figure>`;
  if (project.slug === 'velar-vr') hero = ''; // The navigable film replaces the static panorama.
  if (isSwitchers) hero = `<div class="session-pair">${hero}${btsMarkup(project.slug)}</div>`;
  // The line: the campaign line set large inside its case, with what it says and why it works.
  const line = (window.PORTFOLIO_LINES || []).find(item => item.slug === project.slug);
  const word = project.slug === 'apple-snaptacular' ? `<button type="button" class="word-button" aria-expanded="false" data-word>Take the word apart</button>
    <div hidden class="word-parts"><span lang="ar" dir="rtl">فوتو</span> photo <b>+</b> <span lang="ar" dir="rtl">خُرافي</span> fantastic</div>` : '';
  const lineBlock = line ? `<section class="case-section case-copy case-line"><h3>The line</h3><div><p class="case-line-text"${line.lang === 'ar' ? ' lang="ar" dir="rtl"' : ''}>${line.line.split('\n').map(escapeHtml).join('<br>')}</p>${word}<dl class="case-line-decode">${line.decode.map(([term, detail]) => `<div><dt>${escapeHtml(term)}</dt><dd>${escapeHtml(detail)}</dd></div>`).join('')}</dl></div></section>` : '';
  const backLabel = returnLabel(project) + ' ↖';
  const nextLink = project.layout === 'collection' ? '<button type="button" data-next>Next project →</button>' : `<button class="next-story" type="button" data-next aria-label="Next project: ${escapeHtml(nextProject.title)}"><span><span class="hand">one more?</span><strong>${escapeHtml(nextProject.title)}&nbsp;↗</strong></span><img src="${next.image}" alt="" ${imageSize(next.image)} loading="lazy" style="object-position:${next.position}"></button>`;
  const heading = `<h2 id="case-title" tabindex="-1">${escapeHtml(project.title)}</h2>`;
  const titleBlock = copy.noteImage
    ? `${heading}<div class="line-pick"><span class="hand">${escapeHtml(touch.chapter)}</span>${noteMarkup(copy)}</div>`
    : `<p class="case-sidenote hand">${escapeHtml(touch.chapter)}</p>${heading}`;
  return `<div class="case-front"><header class="case-head"><div class="case-title-group">${titleBlock}
    <div class="share-tools"><button class="copy-project" type="button">Copy project link</button>
    <button type="button" data-contact-open>Say hello ↗</button><input readonly hidden aria-label="Project link"></div>
    </div><div class="case-overview"><p class="case-deck">${escapeHtml(choice.lead || copy.lead)}</p><p class="my-part">${escapeHtml(copy.part)}</p><div class="case-facts"><p class="case-role">My role<strong>${escapeHtml(project.role || '')}</strong></p>${(project.meta || []).map(meta=>`<p class="case-role">${escapeHtml(meta.label)}<strong>${escapeHtml(meta.value === 'EU · CEMEA · Wider EMEA' ? 'Europe, Middle East & Africa' : meta.value)}</strong></p>`).join('')}</div>${behindTheScenes[project.slug] && !isSwitchers ? '<button class="bts-jump" type="button" data-bts-jump>Behind the scenes ↓</button>' : ''}</div></header>${hero}</div>${lineBlock}${special}${extraPrimary}${story}<div class="case-end"><button type="button" data-back>${escapeHtml(backLabel)}</button>${nextLink}</div>`;
}

async function openCase(slug, target, updateUrl = true) {
  const project = projects.get(slug);
  const choice = allChoices.find(item=>item.slug===slug);
  if (!project || !choice) {
    if (caseDialog.open) finishClose();
    history.replaceState(null, '', '#work');
    document.querySelector('#work').scrollIntoView();
    document.querySelector('#work-heading').focus({preventScroll:true});
    return;
  }
  const caseDepth = caseDialog.open ? (history.state?.caseDepth || 1) + 1 : 1;
  const parentOrigin = project.parent === currentProject ? project.parent : undefined;
  if (!caseDialog.open) {
    hasCaseOrigin = Boolean(target && updateUrl);
    returnTarget = target || document.querySelector('#work-heading');
    returnScroll = target ? window.scrollY : Math.max(0,document.querySelector('#work').getBoundingClientRect().top + window.scrollY - 28);
  }
  document.querySelectorAll('video').forEach(pausePreview);
  document.querySelectorAll('.playing').forEach(video=>video.classList.remove('playing'));
  const thumb = reviewDialog.open ? null : target?.querySelector('img');
  if (thumb && document.startViewTransition && motionAllowed()) thumb.style.viewTransitionName = 'selected-cover';
  const render = () => {
    if (thumb) thumb.style.viewTransitionName = '';
    caseLifetime?.abort();
    caseLifetime = new AbortController();
    caseDialog.dataset.campaignStyle = WALL[slug]?.[0] || 'print';
    caseDialog.dataset.slug = slug;
    const caseChoice = cinema?.caseCover(project, choice, target) || choice;
    document.querySelector('#case-content').innerHTML = caseMarkup(project, caseChoice);
    document.querySelector('#case-client').innerHTML = window.portfolioBrandMarkup(project.client);
    document.querySelector('#case-close').textContent = '← ' + returnLabel(project);
    document.querySelector('#case-next').textContent = project.parent ? 'Next campaign →' : 'Next project →';
    currentProject = slug;
    if (!caseDialog.open) caseDialog.showModal();
    caseDialog.scrollTop = 0;
    document.querySelector('#case-title').focus({preventScroll:true});
    const cover = caseDialog.querySelector('.hero-media');
    if (cover && thumb && document.startViewTransition && motionAllowed()) cover.style.viewTransitionName = 'selected-cover';
    caseDialog.querySelector('[data-back]').addEventListener('click', closeCase);
    caseDialog.querySelector('[data-next]').addEventListener('click', nextCase);
    details.bindCase(caseDialog, motionAllowed, caseLifetime.signal);
    if (slug === 'velar-vr') window.bindPanoramas(caseDialog,caseLifetime.signal);
    bindCampaignFilms(project);
    bindShare(project);
    caseDialog.querySelectorAll('[data-child-project]').forEach(button => button.addEventListener('click', () => {
      openCase(button.dataset.childProject, button);
    }));
    caseDialog.querySelectorAll('[data-case-jump]').forEach(button => button.addEventListener('click', () => {
      const section = caseDialog.querySelector(`#${button.dataset.caseJump}`);
      section.scrollIntoView({behavior:motionAllowed()?'smooth':'instant',block:'start'});
      section.querySelector('h3').focus({preventScroll:true});
    }));
    caseDialog.querySelectorAll('[data-related-project]').forEach(button => button.addEventListener('click', () => {
      openCase(button.dataset.relatedProject, null, false);
      history.replaceState({...history.state, project:currentProject}, '', '#project=' + currentProject);
    }));
    caseDialog.querySelector('[data-bts-jump]')?.addEventListener('click',()=>{
      const section=caseDialog.querySelector('#case-bts');
      section.scrollIntoView({behavior:motionAllowed()?'smooth':'instant',block:'start'});
      section.querySelector('h3').focus({preventScroll:true});
    });
    caseDialog.querySelectorAll('[data-bts-photo]').forEach(button=>button.addEventListener('click',()=>{
      photoSet=behindTheScenes[slug].images;
      showPhoto(Number(button.dataset.btsPhoto));
    }));
    caseDialog.querySelectorAll('video').forEach(video=>video.addEventListener('play',()=>{
      caseDialog.querySelectorAll('video').forEach(other=>{if(other!==video) other.pause();});
    }));
    if (updateUrl) history.pushState({project:slug, returnToWork:true, caseDepth, parent:parentOrigin},'', '#project='+slug);
    document.title = `${project.title} · ${project.client} — Ziad Shehade`;
  };
  if (thumb && document.startViewTransition && motionAllowed()) {
    const transition = document.startViewTransition(render);
    transition.ready.catch(()=>{});
    transition.updateCallbackDone.catch(()=>{});
    await transition.finished.catch(()=>{});
    const cover = caseDialog.querySelector('.hero-media');
    if (cover) cover.style.viewTransitionName = '';
  } else render();
}

function finishClose() {
  caseLifetime?.abort();
  document.title = siteTitle;
  if (photoDialog.open) photoDialog.close();
  caseDialog.querySelectorAll('video').forEach(video=>video.pause());
  caseDialog.close();
  currentProject = null;
  window.scrollTo({top:returnScroll,behavior:'instant'});
  if (returnTarget?.isConnected) returnTarget.focus({preventScroll:true});
  syncHero();
}

function closeCase() {
  const parent = projects.get(currentProject)?.parent;
  if (parent) {
    if (history.state?.parent === parent) history.back();
    else {
      openCase(parent, null, false);
      history.replaceState({...history.state, project:parent, parent:undefined}, '', '#project=' + parent);
    }
    return;
  }
  if (hasCaseOrigin && location.hash.startsWith('#project=') && history.state?.returnToWork) history.go(-(history.state.caseDepth || 1));
  else { history.replaceState(null, '', location.pathname + location.search + '#work'); finishClose(); }
}
function nextCase() {
  openCase(nextChoice(projects.get(currentProject)).slug, null, false);
  history.replaceState({...history.state, project:currentProject},'', '#project='+currentProject);
}
document.querySelector('#case-close').addEventListener('click', closeCase);
document.querySelector('#case-next').addEventListener('click', nextCase);
caseDialog.addEventListener('cancel', event=>{event.preventDefault(); closeCase();});
function syncRoute() {
  const legacySlug = location.hash.slice(1);
  if (projects.has(legacySlug)) history.replaceState(null, '', '#project=' + legacySlug);
  if (location.hash.startsWith('#project=')) {
    const slug = location.hash.slice(9);
    if (!caseDialog.open || currentProject !== slug) openCase(slug,null,false);
  } else if (caseDialog.open) finishClose();
}
window.addEventListener('popstate', syncRoute);
window.addEventListener('hashchange', syncRoute);

function careerExamples(examples) {
  return examples.map(example => {
    const choice = choices.find(item => item.slug === example.slug);
    return `<button type="button" class="career-example" data-example="${example.slug}" aria-haspopup="dialog">
      <img src="${choice.image}" alt="" width="152" height="100" loading="lazy">
      <span><strong>${escapeHtml(example.heading)} ↗</strong>${escapeHtml(example.detail)}</span></button>`;
  }).join('');
}

function backgroundNotes() {
  const background = window.PORTFOLIO_BACKGROUND;
  const sections = background.sections.filter(section => !cinema?.portrait || section.heading !== 'What I do').map(section => `<section><h3>${escapeHtml(section.heading)}</h3>${section.paragraphs.map(p=>`<p>${escapeHtml(p)}</p>`).join('')}${section.entries.length ? `<dl class="background-timeline">${section.entries.map(entry=>`<div><dt>${escapeHtml(entry.label)}</dt><dd>${escapeHtml(entry.detail)}</dd></div>`).join('')}</dl>` : ''}</section>`).join('');
  if (cinema?.portrait) return `<div class="review-body background-body">
    <header class="career-head"><h3>Ziad Shehade</h3><p>Associate Creative Director at <span class="nowrap">TBWA\\Media Arts Lab, Dubai</span></p></header>
    <p>I lead a team of writers, designers and art directors on Apple. I also build small tools that save us time.</p>
    <section><h3>What I do</h3>${careerExamples(background.examples)}</section>
    ${sections}<button class="background-contact" type="button" data-contact-open aria-haspopup="dialog">Say hello ↗</button></div>`;
  return `<div class="review-body background-body"><p class="hand background-hello">a little more about me.</p><h3>Words, people<br>and the work.</h3><p>${escapeHtml(background.deck)}</p>${sections}<button class="background-contact" type="button" data-contact-open aria-haspopup="dialog" aria-controls="contact-dialog">Say hello ↗</button></div>`;
}

function showBackground() {
  document.querySelectorAll('video').forEach(pausePreview);
  document.querySelectorAll('.playing').forEach(video=>video.classList.remove('playing'));
  document.querySelector('#review-content').innerHTML = backgroundNotes();
  if (!reviewDialog.open) reviewDialog.showModal();
  reviewDialog.scrollTop = 0;
}
reviewDialog.addEventListener('click', event => {
  const example = event.target.closest('[data-example]');
  if (example) openCase(example.dataset.example, example);
});
document.querySelectorAll('[data-bio-open]').forEach(button => button.addEventListener('click', showBackground));
document.querySelectorAll('[data-story]').forEach(link => link.addEventListener('click', event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openCase(link.dataset.story, link);
}));
document.querySelector('#review-close').addEventListener('click',()=>reviewDialog.close());
reviewDialog.addEventListener('close',syncHero);

document.addEventListener('click', event => {
  if (!event.target.closest('[data-contact-open]')) return;
  document.querySelectorAll('video').forEach(pausePreview);
  if (!contactDialog.open) contactDialog.showModal();
});
document.querySelector('#contact-close').addEventListener('click', () => contactDialog.close());
contactDialog.addEventListener('close', syncHero);
contactDialog.addEventListener('click', event => {
  if (event.target !== contactDialog) return;
  const bounds = contactDialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) contactDialog.close();
});

renderGrid();
startListeningRoom();
syncRoute();
