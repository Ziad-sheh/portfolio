// Small interactions built from the existing films. One instance can live on a
// wall print and another inside a case, so all lookups are relative to the print.
window.portfolioDetails = (() => {
  const intro = 'Dad’s favourite just dropped out of med school.';
  const focusImage = `<img src="media/details/favourite.jpg" alt="Two brothers in Dad’s photo. The brother in the background is out of focus." draggable="false" fetchpriority="high">
    <video src="media/details/focus.mp4" muted playsinline preload="none" aria-hidden="true"></video>
    <svg aria-hidden="true" viewBox="0 0 800 450" class="guide">
      <g transform="translate(430 74) rotate(-5)">
        <path class="stripe" d="M-9-35 L250-39 244-32 251-26 247-19 251-4 246 1 249 12 -10 10 -6 0 -13-7 -6-15 -12-23 -6-29Z"/>
        <text>tap his brother</text>
      </g>
      <path d="M600 83q10 52-51 93m8-28-11 31 32-6"/>
      <path class="ring" d="M546 207c-7-34-56-46-87-19-37 34-9 91 35 89 44-2 66-43 48-78-16-29-52-29-74-16"/>
    </svg><span class="again">↺ Again</span>`;

  function switchFocus(card, animate) {
    const button = card.querySelector('.focus-shot');
    const portrait = button.querySelector('img');
    const video = button.querySelector('video');
    const note = card.querySelector('.focus-note');
    const reset = button.dataset.state === 'done';
    function settle() {
      video.pause();
      video.removeAttribute('data-on');
      button.dataset.state = reset ? 'ready' : 'done';
      portrait.src = 'media/details/' + (reset ? 'favourite' : 'brother') + '.jpg';
      portrait.alt = reset ? 'Two brothers, the one at the back out of focus.' : 'Dad has put the other brother in focus.';
      note.textContent = reset ? intro : 'Dad took it well.';
      button.setAttribute('aria-label', reset ? 'Tap his brother to change focus' : 'Reset Dad’s photo');
    }
    if (button.dataset.state === 'playing') return;
    if (reset || !animate) return settle();
    button.dataset.state = 'playing';
    video.onplaying = () => video.setAttribute('data-on','');
    video.onended = settle;
    video.onpause = () => { if (button.dataset.state === 'playing') settle(); };
    video.currentTime = 0;
    video.play().catch(settle);
  }

  function coffee(home = false) {
    return `<section class="coffee" ${home ? 'id="listen"' : ''} aria-label="One exchange in two languages">
      <div class="coffee-inner">
        <figure class="coffee-print">
          <div class="coffee-scene">
            ${['en','ar'].map(lang => `<video data-voice="${lang}" src="media/details/coffee-${lang}.mp4" preload="none" playsinline ${lang === 'ar' ? 'hidden' : ''} aria-label="Coffee scene in ${lang === 'en' ? 'English' : 'Arabic'}" poster="media/apple-arabic-localisation.jpg"></video>`).join('')}
          </div>
          <figcaption><span>Apple · Health</span><span aria-live="polite" class="voice-status">One scene, two languages</span></figcaption>
        </figure>
        <div class="coffee-pitch">
          <h3>${home ? '<span>She only</span> ordered a coffee.' : 'Listen to the interruptions.'}</h3>
          <p>${home ? 'It came with a second opinion. Listen to how quickly the next stranger jumps in.' : 'Three different voices. Seven seconds to get a word in.'}</p>
          <div class="voice-buttons">${['English','Arabic'].map((name,i)=>`<button type="button" data-language="${i?'ar':'en'}" aria-pressed="false">Play in ${name}</button>`).join('')}</div>
          <details><summary>Read the English dialogue</summary>
            <blockquote>“You know, coffee spikes your cortisol.”<br>“Yeah, but it’s good for your liver.”<br>“Pro tip: magnetic hydration.”</blockquote>
          </details>
          ${home ? '<p>I directed the Arabic dub and worked with local teams on casting and performance across markets.</p>' : ''}
          ${home ? '<button class="hear-more" type="button" data-listen>Explore all eight versions ↗</button>' : ''}
        </div>
      </div>
    </section>`;
  }

  function bindCoffee(panel, open) {
    const status = panel.querySelector('.voice-status');
    panel.querySelector('[data-listen]')?.addEventListener('click', event => open('apple-health-localisation',event.currentTarget));
    panel.querySelectorAll('[data-language]').forEach(button => {
      const key = button.dataset.language;
      const lang = key === 'en' ? 'English' : 'Arabic';
      const video = panel.querySelector('[data-voice="'+key+'"]');
      const clear = () => {
        button.setAttribute('aria-pressed','false');
        button.textContent = 'Play in ' + lang;
        if (!video.hidden) status.textContent = lang;
      };
      video.addEventListener('pause', clear);
      video.addEventListener('ended', clear);
      button.addEventListener('click', () => {
        if (!video.paused) return video.pause();
        panel.querySelectorAll('video').forEach(other => {
          other.hidden = video !== other;
          if (other.hidden) other.pause();
        });
        video.currentTime = 0;
        button.setAttribute('aria-pressed','true');
        button.textContent = 'Stop ' + lang;
        status.textContent = lang + ' · with sound';
        video.play().catch(error => {
          if (error.name === 'AbortError') return;
          clear();
          status.textContent = 'Try the full film below.';
        });
      });
    });
  }

  const scenes = {
    'apple-relax-saudi': `<section class="case-section detail-pair slow">
      <div><h3>Would you give him a second look?</h3><p>The aunt in <em>The Matchmaker</em> has a trick up her sleeve.</p>
      <div class="actions"><button data-speed="2" type="button">Play faster</button><button data-speed="0.5" type="button">Slow him down</button></div></div>
      <video muted playsinline preload="none" poster="media/details/groom.jpg" src="media/details/groom.mp4" aria-label="The prospective groom turns towards the camera"></video></section>`,
    'lr-journey-rediscovery': `<section class="case-section diary">
      <div class="diary-image">
        <img src="media/details/road.jpg" alt="An archive view of a Land Rover driving across the desert">
        <img src="media/details/engineer.jpg" alt="One of the engineers remembering the journey, fifty years on">
      </div>
      <label><span>The archive</span><input type="range" aria-label="Dissolve from the archive to the interview" min="0" max="100" value="0"><span>Fifty years later</span></label>
      <p class="hand">slide through fifty years.</p></section>`,
    'lr-ramadan-2019': `<section class="case-section lower">
      <div><h3>A little humility.</h3><p>Scroll to lower the Land Rover, or use the slider.</p>
        <video preload="metadata" muted playsinline src="media/details/lower.mp4" poster="media/details/height.jpg" aria-label="The Land Rover lowers itself for a passenger"></video>
        <input type="range" min="0" max="100" value="0" aria-label="Lower the Land Rover"></div>
      </section>`,
    'apple-health-localisation': coffee(),
  };

  function bindCase(dialog, motion, signal) {
    const picker = dialog.querySelector('.pair-picker');
    if (picker) {
      const pairs = dialog.querySelectorAll('.copy-pair');
      const buttons = picker.querySelectorAll('[data-pair]');
      buttons.forEach((button, index) => button.addEventListener('click', () => {
        buttons.forEach((item, i) => {
          item.setAttribute('aria-pressed', String(i === index));
          pairs[i].hidden = i !== index;
        });
      }));
    }
    const coffeePanel = dialog.querySelector('.coffee');
    if (coffeePanel) bindCoffee(coffeePanel);
    const slow = dialog.querySelector('.slow');
    if (slow) {
      const film = slow.querySelector('video');
      slow.querySelectorAll('[data-speed]').forEach(button => button.onclick = () => {
        const at = film.paused ? 0 : film.currentTime;
        film.currentTime = at;
        film.playbackRate = Number(button.dataset.speed);
        film.play().catch(()=>{film.controls=true;});
      });
    }
    const diary = dialog.querySelector('.diary');
    if (diary) {
      const range = diary.querySelector('input');
      range.oninput = () => diary.style.setProperty('--later', range.value/100);
    }
    const lower = dialog.querySelector('.lower');
    if (lower) {
      const film = lower.querySelector('video');
      const slider = lower.querySelector('input');
      let manual = false;
      const seek = () => {
        if (film.readyState >= 1) film.currentTime = (film.duration - .05) * slider.value/100;
      };
      let previous = -1;
      const follow = () => {
        if (manual || !motion()) return;
        const rect = lower.getBoundingClientRect();
        slider.value = Math.max(0, Math.min(100, (dialog.clientHeight*.67 - rect.top) * 100 / (dialog.clientHeight*.58)));
        if (previous !== slider.value) seek();
        previous = slider.value;
      };
      dialog.addEventListener('scroll',follow,{passive:true,signal});
      film.addEventListener('loadedmetadata',seek);
      slider.oninput = () => {manual = true; if (!film.readyState) film.preload = 'auto'; seek();};
      follow();
    }
    const word = dialog.querySelector('[data-word]');
    if (word) word.onclick = () => {
      const on = word.getAttribute('aria-expanded') !== 'true';
      word.setAttribute('aria-expanded',String(on));
      word.textContent = on ? 'Put it back together' : 'Take the word apart';
      dialog.querySelector('.word-parts').hidden = !on;
      dialog.querySelector('.case-line-text').classList.toggle('marked',on);
    };
  }
  return {intro, focusImage, switchFocus, coffee, bindCoffee, scenes, bindCase};
})();
