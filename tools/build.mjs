import { readFileSync, writeFileSync, mkdirSync, readdirSync, lstatSync, rmSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { miniatures } from '../src/miniatures.mjs';
import assert from 'node:assert/strict';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const config = JSON.parse(readFileSync('project-config.json','utf8'));
const { shop, price } = config;
assert(/^https:\/\/zhanyinkeji\.site\/shop\/[A-Za-z0-9]+$/.test(shop),'Check shop URL');
assert(/^\d+(\.\d{1,2})?$/.test(price),'Check price');
const source = name => readFileSync('src/' + name,'utf8').replaceAll('\r\n','\n');
const repeat = (count, make) => Array.from({length:count}, (_,i) => make(i)).join('');
const pins = repeat(24,i => `<use href="#contact" x="${i*7.4|0}" y="${(i*3.96).toFixed(1)}"/>`);
const motes = repeat(54,i => `<circle cx="${(i*173+42)%558+61}" cy="${(i*i*47+67*i+188)%486+55}" r="${i%5===0?1.75:0.85}" opacity="${i%3===0?0.87:0.5}"/>`);
const processor = source('processor.svg').replace('{{pins}}',pins).replace('{{motes}}',motes);
const icons=source('icons.svg');
const parts = { shop,price,icons,processor,...miniatures() };
for (const [,name] of icons.matchAll(/<symbol id="i-([\w-]+)"/g)) {
  parts[name] = `<svg class="icon i-${name}" aria-hidden="true" viewBox="0 0 24 24" focusable="false"><use href="#i-${name}"/></svg>`;
}
const html = source('index.html').replace(/{{(\w+)}}/g,(_,key) => {
  assert(Object.hasOwn(parts,key),`Unknown template field: ${key}`);
  return parts[key];
});
assert(!html.includes('{{'),'Unresolved fields');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size,'Duplicate id');
for(const [,id] of html.matchAll(/(?:href="#|url\(#)([\w-]+)/g)) assert(ids.includes(id),`Missing target ${id}`);
assert.equal(html.split(shop).length-1,4,'Visible shop plus all three visit links required');
const qr = readFileSync('src/shop.png');
assert.equal(qr.subarray(1,4).toString(),'PNG');
assert.equal(source('qr-target.txt').trim(),shop,'Recreate QR with python tools/qr.py');
const files = {'index.html':html,'site.js':source('site.js'),'site.css':source('site.css'),'mark.svg':source('mark.svg'),'shop.png':qr,'_headers':source('_headers')};
const report={};
mkdirSync('public',{recursive:true});
for(const item of readdirSync('public')) {
  assert(Object.hasOwn(files,item) && lstatSync('public/'+item).isFile(),`Unexpected publish file: ${item}`);
}
for (const [name,body] of Object.entries(files)) {
  if (typeof body==='string') {
    assert(!/(?:github_pat_|gh[pousr]_[A-Za-z0-9_]{12}|Bearer\s+\S+|drop_token=|BEGIN PRIVATE KEY|[a-z]:\\Users\\)/i.test(body),`Private material: ${name}`);
    assert(!/https?:\/\/(?!www\.w3\.org\/|zhanyinkeji\.site\/)/i.test(body),`Unexpected network location in ${name}`);
  }
  report[name]={bytes:Buffer.byteLength(body),gzip:gzipSync(body).length};
}
for (const [name,body] of Object.entries(files)) writeFileSync('public/'+name,body);
mkdirSync('output/checks',{recursive:true});
const dataUrl = (file,type) => 'data:'+type+';base64,'+Buffer.from(files[file]).toString('base64');
const offline=html.replace('<link rel="stylesheet" href="./site.css">',()=>`<style>${files['site.css']}</style>`)
  .replace('  <script src="./site.js" defer></script>\n','')
  .replace('</body>',()=>`<script>${files['site.js']}</script></body>`)
  .replaceAll('./shop.png',dataUrl('shop.png','image/png')).replaceAll('./mark.svg',dataUrl('mark.svg','image/svg+xml'));
writeFileSync('output/店铺导航页.html',offline);
// GitHub Pages serves this tracked directory directly from the main branch.
rmSync('docs',{recursive:true,force:true});
mkdirSync('docs',{recursive:true});
for (const name of ['index.html','site.css','site.js','mark.svg','shop.png']) writeFileSync('docs/'+name,files[name]);
writeFileSync('docs/.nojekyll','');
for (const name of ['index.html','site.css','site.js','mark.svg','shop.png']) assert(readFileSync('docs/'+name).equals(Buffer.isBuffer(files[name]) ? files[name] : Buffer.from(files[name])),'Pages copy differs: '+name);
const bytes=Object.values(report).reduce((n,row)=>n+row.bytes,0);
writeFileSync('output/checks/deploy-report.json',JSON.stringify({target:config.deployment.target,build:'pass',bytes,files:report,requiredEnv:[],network:'no external assets',deployment:'not part of build'},null,2));
writeFileSync('output/checks/frontend-report.json',JSON.stringify({routes:['/'],components:['Header','ShopEntry','ProcessorStack','PackageList','FAQ','CopyDock','QrDialog'],stack:config.stack,dependencies:[],assets:'Original inline SVG; local QR; system Chinese fonts',breakpoints:[359,410,555,800,945,1100],interactionTesting:'See browser-report.json'},null,2));
console.table(report);
console.log(`Built ${Object.keys(files).length} release files, ${bytes} bytes, plus offline preview.`);
