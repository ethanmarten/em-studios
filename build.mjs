import {mkdir,copyFile,cp,rm} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});await mkdir('dist',{recursive:true});
for(const file of ['index.html','styles.css','app.js','studio.js','translations.json','favicon.svg','robots.txt','sitemap.xml'])await copyFile(file,`dist/${file}`);
await cp('assets','dist/assets',{recursive:true});console.log('Built EM Studios → dist');

await cp('services','dist/services',{recursive:true});
await cp('tools','dist/tools',{recursive:true});
