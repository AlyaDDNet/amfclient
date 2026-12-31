import { readdir,readFile } from 'node:fs/promises';
import { join } from 'node:path';
const files=await readdir('dist/assets');
const html=await readFile('dist/index.html','utf8');
const csp=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/i)?.[1]??'';
for(const directive of ["default-src 'self'","base-uri 'self'","object-src 'none'","script-src 'self'","connect-src 'self'","upgrade-insecure-requests"])if(!csp.includes(directive))throw new Error(`Production CSP directive is missing: ${directive}`);
if(!html.includes('<meta name="referrer" content="strict-origin-when-cross-origin"'))throw new Error('Production referrer policy is missing.');
if(files.some(f=>/\.(?:js|css)\.map$/i.test(f)))throw new Error('JavaScript and CSS source maps must not be deployed.');
for(const name of files.filter(f=>/\.(js|css)$/.test(f))){const text=await readFile(join('dist/assets',name),'utf8');for(const secret of ['__dev/route','__dev/site-content','Редактируемый раздел','Редактор маршрута','point-camera','LOCAL DEVELOPMENT ONLY','#route-editor'])if(text.includes(secret))throw new Error(`Developer editor leaked into production: ${name} / ${secret}`);}
if(files.some(f=>f.startsWith('editor-')))throw new Error('Editor chunk in production');
const content=JSON.parse(await readFile('dist/site-sections.json','utf8'));
if(content.sections.length!==7)throw new Error('Expected seven persistent content frames in production.');
for(const section of content.sections){
  if(!section.title?.startsWith('i18n:content.')||!section.subtitle?.startsWith('i18n:content.')||!section.cards.length)throw new Error(`Localized section content is missing: ${section.id}`);
  for(const breakpoint of ['desktop','tablet','mobile']){
    const profile=section.layout?.[breakpoint]??{};
    const parentId=section.layoutRemoved?.includes('nova-panel')?section.layoutItems?.find(item=>item.type==='panel'&&!section.layoutRemoved.includes(item.id))?.id:'nova-panel';
    if(!profile[parentId])throw new Error(`Outer frame is missing for ${section.id}/${breakpoint}`);
    for(const id of ['title','subtitle',...section.cards.map((_,i)=>`card-${i}`),...section.actions.map((_,i)=>`action-${i}`)]){
      if(!profile[id]||profile[id].coordinateSpace!=='parent'||profile[id].parentId!==parentId)throw new Error(`Content is not placed inside its outer frame: ${section.id}/${breakpoint}/${id}`);
    }
  }
}
const download=content.sections.find(section=>section.id==='download');
const expectedDownloads=[
  ['i18n:download.windows','https://github.com/AlyaDDNet/AMF-Client/releases/download/v2.1.1/AMFClient-2.1.1-Nova-Windows-x64-Release-Portable.zip'],
  ['i18n:download.linux','https://github.com/AlyaDDNet/AMF-Client/releases/download/v2.1.1/AMFClient-2.1.1-Nova-Linux-x86_64-Release-Portable.tar.gz'],
  ['i18n:download.android','https://github.com/AlyaDDNet/AMF-Client/releases/download/v2.1.1/AMFClient-2.1.1-Nova-Android-Universal-Release.apk'],
];
if(download?.actions?.length!==4||download.actions.slice(0,3).some((action,index)=>action.download!==true||action.label!==expectedDownloads[index]?.[0]||action.href!==expectedDownloads[index]?.[1]))throw new Error('The three direct AMF Client 2.1 platform downloads are missing or out of order.');
if(download.actions[3]?.href!=='https://github.com/AlyaDDNet/AMF-Client/releases/tag/v2.1.1'||download.actions[3]?.label!=='i18n:download.github'||download.actions[3]?.download===true)throw new Error('The existing GitHub release link is missing from the download frame.');
for(const breakpoint of ['desktop','tablet','mobile'])for(let index=0;index<4;index++){
  const action=download.layout?.[breakpoint]?.[`action-${index}`];
  if(!action||action.coordinateSpace!=='parent'||action.parentId!=='nova-panel')throw new Error(`Platform download button layout is missing: ${breakpoint}/action-${index}`);
}
const androidUrl=expectedDownloads[2][1];
if(!html.includes(`href="${androidUrl}" download`)||!html.includes('data-i18n="desktopOnly.apkNote"'))throw new Error('The mobile gate Android APK download and platform note are missing.');
if((html.match(/href="https:\/\/discord\.gg\/ZZGGnBvJeK"/g)??[]).length!==2)throw new Error('The desktop and mobile Discord links are missing.');
const bundleText=(await Promise.all(files.filter(f=>f.endsWith('.js')).map(f=>readFile(join('dist/assets',f),'utf8')))).join('\n');
for(const [,url] of expectedDownloads)if(!bundleText.includes(url))throw new Error(`The platform download URL was not retained in the production bundle: ${url}`);
console.log('Production check passed: editor code is absent, seven localized content frames are configured for three breakpoints, all three AMF Client 2.1 platform downloads are direct, GitHub and Discord links are retained, and the mobile gate exposes the Android APK with an iPhone/iPad compatibility note.');
