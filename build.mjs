import {mkdir,copyFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const f of ['index.html','note.html','note.js','review.js','app.js','style.css','_headers','_routes.json'])await copyFile(f,'dist/'+f);
