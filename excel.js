/* ===== Excel/CSV import with column selection (offline, no library) ===== */
async function unzip(buf){const d=new DataView(buf),u=new Uint8Array(buf),td=new TextDecoder(),files={};
 let e=buf.byteLength-22;while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw 0;
 let p=d.getUint32(e+16,true);for(let i=d.getUint16(e+10,true);i>0;i--){
  const m=d.getUint16(p+10,true),size=d.getUint32(p+20,true),n=d.getUint16(p+28,true),o=d.getUint32(p+42,true),name=td.decode(u.subarray(p+46,p+46+n));
  const s=o+30+d.getUint16(o+26,true)+d.getUint16(o+28,true),data=u.subarray(s,s+size);
  files[name]=async()=>m===0?td.decode(data):new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  p+=46+n+d.getUint16(p+30,true)+d.getUint16(p+32,true)}
 return files}
async function readXlsx(buf){const f=await unzip(buf),xml=async n=>new DOMParser().parseFromString(await f[n](),'application/xml'),
  all=(x,n)=>[...x.getElementsByTagNameNS('*',n)],text=x=>all(x,'t').filter(e=>e.parentNode.localName!=='rPh').map(e=>e.textContent).join('');
 const id=all(await xml('xl/workbook.xml'),'sheet')[0].getAttribute('r:id'),
  target=all(await xml('xl/_rels/workbook.xml.rels'),'Relationship').find(r=>r.getAttribute('Id')===id).getAttribute('Target');
 const ss=f['xl/sharedStrings.xml']?all(await xml('xl/sharedStrings.xml'),'si').map(text):[];
 return all(await xml(target[0]==='/'?target.slice(1):'xl/'+target),'row').map(row=>{const out=[];
  all(row,'c').forEach((c,i)=>{const ref=(c.getAttribute('r')||'').replace(/\d/g,''),k=ref?[...ref].reduce((s,ch)=>s*26+ch.charCodeAt(0)-64,0)-1:i,
   type=c.getAttribute('t'),v=all(c,'v')[0]?.textContent??'';out[k]=type==='s'?ss[+v]:type==='inlineStr'?text(c):v});
  return Array.from(out,x=>x??'')})}
function readCsv(s){s=s.replace(/^\uFEFF/,'');const first=s.split(/\r?\n/)[0],sep=first.includes('\t')?'\t':first.includes(';')?';':',';
 return s.split(/\r?\n/).map(l=>l.split(sep).map(c=>{c=c.trim().replace(/^"|"$/g,'');return sep===';'?c.replace(',','.'):c}))}
const IT={fa:{pick:'خواندن از فایل اکسل (xlsx یا csv)',tc:'ستون زمان',vc:'ستون مقدار',col:'ستون',use:'انتقال به جدول',no:'انصراف',bad:'فایل خوانده نشد. فایل را با قالب xlsx یا csv ذخیره کنید.',ok:'ردیف وارد شد.',skip:'ردیف نادیده گرفته شد (خالی، غیرعددی یا زمان صفر و منفی).',hint:'واحدها و نوع داده را مطابق فایل انتخاب کنید.'},
 en:{pick:'Import from Excel (xlsx or csv)',tc:'Time column',vc:'Value column',col:'Column',use:'Fill the table',no:'Cancel',bad:'Could not read the file. Save it as xlsx or csv.',ok:'rows imported.',skip:'rows skipped (empty, non-numeric, or time not above zero).',hint:'Choose units and data type to match the file.'}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function impFile(input){const file=input.files[0];if(!file)return;const state=S;
 try{const buf=await file.arrayBuffer(),rows=(/\.csv$/i.test(file.name)?readCsv(new TextDecoder().decode(buf)):await readXlsx(buf)).filter(r=>r.some(c=>String(c).trim()!==''));
  const n=Math.max(0,...rows.map(r=>r.length));if(n<2)throw 0;
  state.imp={rows,n,tc:0,vc:1,head:!isFinite(num(rows[0][0]??''))||!isFinite(num(rows[0][1]??''))};state.msg=''}
 catch(e){state.imp=null;state.msg=IT[lang].bad}
 renderC()}
function impApply(){const m=S.imp,body=m.rows.slice(m.head?1:0),good=body.map(r=>[num(r[m.tc]??''),num(r[m.vc]??'')]).filter(([a,b])=>a>0&&isFinite(b));
 S.rows=good.map(([a,b])=>({t:String(a),v:String(b)}));const s=body.length-good.length;
 S.msg=`${good.length} ${IT[lang].ok}${s?` ${s} ${IT[lang].skip}`:''}`;S.imp=null;delete S.err.data;renderC()}
function impHTML(){const L=IT[lang],m=S.imp;
 let h=`<label class="btn" style="margin:12px 0;color:inherit;font-size:15px">${L.pick}<input type="file" accept=".xlsx,.csv" hidden onchange="impFile(this)"></label>`;
 if(m){const name=i=>esc(m.head&&m.rows[0][i]?m.rows[0][i]:L.col+' '+(i+1)),
   pick=k=>`<div><label>${L[k]}</label><select onchange="S.imp.${k}=+this.value;renderC()">${Array.from({length:m.n},(_,i)=>`<option value="${i}"${i===m[k]?' selected':''}>${name(i)}</option>`).join('')}</select></div>`;
  h+=`<div class="g2">${pick('tc')}${pick('vc')}</div><table><tr><th>${name(m.tc)}</th><th>${name(m.vc)}</th></tr>${m.rows.slice(m.head?1:0).slice(0,5).map(r=>`<tr><td>${esc(r[m.tc]??'')}</td><td>${esc(r[m.vc]??'')}</td></tr>`).join('')}</table><p class="note">${L.hint}</p><div class="row"><button class="btn p" onclick="impApply()">${L.use}</button><button class="bk" onclick="S.imp=null;renderC()">${L.no}</button></div>`}
 return h+(S.msg?`<p class="note">${esc(S.msg)}</p>`:'')}
