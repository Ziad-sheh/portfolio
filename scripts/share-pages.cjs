// Regenerate project deep links and the corresponding 1200 × 630 sharing cards.
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
process.chdir(root);
global.window = {};
require('../work-data.js');
require('../edition.js');
require('../choices.js');
const base = 'https://ziad-sheh.github.io/portfolio/';
const escape = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function entry({slug,title,client,sections},note) {
  const pages = sections.find(s=>s.type === 'bilingual')?.sources || [];
  const full = escape(`${client} · ${title} — Ziad Shehade`);
  const url = base+'work/'+slug+'.html';
  const target = '../index.html#project='+slug;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${full}</title>
  <meta name="description" content="${escape(note.lead)}">
  <link rel="canonical" href="${url}">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${full}">
  <meta property="og:description" content="${escape(note.lead)}">
  <meta property="og:image" content="${base}media/share/${slug}.jpg">
  <meta property="og:image:alt" content="${full}. ${escape(note.note)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <script>location.replace('${target}');</script>
</head>
<body>
  <h1>${full}</h1>${note.noteImage ? `\n  <img src="../${escape(note.noteImage)}" alt="${escape(note.note)}" style="max-width:100%;height:auto">` : ''}
  <p>${escape(note.lead)}</p>
  <p>${escape(note.part)}</p>${pages.map(source=>`\n  <p><a href="${escape(source.href)}">${escape(source.title)}</a></p>`).join('')}
  <p><a href="${target}">Open the project ↗</a></p>
</body>
</html>
`;
}

async function generate(){
  const only = process.argv.find(arg => arg.startsWith('--project='))?.slice(10);
  const projects = window.PORTFOLIO_PROJECTS.filter(p=>!only || p.slug === only);
  if (!projects.length) throw Error('Unknown project: '+only);
  fs.mkdirSync('work',{recursive:true});
  fs.mkdirSync('media/share',{recursive:true});
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page=await browser.newPage({viewport:{width:1200,height:630}});
    if (!only) await homeCard(page);
    if (process.argv.includes('--home')) return;
    if (!only || only === 'apple-mac-does-that') {
      await page.setViewportSize({width:1600,height:900});
      await page.goto(pathToFileURL(path.join(__dirname,'mac-display.html')).href);
      await page.evaluate(()=>document.fonts.ready);
      await page.screenshot({path:'media/apple-mac-does-that.jpg',quality:94});
      await page.setViewportSize({width:1200,height:630});
    }
    await page.goto(pathToFileURL(path.join(__dirname,'project-card.html')).href);
    for (const project of projects) {
      const {slug,title,client}=project;
      const info=window.EDITION[slug];
      const cover=window.COVER_CHOICES.find(item=>item.slug===slug);
      await projectCard(page,{title,client,cover,note:info.note,noteImage:info.noteImage});
      await page.screenshot({path:`media/share/${slug}.jpg`,quality:90});
      fs.writeFileSync(`work/${slug}.html`,entry(project,info));
    }
    console.log(projects.length+' share links and cards prepared');
  } finally { await browser.close(); }
}

async function homeCard(page) {
  await page.goto(pathToFileURL(path.join(__dirname,'share-card.html')).href);
  await page.evaluate(async html=>{
    const home = new DOMParser().parseFromString(html,'text/html');
    const name = home.querySelector('.opening h1');
    name.querySelector('.name-stop').before(document.createElement('br'), 'Shehade');
    document.querySelector('.autograph').append(name, home.querySelector('.autograph .hand'));
    await Promise.all(Array.from(document.images, image=>image.decode()));
    await document.fonts.ready;
  },fs.readFileSync('index.html','utf8'));
  await page.screenshot({path:'media/share-card.jpg',quality:92});
}

async function projectCard(page,data) {
  await page.evaluate(async ({title,client,cover,note,noteImage})=>{
    const q = s=>document.querySelector(s);
    q('section div').textContent=client;
    q('h1').textContent=title;
    const caption=q('figcaption');
    if (noteImage) {
      const capture = new Image();
      capture.src='../'+noteImage;
      capture.alt=note;
      await capture.decode();
      caption.replaceChildren(capture);
    } else {
      caption.textContent=note;
    }
    q('img').src='../'+cover.image;
    q('img').style.objectPosition=cover.position;
    await q('img').decode();
    await document.fonts.ready;
    for (let size=82;size>=44;size-=2) {
      q('h1').style.fontSize=size+'px';
      if (q('h1').scrollWidth<=480 && q('h1').offsetHeight<=294) break;
    }
    if (q('h1').scrollWidth>480 || q('figure').getBoundingClientRect().bottom>608) throw Error('Card overflows for '+title);
  },data);
}
generate().catch(e=>{console.error(e);process.exitCode=1;});
