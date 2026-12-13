// Original studies in stress, vowels and comic timing. No client work or tracking.
(() => {
  const studio = document.querySelector('#studio');
  const studies = [
    ['مَلِك','malik','A king','One person wears the crown.'],
    ['مَلَك','malak','An angel','One small mark, and he has wings.'],
    ['مُلْك','mulk','A kingdom','Now you have the whole kingdom.']
  ];
  const emphasis = [
    ['I','Someone else did.'],['didn’t','I’m still denying it.'],['say','A look seemed enough.'],
    ['we','You’re welcome to go.'],['should','I said we could.'],['leave.','I suggested moving to another table.']
  ];
  const short = [
    ['I’m downstairs.','أنا تحت.'],
    ['Me too.','وأنا كمان.'],
    ['Where?','وين؟'],
    ['By your lift.','عند مصعدك.'],
    ['I’m by yours.','وأنا عند مصعدك.']
  ];
  studio.innerHTML = `<div class="studio-inner">
    <div class="studio-head"><div><p class="hand">personal experiments</p><h2 id="studio-title">Off the brief.</h2></div>
      <div class="studies" role="group" aria-label="Choose an experiment">
        <button type="button" data-study="0" aria-pressed="true">Three letters</button>
        <button type="button" data-study="1" aria-pressed="false">Say that again</button>
        <button type="button" data-study="2" aria-pressed="false">Downstairs</button>
      </div>
    </div>
    <article class="study vowels">
      <div class="vowel-type"><span lang="ar" dir="rtl"></span><small></small></div>
      <div><h3></h3><p aria-live="polite"></p>
        <div class="actions" role="group" aria-label="Choose a pronunciation">${studies.map(([word],i)=>`<button type="button" lang="ar" dir="rtl" data-read="${i}">${word}</button>`).join('')}</div>
        <span class="hand">change the vowels.</span>
      </div>
    </article>
    <article class="study stress" hidden>
      <p class="hand">put the emphasis on a different word.</p>
      <h3>${emphasis.map(([word],i)=>`<button type="button" data-stress="${i}">${word}</button>`).join(' ')}</h3>
      <p class="subtext" aria-live="polite"></p>
    </article>
    <article class="study lift" hidden>
      <div class="cinema" aria-label="Downstairs, a silent short">
        <div class="lift-scene" aria-hidden="true">
          ${['A','B'].map(name=>`<div class="elevator"><span>${name}</span><div class="doors"></div><i></i></div>`).join('')}
        </div>
        <p class="dialogue" aria-live="polite"></p>
      </div>
      <div class="director"><h3>Downstairs</h3><p>A very short film in five messages.</p>
        <div class="actions"><button type="button" class="roll">▶ Play · 12s</button><button type="button" class="cut">Next line</button></div>
        <button class="dub" type="button">Watch in Arabic</button>
      </div>
    </article>
  </div>`;
  const q = sel => studio.querySelector(sel);
  function select(key, idx) {
    studio.querySelectorAll('[data-'+key+']').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset[key] === idx)));
  }
  function vowel(idx) {
    select('read',idx);
    const [arabic,latin,title,note] = studies[idx];
    q('.vowel-type span').textContent=arabic;
    q('.vowel-type small').textContent=latin;
    q('.vowels h3').textContent=title;
    q('.vowels p').textContent=note;
  }
  function stress(idx) {
    select('stress',idx);
    q('.subtext').textContent=emphasis[idx][1];
  }
  let line = -1, language = 0, timer;
  const cinema = q('.cinema');
  function render() {
    const title = language ? 'تحت' : 'Downstairs';
    q('.dialogue').textContent = line < 0 ? title : short[line][language];
    q('.dialogue').lang=language ? 'ar' : 'en';
    q('.dialogue').dir=language ? 'rtl' : 'ltr';
    cinema.dataset.speaker = line < 0 ? 'title' : line%2 ? 'b':'a';
    cinema.classList.toggle('reveal',line===4);
  }
  function stop() {
    clearTimeout(timer);
    timer = null;
    q('.roll').textContent = line===4 ? '↺ Replay' : line<0 ? '▶ Play · 12s' : '▶ Continue';
  }
  function run() {
    line = (line+1) % short.length;
    render();
    q('.roll').textContent = 'Ⅱ Pause';
    timer=setTimeout(line===4 ? stop : run,[2500,2100,1800,2700,2900][line]);
  }
  studio.addEventListener('click', event=>{
    const button = event.target.closest('button');
    if (!button) return;
    const {study,read,stress:word} = button.dataset;
    if (study!==undefined) {
      stop();
      select('study',+study);
      studio.querySelectorAll('.study').forEach((s,i)=>s.hidden = i!==+study);
    }
    if (read!==undefined) vowel(+read);
    if (word!==undefined) stress(+word);
    if (button.matches('.cut')) {line=(line+1)%short.length;render();stop();}
    if (button.matches('.roll')) timer ? stop() : run();
    if (button.matches('.dub')) {
      language=1-language;
      button.textContent=language?'Watch in English':'Watch in Arabic';
      render();
    }
  });
  new IntersectionObserver(entries=>{if(!entries[0].isIntersecting) stop();}).observe(cinema);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  vowel(0); stress(2); render();
})();
