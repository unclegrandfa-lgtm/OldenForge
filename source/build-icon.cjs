// SPDX-License-Identifier: MIT
// Optional. Rebuild forge.ico from the same local SVG the header uses.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const edge=process.argv[2]||path.join(process.env['ProgramFiles(x86)'],'Microsoft/Edge/Application/msedge.exe');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'oldenforge-icon-'));
const svg=fs.readFileSync(path.join(root,'app/forge.svg')).toString('base64');
const sizes=[16,20,24,32,40,48,64,96,128,256];
const html=path.join(temp,'icon.html');
fs.writeFileSync(html,`<!doctype html><body><img src="data:image/svg+xml;base64,${svg}">
<script>
onload=()=>{
 for(const size of ${JSON.stringify(sizes)}){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  canvas.getContext('2d').drawImage(document.images[0],0,0,size,size);
  const out=document.createElement('pre');
  out.textContent=canvas.toDataURL().split(',')[1];
  document.body.append(out);
 }
};
</script>`);
const result=spawnSync(edge,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking',
 '--user-data-dir='+path.join(temp,'profile'),'--dump-dom',pathToFileURL(html).href],{windowsHide:true,encoding:'utf8',timeout:30000});
if(result.error)throw result.error;
const images=Array.from(result.stdout.matchAll(/<pre>([^<]+)<\/pre>/g),m=>Buffer.from(m[1],'base64'));
if(result.status!==0||images.length!==sizes.length)throw Error('Edge could not render the application icon');
const head=Buffer.alloc(6+16*sizes.length);
head.writeUInt16LE(1,2);head.writeUInt16LE(sizes.length,4);
let offset=head.length;
images.forEach((png,i)=>{
 const size=sizes[i],pos=6+16*i;
 if(png.readUInt32BE(16)!==size||png.readUInt32BE(20)!==size)throw Error('Wrong icon dimensions');
 head[pos]=head[pos+1]=size%256;
 head.writeUInt16LE(1,pos+4);head.writeUInt16LE(32,pos+6);
 head.writeUInt32LE(png.length,pos+8);head.writeUInt32LE(offset,pos+12);offset+=png.length;
});
fs.writeFileSync(path.join(root,'forge.ico'),Buffer.concat([head,...images]));
console.log('forge.ico',sizes.join(', '));
