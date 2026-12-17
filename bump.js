/* bump.js — move the Crew Pay Decoder to a new build number.
 *
 *   node bump.js 139
 *
 * Three things have to change together or an update reaches nobody:
 *
 *   index.html   var BUILD='build NNN'      what the running app believes it is
 *   version.txt  build NNN                  what the update check compares against
 *   sw.js        V='paydecoder-build-NNN'   the cache name; unchanged means the worker
 *                                           keeps serving the old page forever
 *
 * This already went wrong once on CargoDecode: a banner was added to index.html without
 * bumping anything, GitHub Pages served the new file for weeks, and every installed app
 * compared version.txt to its own BUILD, saw the same string, and never fetched. The
 * change was live and invisible. Run this instead of editing the three by hand.
 */
const fs=require('fs');
const n=(process.argv[2]||'').replace(/[^0-9]/g,'');
if(!n){ console.error('usage: node bump.js <number>    e.g. node bump.js 139'); process.exit(1); }

const want='build '+n;
let html=fs.readFileSync('index.html','utf8');
const DECL=/var BUILD='(build \d+)'/;        // the declaration, not the two regex
                                             // literals inside the updater that search a
                                             // downloaded page for this same shape
const cur=(html.match(DECL)||[])[1];
if(!cur){ console.error('index.html has no BUILD line'); process.exit(1); }
if(cur===want){ console.error('already on '+want); process.exit(1); }

// one authoritative BUILD declaration only — a second would make "which wins" a coin toss
const hits=(html.match(/var BUILD='build \d+'/g)||[]);
if(hits.length!==1){ console.error('expected exactly 1 BUILD line, found '+hits.length); process.exit(1); }

html=html.replace(DECL, "var BUILD='"+want+"'");

let sw=fs.readFileSync('sw.js','utf8');
const swCur=(sw.match(/V='([^']+)'/)||[])[1];
sw=sw.replace(/V='[^']+'/, "V='paydecoder-build-"+n+"'");

// refuse to ship a page that will not parse or that has duplicate element ids
let bad=0, scripts=0;
for(const m of html.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)){
  scripts++; try{ new Function(m[1]); }catch(e){ bad++; console.error('  SYNTAX in script '+scripts+': '+e.message); }
}
const ids={}; let dup=0;
for(const s of (html.match(/\sid="[^"]+"/g)||[])){ const k=s.slice(5,-1); ids[k]=(ids[k]||0)+1; }
for(const k of Object.keys(ids)) if(ids[k]>1){ dup++; console.error('  DUPLICATE id: '+k); }
if(bad||dup){ console.error('refusing to write: '+bad+' syntax error(s), '+dup+' duplicate id(s)'); process.exit(1); }

fs.writeFileSync('index.html', html);
fs.writeFileSync('sw.js', sw);
fs.writeFileSync('version.txt', want+'\n');
console.log('  index.html   '+cur+' -> '+want);
console.log('  sw.js        '+swCur+' -> paydecoder-build-'+n);
console.log('  version.txt  '+want);
console.log(scripts+' scripts, 0 syntax errors, 0 duplicate ids');
