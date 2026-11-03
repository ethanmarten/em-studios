import {mkdir,copyFile,cp,rm} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});await mkdir('dist',{recursive:true});
for(const file of ['index.html','styles.css','app.js','favicon.svg'])await copyFile(file,`dist/${file}`);
await cp('assets','dist/assets',{recursive:true});console.log('Built EM Studios → dist');
