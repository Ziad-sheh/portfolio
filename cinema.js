// Each chapter is four seconds. The marks use the 1280 × 720 coordinates of
// the companion still, so they stay on the subject when a phone crops the film.
window.createCinema = function ({projects, openCase, motionAllowed}) {
  if (new URLSearchParams(location.search).get('v') === 'ink') return;
  const scenes = [
    {
      slug:'apple-relax-saudi', film:'Steady Steps',
      note:'She wobbles.\nThe shot doesn’t.',
      marks:'M650 148C596 119 541 166 543 221S574 310 621 298C688 280 683 167 632 150Q611 144 596 152 M502 173l-39-21 M534 126l-27-42 M568 113l-5-42',
    },
    {
      slug:'apple-watch-saudi',
      note:'For a second, you’re\ncatching your breath too.',
      marks:'M572 484Q628 503 700 474M575 504Q639 527 703 492 M722 455l48 8 M716 425l49-7 M722 476l25 17',
    },
    {
      slug:'lr-land-of',
      note:'Land Rover turned 70.\nThese still go to work.',
      marks:'M742 384C716 332 604 338 581 402S616 546 696 535C771 525 802 380 711 364 M755 363l34-51 M785 379l57-38 M802 404l37-3',
    },
    {
      slug:'fab-heartbeat',
      note:'The band and the engine\nplay the same beat.',
      marks:'M522 228l-20-41 M564 218l15-50 M596 226l37-41',
    },
    {
      slug:'apple-switchers',
      note:'We animated her face.\nWe kept her voice.',
      marks:'M729 334C664 320 662 399 719 408C771 414 791 337 707 333 M791 340l44-28 M797 369l46 4 M786 397l27 21',
    },
  ];
  const root = document.querySelector('#cinema');
  const q = selector => root.querySelector(selector);
  const video = q('video');
  const still = q('#still');
  const strip = q('.filmstrip');
  const play = q('#play-reel');
  const notes = q('#notes');
  const observation = q('#observation');
  const projectLink = q('#reel-case');
  const length = 4;
  let current = -1;
  let visible = false;
  let reading = false;
  let allowed = motionAllowed();
  let paused = !allowed || Boolean(navigator.connection?.saveData);
  let pendingSeek = null;
  let animation = 0;
  let request = 0;

  // Use the same heading and career information in both versions of the page.
  document.body.classList.add('cut');
  document.querySelector('meta[name="theme-color"]').content = '#110f1c';
  const heading = document.querySelector('.opening h1');
  heading.setAttribute('aria-label', 'Ziad Shehade');
  q('.signature').prepend(heading);
  document.querySelector('#prints').setAttribute('aria-label','Photographs');
  document.querySelector('.print-copy').hidden = false;
  root.hidden = false;
  const cards = scenes.map(({slug,film}, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cel';
    button.setAttribute('aria-label', 'Select ' + (film || projects.get(slug).title));
    button.innerHTML = `<img src="media/reel/thumb-${index}.jpg" alt="" width="160" height="90">`;
    button.addEventListener('click', () => select(index));
    strip.insertBefore(button, play);
    return button;
  });

  function showScene(index) {
    if (current === index) return;
    current = index;
    const scene = scenes[index];
    const project = projects.get(scene.slug);
    root.dataset.scene = index;
    still.src = `media/reel/frame-${index}.jpg`;
    cards.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    q('.reel-title').textContent = scene.film || project.title;
    q('.reel-credit').textContent = project.client + '  ·  ' + project.role;
    projectLink.setAttribute('aria-label', 'Open ' + project.title + ' by ' + project.client);
    q('.pencil path').setAttribute('d', scene.marks);
    observation.textContent = scene.note;
    strip.style.setProperty('--progress', '0');
  }

  function track() {
    if (video.paused || reading) return;
    if (!video.seeking && pendingSeek === null) {
      const time = video.currentTime;
      showScene(Math.min(scenes.length-1, Math.floor(time/length)));
      strip.style.setProperty('--progress', String((time % length)/length));
      root.classList.add('live');
    }
    animation = requestAnimationFrame(track);
  }

  function select(index) {
    showScene(index);
    root.classList.remove('live');
    pendingSeek = index * length;
    seek();
    sync();
  }

  function seek() {
    if (video.readyState < 1 || pendingSeek === null) return;
    video.currentTime = pendingSeek;
    pendingSeek = null;
  }

  function showPlayerState(playing) {
    play.setAttribute('aria-label', playing ? 'Pause reel' : 'Play reel');
    play.classList.toggle('running', playing);
  }

  function sync() {
    if (allowed !== motionAllowed()) {
      allowed = motionAllowed();
      paused = !allowed;
    }
    const active = ++request;
    if (!visible || document.hidden || reading || paused || document.querySelector('dialog[open]')) {
      video.pause();
      showPlayerState(false);
      return;
    }
    if (!video.src) video.src = 'media/reel/cut.mp4';
    seek();
    showPlayerState(true);
    video.play().catch(error => {
      if (request !== active || error.name === 'AbortError') return;
      paused = true;
      showPlayerState(false);
    });
  }

  function setNotes(value) {
    reading = value;
    notes.setAttribute('aria-expanded',String(reading));
    notes.querySelector('span').textContent = reading ? 'Hide notes' : 'Show notes';
    root.classList.toggle('reading',reading);
    observation.hidden = !reading;
    q('.signature').hidden = reading;
    sync();
  }

  video.addEventListener('loadedmetadata', seek);
  video.addEventListener('playing', () => {
    cancelAnimationFrame(animation);
    track();
  });
  video.addEventListener('pause', () => {
    cancelAnimationFrame(animation);
    showPlayerState(false);
  });
  video.addEventListener('error', () => {
    root.classList.remove('live');
    play.hidden = true;
    paused = true;
  });
  play.addEventListener('click', () => {
    paused = !video.paused && !reading;
    if (reading) setNotes(false);
    else sync();
  });
  notes.addEventListener('click', () => setNotes(!reading));
  projectLink.addEventListener('click', () => openCase(scenes[current].slug, projectLink));
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape' && reading) setNotes(false);
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    select((current + (event.key === 'ArrowRight' ? 1 : -1) + scenes.length) % scenes.length);
    cards[current].focus({preventScroll:true});
  });
  let touch;
  root.addEventListener('touchcancel', () => {touch = null;}, {passive:true});
  root.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 && !event.target.closest('a,button') ? event.touches[0] : null;
  },{passive:true});
  root.addEventListener('touchend', event => {
    if (!touch || event.touches.length) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > Math.max(48,Math.abs(dy)*1.7)) {
      select((current + (dx < 0 ? 1 : -1) + scenes.length) % scenes.length);
    }
  },{passive:true});
  showScene(0);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .28;
    sync();
  },{threshold:[0,.28]}).observe(root);
  function caseCover(project, choice, target) {
    if (target !== projectLink || scenes[current].slug !== project.slug) return choice;
    const selected = scenes[current].film;
    const film = selected && project.sections.filter(section => section.type === 'films')
      .flatMap(section => section.items).find(item => item.title === selected);
    const cover = {...choice, image:still.getAttribute('src')};
    if (film) {
      cover.source = film.src;
      cover.note = film.title + ' · ' + film.caption;
      cover.lead = project.deck;
    }
    return cover;
  }
  return {sync, caseCover};
};

// Match each print with its own setup, including after drag or keyboard selection.
window.showPrintIntro = function (slug) {
  const lines = {
    'apple-relax-saudi':['Dad had\ntwo sons.', 'And one favourite.'],
    'apple-switchers':['A perfect\nday.', 'Until she saw the photos.'],
    'lr-journey-rediscovery':['Two\nengineers.', 'One brought a camera.'],
  };
  const [heading, aside] = lines[slug];
  document.querySelector('.print-copy h2').textContent = heading;
  document.querySelector('.print-copy p').textContent = aside;
};
