const $=id=>document.getElementById(id), view=$('view'), set=$('set');
const themes={light:['#f3f6f4','#ffffff','#14231d','#0f7a5a'],dark:['#15171c','#22252d','#eeeeee','#7c6cf0']};
const def={name:'ปักรูป',theme:'light',ac:'#0f7a5a',font:'IBM Plex Sans Thai',w:220,gap:12,r:16,title:true,style:'plain',lay:'masonry',auto:false,ov:true,wm:true,px:'',pb:'',pin:''};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let S={...def,...load('pk_set',{})}, saved=load('pk_saved',[]);
if(!themes[S.theme])S.theme='light';
let items=[],cols=[],heights=[],q='',en='',page=1,run=0,cur;

function apply(){
 const t=themes[S.theme], s=document.documentElement.style;
 ['--bg','--card','--ink'].forEach((k,i)=>s.setProperty(k,t[i]));
 s.setProperty('--ac',S.ac);s.setProperty('--r',S.r+'px');s.setProperty('--gap',S.gap+'px');s.setProperty('--font',`'${S.font}'`);
 $('brand').textContent=document.title=S.name;
 document.body.classList.toggle('notitle',!S.title);
 document.body.classList.toggle('card',S.style=='card');
 document.body.classList.toggle('square',S.lay=='square');
 layout();
}
function layout(){
 const n=Math.max(2,Math.floor($('grid').clientWidth/S.w));
 cols=[];heights=Array(n).fill(0);$('grid').replaceChildren();
 for(let i=0;i<n;i++){const c=document.createElement('div');c.className='col';cols.push(c);$('grid').append(c)}
 items.forEach(put);
}
function put(x){
 const o=$('ori').value;
 if(o&&(o=='v')!=(x.ratio>1))return;
 const i=heights.indexOf(Math.min(...heights)), f=document.createElement('figure'), m=new Image(), c=document.createElement('figcaption');
 f.tabIndex=0;m.src=x.thumb;m.alt=x.title;m.loading='lazy';m.onerror=()=>f.remove();
 c.textContent=x.title;f.append(m,c);f.onclick=()=>show(x);f.onkeydown=e=>e.key=='Enter'&&show(x);
 cols[i].append(f);heights[i]+=S.lay=='square'?1:x.ratio||1;
}
const get=async(u,o)=>{const r=await fetch(u,o);if(!r.ok)throw r.status;return r.json()};
const e=encodeURIComponent;
const jsonp=u=>new Promise((ok,no)=>{const n='fk'+Date.now(),el=document.createElement('script'),end=()=>{clearTimeout(t);el.remove();window[n]=()=>{}},t=setTimeout(()=>{end();no('timeout')},8000);window[n]=d=>{end();ok(d)};el.onerror=()=>{end();no('error')};el.src=u+'&jsoncallback='+n;document.head.append(el)});
const sources={
 Pinterest:{on:()=>S.pin&&$('sort').value=='rel'&&page==1,run:async()=>{const o={headers:{Authorization:'Bearer '+S.pin}},api='https://api.pinterest.com/v5/search/';let d;
  try{d=await get(`${api}partner/pins?term=${e(q)}&country_code=TH&limit=10`,o)}catch{d=await get(`${api}pins?query=${e(q)}`,o)}
  return (d.items||[]).map(p=>{const m=p.media?.images||{},i=m['600x']||Object.values(m)[0];return i&&{thumb:i.url,full:(m['1200x']||i).url,title:p.title||'',lic:'ตรวจที่ต้นฉบับ',src:'https://www.pinterest.com/pin/'+p.id+'/',ratio:i.height/i.width}}).filter(Boolean)}},
 Flickr:{on:()=>$('sort').value=='new'&&page==1,run:async()=>(await jsonp(`https://www.flickr.com/services/feeds/photos_public.gne?format=json&tagmode=all&tags=${e(en.toLowerCase().split(/\s+/).join(','))}`)).items.map(p=>({thumb:p.media.m,full:p.media.m.replace('_m.','_b.'),title:p.title,by:(p.author.match(/\("(.*)"\)/)||[])[1],lic:'ตรวจที่ต้นฉบับ (อาจสงวนลิขสิทธิ์)',src:p.link,ratio:.75}))},
 Openverse:{on:()=>S.ov&&$('sort').value=='rel',run:async()=>(await get(`https://api.openverse.org/v1/images/?q=${e(en)}&page=${page}&page_size=20`)).results.map(p=>({thumb:p.thumbnail||p.url,full:p.url,title:p.title||'',by:p.creator,lic:'CC '+p.license,src:p.foreign_landing_url,ratio:p.height/p.width}))},
 Wikimedia:{on:()=>S.wm,run:async()=>{const d=await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=30&gsroffset=${(page-1)*30}&gsrsearch=${e('filetype:bitmap '+en)}${$('sort').value=='new'?'&gsrsort=create_timestamp_desc':''}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=500`);
  return Object.values(d.query?.pages||{}).sort((a,b)=>a.index-b.index).map(p=>{const i=p.imageinfo[0];return{thumb:i.thumburl,full:i.url,title:p.title.replace(/^File:|\.\w+$/g,''),by:(i.extmetadata.Artist?.value||'').replace(/<[^>]*>/g,''),lic:i.extmetadata.LicenseShortName?.value,src:i.descriptionurl,ratio:i.height/i.width}})}},
 Pexels:{on:()=>S.px&&$('sort').value=='rel',run:async()=>(await get(`https://api.pexels.com/v1/search?query=${e(q)}&locale=${q==en?'en-US':'th-TH'}&per_page=40&page=${page}`,{headers:{Authorization:S.px}})).photos.map(p=>({thumb:p.src.medium,full:p.src.original,title:p.alt||'',by:p.photographer,lic:'Pexels License',src:p.url,ratio:p.height/p.width}))},
 Pixabay:{on:()=>S.pb,run:async()=>(await get(`https://pixabay.com/api/?key=${e(S.pb)}&q=${e(q)}&lang=${q==en?'en':'th'}&order=${$('sort').value=='new'?'latest':'popular'}&per_page=40&page=${page}`)).hits.map(p=>({thumb:p.webformatURL,full:p.largeImageURL,title:p.tags,by:p.user,lic:'Pixabay License',src:p.pageURL,ratio:p.imageHeight/p.imageWidth}))}
};
async function search(more){
 const id=++run;
 if(more)page++;else{
  page=1;items=[];layout();q=$('q').value.trim()||'thailand';en=q;
  if($('q').value.trim()){const h=[q,...load('pk_hist',[]).filter(x=>x!=q)].slice(0,6);store('pk_hist',h)}chips();
  $('msg').textContent='กำลังค้นหา…';
  if(/[\u0E00-\u0E7F]/.test(q)){try{const t=(await get(`https://api.mymemory.translated.net/get?q=${e(q)}&langpair=th|en`)).responseData.translatedText;if(id!=run)return;en=t}catch{}}
  $('ext').replaceChildren(...[['X','https://x.com/search?f=media&q='],['Instagram','https://www.instagram.com/explore/search/keyword/?q='],['Pinterest','https://www.pinterest.com/search/pins/?q='],['Google','https://www.google.com/search?tbm=isch&q=']].map(([n,u])=>{const a=document.createElement('a');a.className='b';a.target='_blank';a.rel='noopener';a.textContent='ค้นใน '+n;a.href=u+e(q);return a}));
 }
 $('more').hidden=true;
 const on=Object.entries(sources).filter(([,s])=>s.on());
 const res=await Promise.allSettled(on.map(([,s])=>s.run()));
 if(id!=run)return;
 const lists=res.map(r=>r.value||[]), bad=on.filter((_,i)=>res[i].status=='rejected').map(x=>x[0]);
 const fresh=[];for(let i=0;i<40;i++)lists.forEach(l=>l[i]&&![...items,...fresh].some(x=>x.full==l[i].full)&&fresh.push(l[i]));
 items.push(...fresh);fresh.forEach(put);
 $('msg').textContent=(q!=en?`ค้นด้วย “${q}” และคำแปล “${en}” `:'')+(bad.length?`โหลดจาก ${bad.join(', ')} ไม่ได้ (อาจเกินโควตาหรือคีย์ผิด)`:!items.length?'ไม่พบรูป ลองคำอื่นหรือเปิดแหล่งรูปเพิ่มในตั้งค่า':'');
 $('more').hidden=!fresh.length;
}
const isSaved=()=>saved.some(s=>s.full==cur.full);
function show(x){cur=x;$('vimg').src=x.thumb;$('vinfo').textContent=`${x.title} | ผู้ถ่าย: ${x.by||'ไม่ระบุ'} | สิทธิ์ใช้งาน: ${x.lic||'ดูที่ต้นฉบับ'}`;$('vsrc').href=x.src;$('vsave').textContent=isSaved()?'เลิกบันทึก':'บันทึก';view.showModal()}
$('vsave').onclick=()=>{saved=isSaved()?saved.filter(s=>s.full!=cur.full):[cur,...saved];store('pk_saved',saved);$('vsave').textContent=isSaved()?'เลิกบันทึก':'บันทึก'};
$('vdl').onclick=async()=>{try{const r=await fetch(cur.full);if(!r.ok)throw 0;const b=await r.blob(),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='image.'+(b.type.split('/')[1]||'jpg');a.click()}catch{window.open(cur.full,'_blank')}};
$('saved').onclick=()=>{run++;items=[...saved];layout();$('more').hidden=true;$('msg').textContent=saved.length?'รูปที่บันทึกไว้':'ยังไม่มีรูปที่บันทึก กดที่รูปแล้วเลือก “บันทึก”'};
$('f').onsubmit=ev=>{ev.preventDefault();search()};
$('sort').onchange=()=>search();
$('more').onclick=()=>search(true);
$('open').onclick=()=>set.showModal();
const fields=[...document.querySelectorAll('[data-k]')];
const fill=()=>fields.forEach(i=>i[i.type=='checkbox'?'checked':'value']=S[i.dataset.k]);
fields.forEach(i=>i.oninput=()=>{const k=i.dataset.k;S[k]=i.type=='checkbox'?i.checked:i.value;if(k=='theme'){S.ac=themes[S.theme][3];fill()}store('pk_set',S);apply()});
$('reset').onclick=()=>{S={...def};store('pk_set',S);fill();apply()};
let wd=innerWidth;onresize=()=>{if(innerWidth!=wd){wd=innerWidth;layout()}};
function chips(){$('hist').replaceChildren(...load('pk_hist',[]).map(w=>{const b=document.createElement('button');b.textContent=w;b.onclick=()=>{$('q').value=w;search()};return b}))}
const copy=async(t,b)=>{try{await navigator.clipboard.writeText(t);const o=b.textContent;b.textContent='คัดลอกแล้ว';setTimeout(()=>b.textContent=o,1200)}catch{prompt('คัดลอกข้อความนี้',t)}};
$('vcopy').onclick=ev=>copy(cur.full,ev.target);
$('vcred').onclick=ev=>copy(`${cur.title} โดย ${cur.by||'ไม่ระบุ'} (${cur.lic||''}) ${cur.src}`,ev.target);
$('vrel').onclick=()=>{const w=cur.title.split(/[\s,_-]+/).filter(Boolean).slice(0,2).join(' ');if(!w)return;view.close();$('q').value=w;search();scrollTo(0,0)};
$('ori').onchange=layout;
$('top').onclick=()=>scrollTo({top:0,behavior:'smooth'});
let busy=false;
new IntersectionObserver(async([en_])=>{if(!en_.isIntersecting||!S.auto||busy||$('more').hidden)return;busy=true;await search(true);busy=false}).observe($('more'));
fill();apply();search();
