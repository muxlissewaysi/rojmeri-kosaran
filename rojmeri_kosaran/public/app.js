const $=s=>document.querySelector(s);let role=null;const api=async(u,o={})=>{const r=await fetch(u,{headers:{'Content-Type':'application/json',...(o.headers||{})},...o});const t=r.headers.get('content-type')?.includes('json');const d=t?await r.json():await r.text();if(!r.ok)throw new Error(d.error||'هەڵە');return d};
async function init(){try{const m=await api('/api/me');role=m.role;if(role==='admin')await admin();else if(role==='staff')await staff();else login()}catch(e){console.error('Failed to initialize:',e);document.body.innerHTML='<div class="wrap login"><div class="card"><h2>هەڵە لە کردنەوەی پەڕە</h2><p class="error">'+esc(e.message)+'</p><button class="primary" onclick="location.reload()">هەوڵدانەوە</button></div></div>'}}
function login(){document.body.innerHTML=`<div class="wrap login-wrap"><div class="card login"><div class="brand"><h1>ڕۆژمێری کۆساران</h1><p class="muted">سیستەمی هاتن و ڕۆشتنی کارمەندان</p></div><div class="field"><label>ناوی بەکارهێنەر</label><input id="u" autocomplete="username"></div><div class="field"><label>وشەی نهێنی</label><input id="p" type="password" autocomplete="current-password" onkeydown="if(event.key==='Enter')doLogin()"></div><button class="primary big" onclick="doLogin()">چوونەژوورەوە</button><div id="msg"></div></div></div>`}
async function doLogin(){try{const x=await api('/api/login',{method:'POST',body:JSON.stringify({username:$('#u').value,password:$('#p').value})});role=x.role;if(role==='admin')await admin();else if(role==='staff')await staff();else throw new Error('هەژمارەکە ناسراو نییە')}catch(e){console.error('Login or page error:',e);const el=$('#msg');if(el)el.innerHTML='<div class="error">'+esc(e.message)+'</div>';else document.body.insertAdjacentHTML('afterbegin','<div class="error" style="position:fixed;top:0;left:0;right:0;z-index:1000;text-align:center">هەڵەی کردنەوەی Staff: '+esc(e.message)+' <button onclick="location.reload()">دووبارە</button></div>')}}
let staffRules=[],staffQuotes=[],staffTimers={ruleSeconds:30,quoteSeconds:60,fontFamily:'Noto Sans Arabic',accentColor:'#1769e0',ruleFont:'Noto Sans Arabic',ruleSize:18,ruleMainFont:'Noto Sans Arabic',ruleMainSize:20,quoteFont:'Noto Sans Arabic',quoteSize:28};
async function staff(){const [es,quotes,timers,fonts]=await Promise.all([api('/api/employees'),api('/api/staff/quotes'),api('/api/staff/timers'),api('/api/staff/fonts').catch(()=>[])]);staffRules=[];staffQuotes=quotes;staffTimers=timers;installUploadedFonts(fonts);document.body.innerHTML=`<div class="staff-full"><div class="staff-header"><div class="staff-logo-wrap"><img id="staffLogoImage" class="staff-logo-image" src="/kosaran-logo.png" alt="لۆگۆی کۆساران"></div><div class="staff-brand"><div class="staff-title">ڕۆژمێری کۆساران</div><div class="staff-kurdish-date" id="staffKurdishDate" aria-live="off"></div><div class="staff-subtitle">بەخێربێیت — تکایە ناوی خۆت هەڵبژێرە</div></div><div class="header-actions"><button class="ghost" onclick="toggleFullscreen()">⛶ فول سکرین</button><button class="ghost logout-btn" onclick="logout()">چوونەدەرەوە</button></div></div><main class="staff-main"><div class="staff-layout"><section class="staff-center"><div class="clock-frame"><div id="clock" class="clock">00:00:00 PM</div></div><div id="date" class="clock-date"></div><div class="quote-card"><div class="quote-label">وتە</div><div id="quote" class="quote"></div></div><div class="staff-panel"><select id="employeeSelect" class="employee-select" onchange="refreshStaffStatus()"><option value="">— ناوی خۆت هەڵبژێرە —</option>${es.map(e=>`<option value="${e.id}">${esc(e.name)}</option>`).join('')}</select><div class="staff-buttons"><button id="arrivalBtn" class="green staff-btn" disabled onclick="markSelected('arrival')">هاتن</button><button id="departureBtn" class="orange staff-btn" disabled onclick="markSelected('departure')">ڕۆشتن</button></div><div class="today-status"><div class="status-box"><span>کاتی هاتن</span><strong id="arrivalTime">—</strong></div><div class="status-box"><span>کاتی ڕۆشتن</span><strong id="departureTime">—</strong></div></div><div id="msg"></div></div></section></div></main></div>`;applyStaffTheme();applyDailyBackground();loadSelectedStaffBackground();renderQuote();startStaffClock();refreshStaffStatus();setInterval(rotateQuote,staffTimers.quoteSeconds*1000);let bgKey=applyDailyBackground();setInterval(()=>{const d=new Date();const k=`rojmeri-bg-${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;if(k!==bgKey){bgKey=applyDailyBackground()}},60000)}

function installUploadedFonts(fonts){if(!fonts||!fonts.length)return;let style=document.getElementById('uploaded-fonts');if(!style){style=document.createElement('style');style.id='uploaded-fonts';document.head.appendChild(style)}style.textContent=fonts.map(f=>{const safe=String(f.name).replace(/'/g,"\\'");return "@font-face{font-family:'"+safe+"';src:url(data:"+f.mime+";base64,"+f.data+");font-display:swap;}"}).join('\n')}
function applyStaffTheme(){document.documentElement.style.setProperty('--staff-font',staffTimers.fontFamily||'Noto Sans Arabic');document.documentElement.style.setProperty('--staff-accent',staffTimers.accentColor||'#1769e0');document.documentElement.style.setProperty('--title-color',staffTimers.titleColor||'#172033');document.documentElement.style.setProperty('--rule-color',staffTimers.ruleColor||'#172033');document.documentElement.style.setProperty('--quote-color',staffTimers.quoteColor||'#1769e0');document.documentElement.style.setProperty('--rule-font',staffTimers.ruleFont||'Noto Sans Arabic');document.documentElement.style.setProperty('--rule-size',(staffTimers.ruleSize||18)+'px');document.documentElement.style.setProperty('--rule-main-font',staffTimers.ruleMainFont||staffTimers.ruleFont||'Noto Sans Arabic');document.documentElement.style.setProperty('--rule-main-size',(staffTimers.ruleMainSize||20)+'px');document.documentElement.style.setProperty('--quote-font',staffTimers.quoteFont||'Noto Sans Arabic');document.documentElement.style.setProperty('--quote-size',(staffTimers.quoteSize||28)+'px')}
function applyDailyBackground(){const d=new Date();const key=`rojmeri-bg-${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;const backgrounds=[["#e8f5e9","#f1f8e9"],["#e3f2fd","#f5f7ff"],["#fff3e0","#fffaf2"],["#f3e5f5","#faf5ff"],["#e0f2f1","#f3fbfa"]];let n;try{n=localStorage.getItem(key)}catch(e){n=null}if(n===null){const start=new Date(d.getFullYear(),0,0);const day=Math.floor((d-start)/86400000);n=String(day%5);try{localStorage.setItem(key,n)}catch(e){}}const [a,b]=backgrounds[Number(n)%5];document.documentElement.style.removeProperty('--staff-bg-image');document.documentElement.style.setProperty('--staff-bg-a',a);document.documentElement.style.setProperty('--staff-bg-b',b);return key}
function renderRules(){const box=$('#rulesBox');if(!box)return;const arr=[...staffRules];while(arr.length<3)arr.push({id:'empty'+arr.length,text:'یاسایەکی نوێ لە ئەدمین زیاد بکە.'});const show=arr.slice(0,3);box.innerHTML=show.map((r,i)=>`<div class="rule-item ${i===1?'rule-main':''}"><span class="rule-dot">•</span><span>${esc(r.text)}</span></div>`).join('')}
function rotateRule(){if(staffRules.length<2)return;const first=staffRules.shift();staffRules.push(first);const box=$('#rulesBox');if(!box)return;box.classList.add('rules-moving');setTimeout(()=>{renderRules();box.classList.remove('rules-moving')},280)}
function renderQuote(){const q=$('#quote');if(!q)return;q.textContent=staffQuotes.length?staffQuotes[0].text:'وتەیەک لە ئەدمین زیاد بکە.'}
function rotateQuote(){if(staffQuotes.length<2)return;staffQuotes.push(staffQuotes.shift());const q=$('#quote');if(!q)return;q.classList.add('quote-out');setTimeout(()=>{q.textContent=staffQuotes[0].text;q.classList.remove('quote-out')},300)}
let staffRecords=[];async function refreshStaffStatus(){const id=Number($('#employeeSelect')?.value||0);const a=staffRecords.find(x=>x.employeeId===id);$('#arrivalTime').textContent=format12(a?.arrival);$('#departureTime').textContent=format12(a?.departure);const disabled=!id||!!a?.leave;$('#arrivalBtn').disabled=disabled||!!a?.arrival;$('#departureBtn').disabled=disabled||!a?.arrival||!!a?.departure}
async function loadStaffStatus(){try{staffRecords=await api('/api/staff/today');refreshStaffStatus()}catch(e){}}
function format12(time){if(!time)return '—';const m=String(time).match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);if(!m)return time;let h=Number(m[1]);const min=m[2],sec=m[3]||'00';const ap=h>=12?'PM':'AM';h=h%12||12;return `${String(h).padStart(2,'0')}:${min}:${sec} ${ap}`}

// Kurdish (solar) calendar: Persian/Jalali month and day with Kurdish month names and era (+1321).
function formatKurdishDate(now){
 const months=['خاکەلێوە','گوڵان','جۆزەردان','پووشپەڕ','گەلاوێژ','خەرمانان','ڕەزبەر','گەڵاڕێزان','سەرماوەز','بەفرانبار','ڕێبەندان','ڕەشەمە'];
 const numerals=n=>String(n).replace(/\d/g,c=>'٠١٢٣٤٥٦٧٨٩'[Number(c)]);
 const p=new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{timeZone:'Asia/Baghdad',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(now);
 const vals=Object.fromEntries(p.filter(x=>['year','month','day'].includes(x.type)).map(x=>[x.type,Number(x.value)]));
 if(!vals.year||!vals.month||!vals.day)return '';
 return numerals(vals.day)+'ی '+months[vals.month-1]+'ی '+numerals(vals.year+1321);
}

function startStaffClock(){const tick=()=>{const d=new Date();const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Baghdad',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).formatToParts(d).reduce((o,p)=>(o[p.type]=p.value,o),{});$('#clock').textContent=format12(`${parts.hour}:${parts.minute}:${parts.second}`);$('#date').textContent=new Intl.DateTimeFormat('ku',{timeZone:'Asia/Baghdad',weekday:'long',year:'numeric',month:'long',day:'numeric'}).format(d);const kd=$('#staffKurdishDate');if(kd)kd.textContent=formatKurdishDate(d)};tick();setInterval(tick,1000);loadStaffStatus()}
async function markSelected(type){const id=Number($('#employeeSelect').value);if(!id)return;await mark(id,type);await loadStaffStatus()}
async function mark(id,type){try{const x=await api('/api/attendance',{method:'POST',body:JSON.stringify({employeeId:id,type})});$('#msg').innerHTML=`<div class="success">${type==='arrival'?'هاتن':'ڕۆشتن'} بە سەرکەوتوویی تۆمارکرا — ${x.time}</div>`}catch(e){$('#msg').innerHTML=`<div class="error">${e.message}</div>`}}
function toggleFullscreen(){if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.()}
async function admin(){document.body.innerHTML=`<div class="wrap"><div class="top"><div><h1>ڕۆژمێری کۆساران</h1><div class="muted">بەڕێوبەری سیستەم</div></div><button class="ghost" onclick="logout()">چوونەدەرەوە</button></div><div class="grid"><div class="card"><h2>زیادکردنی کارمەند</h2><div class="row"><input id="newname" placeholder="ناوی کارمەند" class="grow-input"><button class="primary" onclick="addEmployee()">زیادکردن</button></div><div id="amsg"></div></div><div class="card"><h2>دابەزاندنی Excel</h2><p class="muted">هەموو تۆمارەکان بە ناوی کارمەند، بەروار، کاتی هاتن و کاتی ڕۆشتن.</p><button class="primary" onclick="location.href='/api/admin/export'">دابەزاندنی فایل</button></div></div><div class="card"><h2>وتەکان</h2><p class="muted">وتەکان لێرە زیاد بکە، دەستکاری بکە یان بیسڕەوە. لە ستافدا هەر ٦٠ چرکە جارێک دەگۆڕێن.</p><div class="row"><input id="newquote" placeholder="وتەکە لێرە بنووسە" class="grow-input"><button class="primary" onclick="addQuote()">زیادکردنی وتە</button></div><div id="quotesAdmin" class="admin-list"></div></div><div class="card"><h2>باگراوندی پەڕەی کارمەند</h2><p class="muted">٧ باگراوندی ئامادە — یەکێک هەڵبژێرە و «بەکارهێنان» دابگرە. هەڵبژاردنەکە بۆ هەموو کارمەندان پاشەکەوت دەبێت.</p><div id="builtinBackgrounds" class="builtin-bg-grid"></div><div id="backgroundChooseMsg" aria-live="polite"></div></div><div class="card"><h2>فۆنتە تایبەتەکان</h2><p class="muted">فۆنتی دڵخوازت بە فایلێکی TTF یان OTF زیاد بکە، پاشان لە لیستی فۆنتەکان هەڵیبژێرە.</p><div class="row"><input id="fontName" placeholder="ناوی فۆنت" class="grow-input"><input id="fontFile" type="file" accept=".ttf,.otf,font/ttf,font/otf"><button class="primary" onclick="uploadCustomFont()">➕ زیادکردنی فۆنت</button></div><div id="fontsAdmin" class="admin-list"></div><div id="fontMsg"></div></div><div class="card"><h2>ڕێکخستنی یوزەر، پاسۆرد، کات، فۆنت و ڕەنگ</h2><p class="muted">کاتی گۆڕینی وتەکان بە چرکە دیاری بکە. کەمترین کات ٥ چرکەیە.</p><div class="credentials-grid"><div><label>یوزەری ئەدمین</label><input id="adminUser"></div><div><label>پاسۆردی ئەدمین</label><input id="adminPass" type="password"></div><div><label>یوزەری ستاف</label><input id="staffUser"></div><div><label>پاسۆردی ستاف</label><input id="staffPass" type="password"></div><div><label>کاتی گۆڕینی وتەکان (چرکە)</label><input id="quoteSeconds" type="number" min="5" max="3600"></div><div><label>فۆنتی Staff</label><select id="staffFont"><option value="Noto Sans Arabic">Noto Sans Arabic</option><option value="Tahoma">Tahoma</option><option value="Segoe UI">Segoe UI</option><option value="Arial">Arial</option></select></div><div><label>ڕەنگی سەرەکی</label><input id="staffAccent" type="color" value="#1769e0" style="height:46px;padding:4px"></div><div><label>ڕەنگی ڕۆژمێری کۆساران</label><input id="titleColor" type="color" value="#172033" style="height:46px;padding:4px"></div><div><label>ڕەنگی وتەکان</label><input id="quoteColor" type="color" value="#1769e0" style="height:46px;padding:4px"></div><div><label>فۆنتی وتەکان</label><select id="quoteFont"><option value="Noto Sans Arabic">Noto Sans Arabic</option><option value="Tahoma">Tahoma</option><option value="Segoe UI">Segoe UI</option><option value="Arial">Arial</option></select></div><div><label>سایزی وتەکان</label><input id="quoteSize" type="number" min="12" max="60"></div></div><button class="primary" onclick="saveSettings()">پاشەکەوتکردن</button><div id="smsg"></div></div><div class="card"><h2>کارمەندان</h2><p class="muted">دەستکاری ناو تۆمارەکانی هاتن و ڕۆشتن دەپارێزێت. سڕینەوەی هەمیشەیی ناو و هەموو تۆمارەکانی ئەو کارمەندە دەسڕێتەوە.</p><div id="employeeMsg" aria-live="polite"></div><div id="elist"></div></div><div class="card"><div class="top"><h2>تۆمارەکان و دەستکاری کات</h2><button class="ghost" onclick="loadRecords()">نوێکردنەوە</button></div><p class="muted">کاتی هاتن و ڕۆشتن بە جیا دەستکاری بکە، هەر یەکێکیان بسڕەوە، یان بە دەستی خۆت تۆمارێکی نوێ زیاد بکە. سڕینەوەی کاتەکان تۆمارەکەی ڕۆژەکە ناسڕێتەوە.</p><div class="manual-attendance"><h3>زیادکردنی تۆماری دەستی</h3><div class="manual-attendance-grid"><div><label for="manualEmployee">کارمەند</label><select id="manualEmployee"></select></div><div><label for="manualDate">بەروار</label><input id="manualDate" type="date"></div><div><label for="manualArrival">کاتی هاتن</label><input id="manualArrival" type="time" step="1"></div><div><label for="manualDeparture">کاتی ڕۆشتن</label><input id="manualDeparture" type="time" step="1"></div><button class="primary" onclick="createManualAttendance()">زیادکردنی تۆمار</button></div><div id="manualAttendanceMsg" aria-live="polite"></div></div><div class="row"><input id="from" type="date" aria-label="لە بەروار"><input id="to" type="date" aria-label="تا بەروار"><button class="primary" onclick="loadRecords()">گەڕان</button></div><div id="recordEditMsg" aria-live="polite"></div><div class="table-wrap" id="records"></div></div><div class="card" id="aboutMeAdminCard"><h2>بەڕێوەبردنی «دەربارەی من»</h2><p class="muted">لێرە دەتوانیت وێنە و زانیارییەکانی «دەربارەی من» بگۆڕیت. گۆڕانکارییەکان دوای پاشەکەوتکردن لە ماڵپەڕدا دەردەکەون.</p><div class="about-admin-layout"><div class="about-admin-photo"><img id="aboutAdminPreview" src="/about-me-photo.jpg" alt="وێنەی ئێستای دەربارەی من"><label for="aboutAdminFile">گۆڕینی وێنە (JPG، PNG، WEBP؛ کەمتر لە ٢ مێگابایت)</label><input id="aboutAdminFile" type="file" accept="image/jpeg,image/png,image/webp" onchange="previewAboutMeAdminPhoto()"></div><div class="about-admin-fields"><label for="aboutAdminName">ناو</label><input id="aboutAdminName" type="text" maxlength="120" autocomplete="name"><label for="aboutAdminPhone">ژ.م</label><input id="aboutAdminPhone" type="tel" maxlength="40" autocomplete="tel" dir="ltr"><label for="aboutAdminEmail">ئیمەیل</label><input id="aboutAdminEmail" type="email" maxlength="254" autocomplete="email" dir="ltr"><button class="primary about-admin-save" id="aboutAdminSave" type="button" onclick="saveAboutMeAdmin()">پاشەکەوتکردنی «دەربارەی من»</button><div id="aboutAdminMsg" aria-live="polite"></div></div></div></div></div>`;loadEmployees();loadManualAttendanceEmployees();if($('#manualDate'))$('#manualDate').value=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Baghdad'});loadRecords();loadSettings();loadQuotesAdmin();loadFontsAdmin();loadBuiltinBackgrounds();loadAboutMeAdmin()}
// Edit About Me only from the admin screen; no attendance or employee data is touched.
async function loadAboutMeAdmin(){
 const msg=$('#aboutAdminMsg');if(!msg)return;
 try{
  const profile=await api('/api/about-me');
  $('#aboutAdminName').value=profile.name;
  $('#aboutAdminPhone').value=profile.phone;
  $('#aboutAdminEmail').value=profile.email;
  $('#aboutAdminPreview').src=profile.image;
 }catch(e){msg.innerHTML=`<div class="error">${esc(e.message)}</div>`;}
}
function previewAboutMeAdminPhoto(){
 const file=$('#aboutAdminFile')?.files?.[0],msg=$('#aboutAdminMsg');
 if(!file)return;
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>2*1024*1024){
  msg.innerHTML='<div class="error">تەنها JPG، PNG یان WEBP کەمتر لە ٢ مێگابایت هەڵبژێرە.</div>';
  $('#aboutAdminFile').value='';return;
 }
 const reader=new FileReader();
 reader.onload=()=>{$('#aboutAdminPreview').src=reader.result;msg.innerHTML='';};
 reader.onerror=()=>{msg.innerHTML='<div class="error">وێنەکە نەخوێندرایەوە.</div>';};
 reader.readAsDataURL(file);
}
async function saveAboutMeAdmin(){
 const msg=$('#aboutAdminMsg'),button=$('#aboutAdminSave');
 const name=$('#aboutAdminName').value.trim(),phone=$('#aboutAdminPhone').value.trim(),email=$('#aboutAdminEmail').value.trim();
 if(!name||!phone||!email){msg.innerHTML='<div class="error">تکایە ناو، ژمارە و ئیمەیل پڕ بکەرەوە.</div>';return;}
 const payload={name,phone,email};
 const file=$('#aboutAdminFile').files?.[0];
 button.disabled=true;msg.innerHTML='';
 try{
  if(file){
   if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>2*1024*1024)throw new Error('وێنەکە دەبێت JPG، PNG یان WEBP و کەمتر لە ٢ مێگابایت بێت');
   payload.image=await new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('وێنەکە نەخوێندرایەوە'));reader.readAsDataURL(file);
   });
  }
  const result=await api('/api/admin/about-me',{method:'PUT',body:JSON.stringify(payload)});
  $('#aboutAdminFile').value='';
  $('#aboutAdminPreview').src=result.profile.image;
  msg.innerHTML='<div class="success">وێنە و زانیارییەکانی «دەربارەی من» پاشەکەوت کران.</div>';
  document.dispatchEvent(new Event('kosaran-about-updated'));
 }catch(e){msg.innerHTML=`<div class="error">${esc(e.message)}</div>`;}
 finally{button.disabled=false;}
}
async function loadFontsAdmin(){const rows=await api('/api/admin/fonts');const ids=['staffFont','ruleFont','quoteFont'];for(const id of ids){const el=$('#'+id);if(!el)continue;const existing=[...el.options].map(o=>o.value);rows.forEach(f=>{if(!existing.includes(f.name))el.insertAdjacentHTML('beforeend',`<option value="${esc(f.name)}">${esc(f.name)}</option>`)});}$('#fontsAdmin').innerHTML=rows.map(f=>`<div class="admin-item"><span>${esc(f.name)}</span><button class="danger" onclick="deleteCustomFont(${f.id})">سڕینەوە</button></div>`).join('')||'<div class="muted">هیچ فۆنتێکی زیادکراو نییە.</div>'}
async function uploadCustomFont(){const file=$('#fontFile').files[0];const name=$('#fontName').value.trim()||file?.name.replace(/\.(ttf|otf)$/i,'');if(!file||!name)return $('#fontMsg').innerHTML='<div class="error">ناوی فۆنت و فایلەکە هەردووکیان پێویستن.</div>';const reader=new FileReader();reader.onload=async()=>{try{await api('/api/admin/fonts',{method:'POST',body:JSON.stringify({name,mime:file.type||'application/octet-stream',data:String(reader.result).split(',')[1]})});$('#fontName').value='';$('#fontFile').value='';$('#fontMsg').innerHTML='<div class="success">فۆنت زیادکرا.</div>';await loadFontsAdmin();loadBackgroundsAdmin()}catch(e){$('#fontMsg').innerHTML=`<div class="error">${e.message}</div>`}};reader.readAsDataURL(file)}
async function deleteCustomFont(id){if(!confirm('دڵنیایت لە سڕینەوەی ئەم فۆنتە؟'))return;await api('/api/admin/fonts/'+id,{method:'DELETE'});loadFontsAdmin()}
async function loadSettings(){try{const s=await api('/api/admin/settings');$('#adminUser').value=s.adminUser;$('#staffUser').value=s.staffUser;window._oldRuleSettings=s;$('#quoteSeconds').value=s.quoteSeconds;$('#staffFont').value=s.fontFamily||'Noto Sans Arabic';$('#staffAccent').value=s.accentColor||'#1769e0';$('#quoteFont').value=s.quoteFont||'Noto Sans Arabic';$('#quoteSize').value=s.quoteSize||28;$('#titleColor').value=s.titleColor||'#172033';$('#quoteColor').value=s.quoteColor||'#1769e0'}catch(e){}}
async function saveSettings(){try{await api('/api/admin/settings',{method:'POST',body:JSON.stringify({adminUser:$('#adminUser').value,adminPass:$('#adminPass').value,staffUser:$('#staffUser').value,staffPass:$('#staffPass').value,ruleSeconds:window._oldRuleSettings?.ruleSeconds||30,quoteSeconds:$('#quoteSeconds').value,fontFamily:$('#staffFont').value,accentColor:$('#staffAccent').value,ruleFont:window._oldRuleSettings?.ruleFont||'Noto Sans Arabic',ruleSize:window._oldRuleSettings?.ruleSize||18,ruleMainFont:window._oldRuleSettings?.ruleMainFont||'Noto Sans Arabic',ruleMainSize:window._oldRuleSettings?.ruleMainSize||20,quoteFont:$('#quoteFont').value,quoteSize:$('#quoteSize').value,titleColor:$('#titleColor').value,ruleColor:window._oldRuleSettings?.ruleColor||'#172033',quoteColor:$('#quoteColor').value})});$('#adminPass').value='';$('#staffPass').value='';$('#smsg').innerHTML='<div class="success">ڕێکخستنەکان پاشەکەوت کران.</div>'}catch(e){$('#smsg').innerHTML=`<div class="error">${e.message}</div>`}}
async function loadQuotesAdmin(){const rows=await api('/api/admin/quotes');$('#quotesAdmin').innerHTML=rows.map(x=>`<div class="admin-item"><input id="quote-${x.id}" value="${esc(x.text)}"><button class="green" onclick="editQuote(${x.id})">پاشەکەوت</button><button class="danger" onclick="deleteQuote(${x.id})">سڕینەوە</button></div>`).join('')||'<div class="muted">هیچ وتەیەک نییە.</div>'}
async function addQuote(){const text=$('#newquote').value.trim();if(!text)return;await api('/api/admin/quotes',{method:'POST',body:JSON.stringify({text})});$('#newquote').value='';loadQuotesAdmin()};async function editQuote(id){await api('/api/admin/quotes/'+id,{method:'PUT',body:JSON.stringify({text:$('#quote-'+id).value})});loadQuotesAdmin()};async function deleteQuote(id){if(!confirm('دڵنیایت لە سڕینەوەی ئەم وتەیە؟'))return;await api('/api/admin/quotes/'+id,{method:'DELETE'});loadQuotesAdmin()}
async function loadRulesAdmin(){const rows=await api('/api/admin/rules');$('#rulesAdmin').innerHTML=rows.map(x=>`<div class="admin-item"><input id="rule-${x.id}" value="${esc(x.text)}"><button class="green" onclick="editRule(${x.id})">پاشەکەوت</button><button class="danger" onclick="deleteRule(${x.id})">سڕینەوە</button></div>`).join('')||'<div class="muted">هیچ یاسایەک نییە.</div>'}
async function addRule(){const text=$('#newrule').value.trim();if(!text)return;await api('/api/admin/rules',{method:'POST',body:JSON.stringify({text})});$('#newrule').value='';loadRulesAdmin()};async function editRule(id){await api('/api/admin/rules/'+id,{method:'PUT',body:JSON.stringify({text:$('#rule-'+id).value})});loadRulesAdmin()};async function deleteRule(id){if(!confirm('دڵنیایت لە سڕینەوەی ئەم یاسایە؟'))return;await api('/api/admin/rules/'+id,{method:'DELETE'});loadRulesAdmin()}
async function loadEmployees(){
 const date=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Baghdad'});
 const [es,rows]=await Promise.all([
  api('/api/admin/employees'),
  api('/api/admin/attendance?from='+date+'&to='+date)
 ]);
 const today={};rows.forEach(x=>today[x.name]=x);
 const tableRows=es.map(e=>{
  const r=today[e.name]||{};
  const encodedName=encodeURIComponent(e.name).replace(/'/g,'%27');
  return `<tr>
   <td><strong>${esc(e.name)}</strong></td>
   <td class="time-cell">${format12(r.arrival)}</td>
   <td class="time-cell">${format12(r.departure)}</td>
   <td>${r.leave?'مۆڵەت':(r.arrival?'هاتووە':'هێشتا نەهاتووە')}</td>
   <td><div class="employee-action-buttons">
    <button class="primary small-btn" onclick="editEmployeeName(${e.id},'${encodedName}')">دەستکاری ناو</button>
    ${e.active?`<button class="ghost small-btn" onclick="removeEmployee(${e.id})">لابردن</button>`:`<button class="green small-btn" onclick="restoreEmployee(${e.id})">گەڕاندنەوە</button>`}
    <button class="danger small-btn employee-permanent-delete" onclick="permanentlyRemoveEmployee(${e.id},'${encodedName}',${Number(e.attendanceCount)||0})">سڕینەوەی هەمیشەیی</button>
   </div></td>
   <td>${e.active?`<button class="orange" onclick="giveLeave(${e.id})">مۆڵەت بۆ ئەمڕۆ</button>`:'-'}</td>
  </tr>`;
 });
 $('#elist').innerHTML=`<div class="table-wrap"><table class="employee-table"><thead><tr><th>ناو</th><th>کاتی هاتن</th><th>کاتی ڕۆشتن</th><th>دۆخ</th><th>کردار</th><th>مۆڵەت</th></tr></thead><tbody>${tableRows.join('')}</tbody></table></div>`;
}
// The ID is unchanged on rename: all historical attendance rows retain their employee link.
async function editEmployeeName(id,encodedName){
 const oldName=decodeURIComponent(encodedName);
 const proposed=prompt('ناوی نوێی کارمەند بنووسە:',oldName);
 if(proposed===null)return;
 const name=proposed.trim();
 if(!name||name.length>120){$('#employeeMsg').innerHTML='<div class="error">ناوێکی دروست بنووسە (١ بۆ ١٢٠ پیت).</div>';return;}
 if(name===oldName)return;
 try{
  await api('/api/admin/employees/'+id,{method:'PUT',body:JSON.stringify({name})});
  $('#employeeMsg').innerHTML='<div class="success">ناوی کارمەند گۆڕدرا؛ تۆمارەکانی پارێزراون.</div>';
  await Promise.all([loadEmployees(),loadRecords()]);
 }catch(e){$('#employeeMsg').innerHTML=`<div class="error">${esc(e.message)}</div>`;}
}
// Double confirmation for the irreversible action: exact employee name, then a final yes/no.
async function permanentlyRemoveEmployee(id,encodedName,attendanceCount){
 const name=decodeURIComponent(encodedName);
 const count=Number(attendanceCount)||0;
 const typed=prompt(`ئاگاداریی گرنگ!\n\nسڕینەوەی هەمیشەیی «${name}» ناوی کارمەند و ${count} تۆماری هاتن و ڕۆشتنی بە یەکجاری دەسڕێتەوە.\nئەم کردارە ناگەڕێتەوە.\n\nبۆ پشتڕاستکردنەوە، ناوی کارمەندەکە بە وردی بنووسە:`);
 if(typed===null)return;
 if(typed!==name){$('#employeeMsg').innerHTML='<div class="error">ناوی پشتڕاستکردنەوە هاوشێوە نییە. هیچ شتێک نەسڕایەوە.</div>';return;}
 if(!confirm(`دڵنیایت لە سڕینەوەی هەمیشەیی «${name}» و ${count} تۆمارەکەی؟\nئەم کردارە ناگەڕێتەوە.`))return;
 try{
  const result=await api('/api/admin/employees/'+id+'/permanent',{method:'DELETE',body:JSON.stringify({confirmPermanent:true,confirmName:name})});
  $('#employeeMsg').innerHTML=`<div class="success">«${esc(name)}» بە هەمیشەیی سڕایەوە. ${Number(result.deletedAttendance)||0} تۆمارەکەشی سڕانەوە.</div>`;
  await Promise.all([loadEmployees(),loadRecords()]);
 }catch(e){$('#employeeMsg').innerHTML=`<div class="error">${esc(e.message)}</div>`;}
}
async function addEmployee(){try{await api('/api/admin/employees',{method:'POST',body:JSON.stringify({name:$('#newname').value})});$('#newname').value='';loadEmployees();$('#amsg').innerHTML='<div class="success">کارمەند زیادکرا.</div>'}catch(e){$('#amsg').innerHTML=`<div class="error">${e.message}</div>`}}
async function removeEmployee(id){if(!confirm('دڵنیایت لە لابردنی ئەم کارمەندە؟'))return;await api('/api/admin/employees/'+id,{method:'DELETE'});loadEmployees()};async function restoreEmployee(id){await api('/api/admin/employees/'+id+'/restore',{method:'POST'});loadEmployees()};async function giveLeave(id){await api('/api/admin/leave',{method:'POST',body:JSON.stringify({employeeId:id})});loadRecords();loadEmployees();alert('مۆڵەت تۆمارکرا.')}
async function loadRecords(){
 const q=new URLSearchParams();if($('#from')?.value)q.set('from',$('#from').value);if($('#to')?.value)q.set('to',$('#to').value);
 try{
  const r=await api('/api/admin/attendance?'+q);if(!$('#records'))return;
  $('#records').innerHTML=`<table class="records-table"><thead><tr><th>ناوی کارمەند</th><th>بەروار</th><th>کاتی هاتن</th><th>کاتی ڕۆشتن</th><th>دۆخ</th><th>کردار</th></tr></thead><tbody>${r.map(x=>`<tr><td>${esc(x.name)}</td><td class="time-cell">${esc(x.date)}</td><td><input class="attendance-time" id="arrival-${x.id}" type="time" step="1" value="${esc(x.arrival||'')}" ${x.leave?'disabled':''}><button class="ghost small-btn" ${x.leave?'disabled':''} onclick="clearAttendanceTime(${x.id},'arrival')">سڕینەوەی هاتن</button></td><td><input class="attendance-time" id="departure-${x.id}" type="time" step="1" value="${esc(x.departure||'')}" ${x.leave?'disabled':''}><button class="ghost small-btn" ${x.leave?'disabled':''} onclick="clearAttendanceTime(${x.id},'departure')">سڕینەوەی ڕۆشتن</button></td><td>${x.leave?'مۆڵەت':'-'}</td><td><div class="attendance-actions"><button class="primary small-btn" ${x.leave?'disabled':''} onclick="saveAttendanceTimes(${x.id})">پاشەکەوتکردنی کات</button><button class="danger small-btn" onclick="deleteRecord(${x.id})">سڕینەوەی هەموو تۆمارەکە</button></div></td></tr>`).join('')||'<tr><td colspan="6">هیچ تۆمارێک نەدۆزرایەوە.</td></tr>'}</tbody></table>`;
 }catch(e){$('#recordEditMsg').innerHTML=`<div class="error">${esc(e.message)}</div>`}
}
async function saveAttendanceTimes(id){
 const arrival=$('#arrival-'+id)?.value||null,departure=$('#departure-'+id)?.value||null;
 try{
  await api('/api/admin/attendance/'+id,{method:'PUT',body:JSON.stringify({arrival,departure})});
  $('#recordEditMsg').innerHTML='<div class="success">کاتی هاتن و ڕۆشتن پاشەکەوت کران.</div>';
  await loadRecords();
 }catch(e){$('#recordEditMsg').innerHTML=`<div class="error">${esc(e.message)}</div>`}
}
async function clearAttendanceTime(id,field){
 const label=field==='arrival'?'هاتن':'ڕۆشتن';
 if(!confirm('دڵنیایت لە سڕینەوەی تەنها کاتی '+label+'؟'))return;
 try{
  await api('/api/admin/attendance/'+id,{method:'PUT',body:JSON.stringify({[field]:null})});
  $('#recordEditMsg').innerHTML=`<div class="success">تەنها کاتی ${label} سڕایەوە؛ کاتەکەی تر پارێزرا.</div>`;
  await loadRecords();
 }catch(e){$('#recordEditMsg').innerHTML=`<div class="error">${esc(e.message)}</div>`}
}
async function loadManualAttendanceEmployees(){
 try{
  const employees=await api('/api/admin/employees');const select=$('#manualEmployee');if(!select)return;
  const old=select.value;
  select.innerHTML='<option value="">کارمەند هەڵبژێرە</option>'+employees.map(e=>`<option value="${e.id}">${esc(e.name)}${e.active?'':' (ناچالاک)'}</option>`).join('');
  select.value=old;
 }catch(e){}
}
async function createManualAttendance(){
 const employeeId=Number($('#manualEmployee')?.value),date=$('#manualDate')?.value,arrival=$('#manualArrival')?.value||null,departure=$('#manualDeparture')?.value||null;
 if(!employeeId||!date||(!arrival&&!departure)){ $('#manualAttendanceMsg').innerHTML='<div class="error">کارمەند، بەروار و لانیکەم یەک کات دیاری بکە.</div>';return; }
 try{
  await api('/api/admin/attendance',{method:'POST',body:JSON.stringify({employeeId,date,arrival,departure})});
  $('#manualAttendanceMsg').innerHTML='<div class="success">تۆماری دەستی بە سەرکەوتوویی زیادکرا.</div>';
  $('#manualArrival').value='';$('#manualDeparture').value='';
  $('#from').value=date;$('#to').value=date;
  await loadRecords();await loadEmployees();
 }catch(e){$('#manualAttendanceMsg').innerHTML=`<div class="error">${esc(e.message)}</div>`}
}
async function deleteRecord(id){if(!confirm('دڵنیایت لە سڕینەوەی ئەم تۆمارە؟'))return;await api('/api/admin/attendance/'+id,{method:'DELETE'});await loadRecords();await loadEmployees()}
async function logout(){await api('/api/logout',{method:'POST'});role=null;login()}function esc(s){return String(s).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}init();

// Built-in theme library: only whitelisted static filenames, persisted in SQLite settings.
const KOSARAN_BG_FILES={dark:'kurdish-dark-folklore.png',cream:'folk-cream.png',colorful:'folk-color.png',sand:'simple-sand.svg',sage:'simple-sage.svg',red:'folk-red.svg',blue:'folk-blue.svg'};
async function loadSelectedStaffBackground(){
 try{const r=await api('/api/staff/selected-background');const f=KOSARAN_BG_FILES[r.selected]||KOSARAN_BG_FILES.dark;
 document.documentElement.style.setProperty('--chosen-staff-bg',`url("/${f}")`);document.querySelector('.staff-full')?.classList.toggle('light-folklore', ['cream','colorful','sand','sage'].includes(r.selected))}
 catch(e){document.documentElement.style.setProperty('--chosen-staff-bg',`url("/${KOSARAN_BG_FILES.dark}")`)}
}
async function loadBuiltinBackgrounds(){
 try{const r=await api('/api/admin/builtin-backgrounds');
 const el=$('#builtinBackgrounds');if(!el)return;
 el.innerHTML=r.backgrounds.map(b=>`<div class="builtin-bg-card ${b.id===r.selected?'chosen':''}">
 <div class="builtin-bg-thumb" style="background-image:url('/${KOSARAN_BG_FILES[b.id]}')"></div>
 <div class="builtin-bg-info"><strong>${esc(b.name)}</strong>${b.id===r.selected?'<span class="chosen-mark">✓ چالاکە</span>':''}</div>
 <button class="primary" type="button" ${b.id===r.selected?'disabled':''} onclick="selectBuiltinBackground('${b.id}')">بەکارهێنان</button></div>`).join('');
 }catch(e){if($('#backgroundChooseMsg'))$('#backgroundChooseMsg').innerHTML=`<div class="error">${esc(e.message)}</div>`}
}
async function selectBuiltinBackground(id){
 try{await api('/api/admin/builtin-background',{method:'POST',body:JSON.stringify({id})});
 $('#backgroundChooseMsg').innerHTML='<div class="success">باگراوندەکە پاشەکەوت کرا.</div>';
 await loadBuiltinBackgrounds();
 }catch(e){$('#backgroundChooseMsg').innerHTML=`<div class="error">${esc(e.message)}</div>`}
}
