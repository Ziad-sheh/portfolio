// Run with Playwright and Chrome against the local Pages-shaped preview.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = 'http://127.0.0.1:' + Number(process.argv[2] || 4174) + '/portfolio/';
const errors = [];

async function check(browser,width,height,reduce) {
  const touch = width<=430;
  const page = await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
    reducedMotion:reduce?'reduce':'no-preference'});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if (r.status()>=400) errors.push(r.status()+' '+r.url());});
  page.setDefaultTimeout(6500);
  const q = selector=>page.locator(selector).first();
  const activate = async selector => {
    const target=q(selector);
    await target.scrollIntoViewIfNeeded();
    if(touch) await target.tap();
    else await target.click();
  };
  const go = async slug=>{
    await page.goto(base+'#project='+slug);
    await page.waitForFunction(s=>document.querySelector('#case-dialog').open &&
      document.querySelector('.share-tools input').value.endsWith('/'+s+'.html'),slug);
  };
  const playing = selector=>page.waitForFunction(s=>{
    const v=document.querySelector(s);
    return v && !v.paused && v.readyState>=2 && v.currentTime>0;
  },selector);
  const visible = selector=>q(selector).waitFor({state:'visible'});
  const closed = selector=>q(selector).waitFor({state:'hidden'});
  const slide = async (selector,value)=>q(selector).evaluate((el,n)=>{
    el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}));
  },value);
  // Avoid touching the system clipboard.
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.testLink=s}}));
  await page.goto(base);
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('[data-campaign]').count(),20);
  assert.equal(await page.locator('.film-break').count(),3);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  console.log('Checking',width,reduce?'reduced motion':'normal motion');
  const reel = '#cinema video';
  const chapters = [
    'apple-relax-skating','apple-watch-saudi','lr-land-of','fab-heartbeat','apple-switchers-tahani'
  ];
  await visible('#intro h1');
  assert.match(await q('#intro h1').textContent(),/Shehade/);
  assert.equal(await page.locator('h1:visible').count(),1);
  await activate('#turn-print');
  await visible('#turn-print[aria-pressed="true"]');
  assert.equal(await q('.photo-caption').textContent(),'Me at work.');
  await activate('#turn-print');
  assert.equal(await q('.photo-caption').textContent(),'My work photo.');
  const stories = ['apple-snaptacular','apple-ipad-musical','apple-relax-saudi'];
  assert.deepEqual(await page.locator('#intro [data-story]').evaluateAll(links => links.map(a => a.hash)), stories.map(slug => '#project=' + slug));
  for (const slug of stories) {
    await activate(`#intro [data-story="${slug}"]`);
    await visible(`#case-dialog[data-slug="${slug}"]`);
    assert.equal(await q('#case-close').textContent(),'← Back to Ziad');
    assert.equal(await q('[data-back]').textContent(),'Back to Ziad ↖');
    if (slug === 'apple-relax-saudi') assert.match(await q('.case-hero video').getAttribute('src'), /apple-relax-favourite-son\.mp4$/);
    await activate(slug === 'apple-relax-saudi' ? '[data-back]' : '#case-close');
    await closed('#case-dialog');
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.story),slug);
  }
  await activate('#intro [data-bio-open]');
  await visible('.career-head');
  assert.equal(await page.locator('#review-dialog [data-example]').count(),3);
  for (const slug of ['apple-pay-riyadh','apple-switchers','apple-across-markets']) {
    await activate(`[data-example="${slug}"]`);
    await visible(`#case-dialog[data-slug="${slug}"]`);
    await activate('#case-close');
    await closed('#case-dialog');
    await visible('#review-dialog');
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.example),slug);
  }
  await activate('#review-close');
  await activate('.watch-cut');
  await playing(reel);
  await visible('.film-thought');
  await activate('#notes');
  await visible('#observation');
  assert(await q(reel).evaluate(v=>v.paused));
  await activate('#notes');
  await playing(reel);
  await page.goto(base+'?v=cut');
  await visible('#cinema h1');
  await closed('#intro');
  console.log('Portrait, writing samples, career links and personal reel passed');
  if (reduce) {
    assert.equal(await q(reel).getAttribute('src'),null);
  } else {
    await playing(reel);
    await activate('#play-reel');
    assert(await q(reel).evaluate(v=>v.paused));
  }
  await activate('#notes');
  await visible('#observation');
  for (const [i,film] of chapters.entries()) {
    await activate(`.cel:nth-child(${i+1})`);
    assert.equal(await q('.cel[aria-pressed=true] img').getAttribute('src'),`media/reel/thumb-${i}.jpg`);
    assert.equal(await q('#still').getAttribute('src'),`media/reel/frame-${i}.jpg`);
    assert(await q(reel).evaluate(v=>v.paused));
    await activate('#reel-case');
    await visible('#case-dialog');
    assert.equal(await q('#case-dialog .hero-media').getAttribute('src'),`assets/video/${film}.mp4`);
    assert.equal(await page.locator(`#case-dialog video[src="assets/video/${film}.mp4"]`).count(),1);
    await activate('#case-close');
    await closed('#case-dialog');
    await visible('#observation');
    assert(await q(reel).evaluate(v=>v.paused));
  }
  await q('.cel[aria-pressed=true]').press('ArrowRight');
  assert.equal(await q('#cinema').getAttribute('data-scene'),'0');
  await activate('#play-reel');
  await closed('#observation');
  await playing(reel);
  await q(reel).evaluate(v=>{v.currentTime=3.91;});
  await page.waitForSelector('#cinema[data-scene="1"].live');
  await activate('.hello-top');
  await visible('#contact-dialog');
  assert(await q(reel).evaluate(v=>v.paused));
  await activate('#contact-close');
  await playing(reel);
  await activate('.into-work');
  await page.waitForFunction(()=>document.querySelector('#cinema video').paused);
  await page.goto(base+'?v=ink');
  await closed('#cinema');
  await visible('.opening h1');
  await page.goto(base);
  console.log('Reel, notes, linked films, playback and alternate opening passed');
  await activate('.hello-top');
  await visible('#contact-dialog a[href^="mailto"]');
  await activate('#contact-close');
  await activate('#hero-project');
  await visible('.focus-shot[data-state="done"]');
  await activate('#hero-project');
  await visible('.focus-shot[data-state="ready"]');
  for(const index of [2,1,0]) {
    const negative = '[data-print="'+index+'"]';
    await activate(negative);
    await visible(negative+'[aria-pressed="true"]');
    assert.equal(await page.locator('.negatives [aria-pressed="true"]').count(),1);
  }
  await visible('[data-slot="0"] .focus-shot');
  assert.match(await q('.print-copy h2').textContent(),/Dad/);
  await activate('#full-film');
  await playing('#screening video');
  await activate('[data-screen-case]');
  await visible('.slow');
  await activate('.copy-project');
  assert.equal(await page.evaluate(()=>window.testLink),base+'work/apple-relax-saudi.html');
  await activate('.share-tools [data-contact-open]');
  await visible('#contact-dialog');
  await page.keyboard.press('Escape');
  await closed('#contact-dialog');
  await activate('[data-speed="0.5"]');
  await playing('.slow video');
  assert.equal(await q('.slow video').evaluate(v=>v.playbackRate),.5);
  await activate('[data-speed="2"]');
  assert.equal(await q('.slow video').evaluate(v=>v.playbackRate),2);
  await activate('[data-bts-photo]');
  await activate('#photo-next');
  await activate('#photo-close');
  await activate('#case-close');
  await closed('#case-dialog');
  await activate('#next-moment');
  await visible('[data-slot="0"] [aria-label="Open Switchers"]');
  await activate('#hero-project');
  await visible('.session-pair');
  await activate('#case-close');
  await closed('#case-dialog');
  console.log('Opening, contact, credits, speed and film deck passed');
  await activate('#listen [data-language="en"]');
  await playing('#listen [data-voice="en"]');
  await activate('#listen [data-language="ar"]');
  await playing('#listen [data-voice="ar"]');
  assert(await q('#listen [data-voice="en"]').evaluate(v=>v.paused&&v.hidden));
  await activate('[data-listen]');
  await visible('.film-versions');
  assert.equal(await page.locator('[data-film-version]').count(),8);
  const main = '.film-versions video';
  await q(main).evaluate(async v=>{v.muted=true;await v.play();v.currentTime=12;});
  await page.waitForFunction(()=>document.querySelector('.film-versions video').currentTime>=12);
  for (let i=1;i<8;i++) {
    await activate('[data-film-version="'+i+'"]');
    await playing(main);
    await page.waitForFunction(()=>document.querySelector('.film-versions video').currentTime>=11.9);
  }
  await q(main).evaluate(v=>v.pause());
  await activate('[data-film-version="0"]');
  await page.waitForFunction(()=>document.querySelector('.film-versions video').currentTime>=11.9);
  assert(await q(main).evaluate(v=>v.paused));
  await activate('#case-close');
  await visible('.campaign-collection');
  await activate('[data-child-project="apple-iphone-launch-localisation"]');
  await visible('.film-versions');
  await activate('#case-close');
  await visible('.campaign-collection');
  await activate('#case-close');
  await closed('#case-dialog');
  console.log('Both coffee clips, eight full versions and collection history passed');
  await activate('.moment-play');
  await playing('.moment-play video');
  await activate('.moment-case');
  await visible('#case-dialog');
  await activate('#case-close');
  await closed('#case-dialog');
  await activate('.project-cover[data-project="apple-snaptacular"]');
  await activate('[data-word]');
  await visible('.word-parts');
  await activate('[data-word]');
  await closed('.word-parts');
  await activate('#case-next');
  await closed('[data-word]');
  await go('lr-journey-rediscovery');
  await slide('.diary input',100);
  assert.equal(await q('.diary-image img+img').evaluate(el=>getComputedStyle(el).opacity),'1');
  await go('lr-ramadan-2019');
  await q('.lower').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
  if (!reduce) await page.waitForFunction(()=>Number(document.querySelector('.lower input').value)>80);
  await slide('.lower input',55);
  await page.waitForFunction(()=>document.querySelector('.lower video').currentTime>2 && document.querySelector('.lower video').currentTime<3);
  await go('velar-vr');
  assert.equal(await page.locator('.panorama').count(),2);
  for(let i=0;i<2;i++){
    const panel=page.locator('.panorama').nth(i);
    await panel.locator('.start').click();
    await panel.locator('video').evaluate(v=>new Promise(resolve=>{
      if(v.currentTime>0) return resolve();
      v.addEventListener('timeupdate',resolve,{once:true});
    }));
    await panel.locator('canvas').waitFor({state:'visible'});
    await panel.locator('.start').click();
    await panel.locator('[data-turn="1"]').click();
    await panel.locator('.view').press('ArrowLeft');
    await panel.locator('.reset-view').click();
    await panel.locator('.cc').click();
    assert.equal(await panel.locator('.cc').getAttribute('aria-pressed'),'false');
    assert(!/couldn/.test(await panel.locator('.hint').textContent()));
  }
  console.log('Wall, word, diary, lowering and both panoramas passed');
  await page.goto(base+'#work');
  await activate('button[data-view="index"]');
  assert.equal(await page.locator('[data-campaign] .project-cover:visible').count(),20);
  assert.equal(await page.locator('.index-client:visible').count(),touch ? 20 : 0);
  await closed('.film-break');
  await activate('[data-campaign="apple-mac-does-that"] h3 button');
  await visible('.bilingual');
  assert.match(await q('.my-part').textContent(), /lead copywriter.*team/);
  assert.match(await q('.case-deck').textContent(), /screensaver/);
  assert.deepEqual(await page.locator('.bilingual a').evaluateAll(links=>links.map(a=>a.href)),[
    'https://www.apple.com/ae/mac/mac-does-that/',
    'https://www.apple.com/ae-ar/mac/mac-does-that/'
  ]);
  for (const i of [1,2,0]) {
    await activate(`[data-pair="${i}"]`);
    assert.equal(await page.locator('.copy-pair:visible').count(),1);
    assert.equal(await q('.pair-picker [aria-pressed=true]').getAttribute('data-pair'),String(i));
    await visible('.copy-pair:visible [lang="ar"][dir="rtl"]');
    assert.match(await q('.copy-pair:visible [lang="en"]').textContent(),[/does that/,/home/,/transfer/][i]);
  }
  await activate('.copy-project');
  assert.equal(await page.evaluate(()=>window.testLink),base+'work/apple-mac-does-that.html');
  await activate('#case-next');
  await visible('#case-dialog[data-slug="apple-privacy"]');
  const pick = q('.line-pick img');
  await pick.evaluate(img => img.decode());
  assert.equal(await pick.getAttribute('src'), 'media/apple-privacy-safari.png');
  assert(await pick.evaluate(img => img.getBoundingClientRect().bottom <= innerHeight &&
    Math.abs(img.width * img.naturalHeight / img.naturalWidth - img.height) < 1));
  assert.equal(await q('[data-campaign="apple-privacy"] .annotation img').getAttribute('src'), await pick.getAttribute('src'));
  assert.deepEqual(await page.locator('.bilingual a').evaluateAll(links=>links.map(a=>a.href)),[
    'https://www.apple.com/ae/privacy/', 'https://www.apple.com/ae-ar/privacy/'
  ]);
  for (const lang of ['en','ar']) {
    const text = await q(`.copy-pair:visible [lang="${lang}"]`).innerText();
    assert.equal(text.trim().split(/\s+/).length,7);
  }
  for (const [i,word] of [[1,'أثراً'],[2,'يعالج'],[0,'يخصّها']]) {
    await activate(`[data-pair="${i}"]`);
    assert.equal(await q('.copy-pair:visible [dir="rtl"] mark').textContent(),word);
    assert(await q('#case-dialog').evaluate(el=>el.scrollWidth<=innerWidth));
  }
  await activate('.copy-project');
  assert.equal(await page.evaluate(()=>window.testLink),base+'work/apple-privacy.html');
  await activate('#case-close');
  await closed('#case-dialog');
  await activate('[data-campaign="apple-pay-riyadh"] h3 button');
  await visible('#case-dialog');
  await activate('#case-close');
  await closed('#case-dialog');
  await activate('button[data-view="wall"]');
  await visible('.film-break');
  await page.goto(base+'#about');
  await visible('.career-story');
  for (const slug of ['lr-journey-rediscovery','apple-across-markets','apple-relax-saudi','apple-privacy']) {
    await activate(`#about [data-story="${slug}"]`);
    await visible(`#case-dialog[data-slug="${slug}"]`);
    await activate('#case-close');
    await closed('#case-dialog');
  }
  await activate('#background-open');
  await visible('#review-dialog');
  await activate('#review-close');
  console.log('Wall, index and background passed');
  const slugs=await page.evaluate(()=>window.PORTFOLIO_PROJECTS.map(item=>item.slug));
  for(const slug of slugs){
    if(!touch){
      await page.goto(base+'work/'+slug+'.html',{waitUntil:'commit'});
      await page.waitForURL(base+'index.html#project='+slug);
    } else await go(slug);
    await visible('#case-dialog');
    assert.equal(await q('.share-tools input').inputValue(),base+'work/'+slug+'.html');
    await page.evaluate(()=>document.fonts.ready);
    assert(await q('#case-dialog').evaluate(el=>el.scrollWidth<=innerWidth),slug+' overflows');
  }
  await page.close();
  console.log(slugs.length,'cases passed at',width);
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    await check(browser,390,844,false);
    await check(browser,1366,840,true);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
