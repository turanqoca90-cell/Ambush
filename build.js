// Joins the numbered files (01-..., 02-..., in name order) into index.html.  Run:  node build.js
// Looks in src/ first; if there is no src/ folder it uses the files next to this script,
// so a wrong upload folder can no longer break the deploy. Never overwrites index.html with nothing.
const fs=require('fs'),path=require('path');
const src=path.join(__dirname,'src');
const dir=fs.existsSync(src)&&fs.statSync(src).isDirectory()?src:__dirname;
const files=fs.readdirSync(dir).filter(f=>/^\d\d-/.test(f)).sort();
if(!files.length){console.log('WARNING: no numbered files found in '+dir+'; keeping the existing index.html');process.exit(0);}
fs.writeFileSync(path.join(__dirname,'index.html'),Buffer.concat(files.map(f=>fs.readFileSync(path.join(dir,f)))));
console.log('index.html built from '+files.length+' files in '+(dir===src?'src/':'repo root'));
