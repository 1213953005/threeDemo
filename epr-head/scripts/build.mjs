import {build} from 'vite';
import {readFile,writeFile, mkdir} from 'node:fs/promises';
import path from 'node:path';

await build({base:'./',build:{modulePreload:false,outDir:'dist',assetsInlineLimit:2_000_000}});
let html=await readFile('dist/index.html','utf8');
const script=html.match(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/);
const css=html.match(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/);
if(!script||!css)throw new Error('Expected one bundled script and one stylesheet');
const js=await readFile(path.join('dist',script[1]),'utf8');
const style=await readFile(path.join('dist',css[1]),'utf8');
html=html.replace(script[0],'').replace(css[0],()=>'<style>'+style+'</style>');
const licenses=await Promise.all(['three','delaunator','robust-predicates'].map(async pkg=>pkg+'\n'+await readFile('node_modules/'+pkg+'/LICENSE','utf8')));
html=html.replace('</body>',()=>'<script type="module">\n'+js.replace(/<\/script/gi,'<\\/script')+'\n</script>\n<!--\n'+licenses.join('\n')+'\n-->\n</body>');
await mkdir('offline',{recursive:true});
await writeFile('offline/epr-head.html',html);
