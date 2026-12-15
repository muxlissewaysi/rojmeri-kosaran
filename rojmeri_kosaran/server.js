const express=require('express');const session=require('express-session');const Database=require('better-sqlite3');const writeXlsxFile=require('write-excel-file/node');const path=require('path');
const app=express();require('fs').mkdirSync(path.join(__dirname,'db'),{recursive:true});const db=new Database(path.join(__dirname,'db','attendance.sqlite'));db.pragma('journal_mode=WAL');
db.exec(`CREATE TABLE IF NOT EXISTS employees(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT UNIQUE NOT NULL,active INTEGER DEFAULT 1);CREATE TABLE IF NOT EXISTS attendance(id INTEGER PRIMARY KEY AUTOINCREMENT,employee_id INTEGER NOT NULL,date TEXT NOT NULL,arrival TEXT,departure TEXT,leave INTEGER DEFAULT 0,FOREIGN KEY(employee_id) REFERENCES employees(id));CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);CREATE TABLE IF NOT EXISTS quotes(id INTEGER PRIMARY KEY AUTOINCREMENT,text TEXT NOT NULL,active INTEGER DEFAULT 1);CREATE TABLE IF NOT EXISTS rules(id INTEGER PRIMARY KEY AUTOINCREMENT,text TEXT NOT NULL,active INTEGER DEFAULT 1);CREATE TABLE IF NOT EXISTS fonts(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL UNIQUE,mime TEXT NOT NULL,data TEXT NOT NULL);CREATE TABLE IF NOT EXISTS backgrounds(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,mime TEXT NOT NULL,data TEXT NOT NULL);`);
const setting=(key,fallback)=>{const r=db.prepare('SELECT value FROM settings WHERE key=?').get(key);if(r)return r.value;db.prepare('INSERT OR IGNORE INTO settings(key,value) VALUES(?,?)').run(key,fallback);return fallback};
const adminUser=()=>setting('admin_user',process.env.ADMIN_USER||'admin');const adminPass=()=>setting('admin_pass',process.env.ADMIN_PASS||'admin123');const staffUser=()=>setting('staff_user',process.env.STAFF_USER||'staff');const staffPass=()=>setting('staff_pass',process.env.STAFF_PASS||'staff123');
function seedList(table,items){const count=db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get().c;if(!count){const ins=db.prepare(`INSERT INTO ${table}(text,active) VALUES(?,1)`);const tx=db.transaction(()=>items.forEach(x=>ins.run(x)));tx();}}
seedList('quotes',['بە هەموو هەنگاوێک، کارەکەمان بەرەو پێش دەچێت.','ڕێکخستن و پابەندی بنەمای تیمێکی بەهێزن.','ئەمڕۆ دەرفەتێکی نوێیە بۆ کارکردن و پێشکەوتن.']);
seedList('rules',['کاتی هاتن و ڕۆشتن بە دروستی تۆمار بکە.','پابەندی بە کاتی کار و یاساکانی شوێنەکە بکە.','لە کاتی کاردا هاوکاری و ڕێزگرتن لە یەکتر لەبیر مەکە.']);
app.use(express.json({limit:'20mb'}));app.use(express.urlencoded({extended:true}));app.use(session({secret:process.env.SESSION_SECRET||'change-this-secret',resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:'lax'}}));app.use(express.static(path.join(__dirname,'public')));
function auth(role){return (req,res,next)=>{if(req.session.role!==role)return res.status(401).json({error:'Unauthorized'});next()}}
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Baghdad'});const now=()=>new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Baghdad',hour:'2-digit',minute:'2-digit',second:'2-digit'});
app.post('/api/login',(req,res)=>{const {username,password}=req.body;if(username===adminUser()&&password===adminPass())req.session.role='admin';else if(username===staffUser()&&password===staffPass())req.session.role='staff';else return res.status(401).json({error:'ناوی بەکارهێنەر یان وشەی نهێنی هەڵەیە'});res.json({role:req.session.role})});
app.post('/api/logout',(req,res)=>req.session.destroy(()=>res.json({ok:true})));app.get('/api/me',(req,res)=>res.json({role:req.session.role||null}));
app.get('/api/employees',auth('staff'),(req,res)=>res.json(db.prepare('SELECT id,name FROM employees WHERE active=1 ORDER BY name').all()));
app.get('/api/staff/today',auth('staff'),(req,res)=>{const date=today();res.json(db.prepare('SELECT employee_id AS employeeId,arrival,departure,leave FROM attendance WHERE date=?').all(date));});
app.get('/api/staff/quotes',auth('staff'),(req,res)=>res.json(db.prepare('SELECT id,text FROM quotes WHERE active=1 ORDER BY id').all()));
app.get('/api/staff/rules',auth('staff'),(req,res)=>res.json(db.prepare('SELECT id,text FROM rules WHERE active=1 ORDER BY id').all()));
app.get('/api/staff/fonts',auth('staff'),(req,res)=>res.json(db.prepare('SELECT id,name,mime,data FROM fonts ORDER BY name').all()));
app.get('/api/staff/backgrounds',auth('staff'),(req,res)=>res.json(db.prepare('SELECT id,name,mime,data FROM backgrounds ORDER BY id').all()));
app.get('/api/admin/backgrounds',auth('admin'),(req,res)=>res.json(db.prepare('SELECT id,name,mime FROM backgrounds ORDER BY id').all()));
app.post('/api/admin/backgrounds',auth('admin'),(req,res)=>{const name=(req.body.name||'').trim(),mime=req.body.mime||'',data=req.body.data||'';if(!name||!data||!['image/jpeg','image/png','image/webp'].includes(mime))return res.status(400).json({error:'تەنیا JPG، PNG یان WEBP ڕێگەپێدراوە'});if(data.length>18000000)return res.status(400).json({error:'قەبارەی وێنەکە زۆرە'});const r=db.prepare('INSERT INTO backgrounds(name,mime,data) VALUES(?,?,?)').run(name,mime,data);res.json({ok:true,id:r.lastInsertRowid})});
app.delete('/api/admin/backgrounds/:id',auth('admin'),(req,res)=>{db.prepare('DELETE FROM backgrounds WHERE id=?').run(Number(req.params.id));res.json({ok:true})});
app.get('/api/admin/fonts',auth('admin'),(req,res)=>res.json(db.prepare('SELECT id,name,mime FROM fonts ORDER BY name').all()));
app.post('/api/admin/fonts',auth('admin'),(req,res)=>{const name=(req.body.name||'').trim();const mime=req.body.mime||'';const data=req.body.data||'';if(!name||!data||!['font/ttf','font/otf','application/x-font-ttf','application/x-font-opentype','application/octet-stream'].includes(mime))return res.status(400).json({error:'فایلی TTF یان OTF هەڵبژێرە'});if(data.length>12000000)return res.status(400).json({error:'قەبارەی فۆنت زۆرە'});try{const r=db.prepare('INSERT INTO fonts(name,mime,data) VALUES(?,?,?)').run(name,mime,data);res.json({ok:true,id:r.lastInsertRowid})}catch(e){res.status(400).json({error:'ئەم ناوی فۆنتە پێشتر هەیە'})}});
app.delete('/api/admin/fonts/:id',auth('admin'),(req,res)=>{db.prepare('DELETE FROM fonts WHERE id=?').run(Number(req.params.id));res.json({ok:true})});

// Seven built-in backgrounds; current choice lives in the existing settings table.
const BUILT_IN_BACKGROUNDS=[
 {id:'dark',name:'فۆلکلۆری تاریک (ئێستا)',file:'kurdish-dark-folklore.png'},
 {id:'cream',name:'فەرشی کوردی کلاسیکی',file:'folk-cream.png'},
 {id:'colorful',name:'فۆلکلۆری ڕەنگاوڕەنگ',file:'folk-color.png'},
 {id:'sand',name:'سادەی کرێمی',file:'simple-sand.svg'},
 {id:'sage',name:'سادەی سەوزی نەرم',file:'simple-sage.svg'},
 {id:'red',name:'فۆلکلۆری سووری تاریک',file:'folk-red.svg'},
 {id:'blue',name:'فۆلکلۆری شینی تاریک',file:'folk-blue.svg'}
];
app.get('/api/staff/selected-background',auth('staff'),(req,res)=>res.json({selected:setting('selected_staff_background','dark')}));
app.get('/api/admin/builtin-backgrounds',auth('admin'),(req,res)=>res.json({backgrounds:BUILT_IN_BACKGROUNDS,selected:setting('selected_staff_background','dark')}));
app.post('/api/admin/builtin-background',auth('admin'),(req,res)=>{
 const id=String(req.body.id||'');
 if(!BUILT_IN_BACKGROUNDS.some(b=>b.id===id))return res.status(400).json({error:'باگراوند نەدۆزرایەوە'});
 db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('selected_staff_background',id);
 res.json({ok:true,selected:id});
});
// Public About Me profile. Its editable values are stored on the persistent /app/db SQLite volume.
// The original picture and contact details remain the defaults until the admin saves changes.
const DEFAULT_ABOUT={name:'مخلیص عولا بایز حمد',phone:'07725424332',email:'Mukhlisawla@gmail.com'};
function getAboutMe(){
 const read=db.prepare('SELECT value FROM settings WHERE key=?');
 const value=(key,fallback)=>read.get(key)?.value??fallback;
 return {name:value('about_me_name',DEFAULT_ABOUT.name),phone:value('about_me_phone',DEFAULT_ABOUT.phone),email:value('about_me_email',DEFAULT_ABOUT.email),image:value('about_me_image','/about-me-photo.jpg')};
}
app.get('/api/about-me',(req,res)=>{
 res.set('Cache-Control','no-store');
 res.json(getAboutMe());
});
const saveAboutMeProfile=db.transaction(({name,phone,email,image})=>{
 const upsert=db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
 upsert.run('about_me_name',name);upsert.run('about_me_phone',phone);upsert.run('about_me_email',email);
 if(image!==undefined)upsert.run('about_me_image',image);
});
app.put('/api/admin/about-me',auth('admin'),(req,res)=>{
 const {name,phone,email,image}=req.body||{};
 if(typeof name!=='string'||typeof phone!=='string'||typeof email!=='string')return res.status(400).json({error:'ناو، ژمارە و ئیمەیل پێویستن'});
 const clean={name:name.trim(),phone:phone.trim(),email:email.trim()};
 if(!clean.name||clean.name.length>120||!clean.phone||clean.phone.length>40||!clean.email||clean.email.length>254)return res.status(400).json({error:'زانیارییەکان بە دروستی پڕ بکەرەوە'});
 if(!/^[0-9+()\-\s]{5,40}$/.test(clean.phone)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email))return res.status(400).json({error:'ژمارەی مۆبایل یان ئیمەیل دروست نییە'});
 if(image!==undefined){
  if(typeof image!=='string'||image.length>2900000)return res.status(400).json({error:'قەبارەی وێنەکە دەبێت لە ٢ مێگابایت کەمتر بێت'});
  const match=/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(image);
  if(!match||match[2].length%4!==0)return res.status(400).json({error:'تەنها وێنەی JPG، PNG یان WEBP ڕێگەپێدراوە'});
  const data=Buffer.from(match[2],'base64');
  if(!data.length||data.length>2*1024*1024)return res.status(400).json({error:'قەبارەی وێنەکە دەبێت لە ٢ مێگابایت کەمتر بێت'});
  const isJpeg=match[1]==='image/jpeg'&&data.subarray(0,3).equals(Buffer.from([0xff,0xd8,0xff]));
  const isPng=match[1]==='image/png'&&data.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'));
  const isWebp=match[1]==='image/webp'&&data.subarray(0,4).toString()==='RIFF'&&data.subarray(8,12).toString()==='WEBP';
  if(!isJpeg&&!isPng&&!isWebp)return res.status(400).json({error:'فایلی وێنەکە دروست نییە'});
  clean.image=image;
 }
 try{saveAboutMeProfile(clean);res.json({ok:true,profile:getAboutMe()});}
 catch(err){console.error('About Me update failed',err);res.status(500).json({error:'پاشەکەوتکردنی زانیارییەکان سەرکەوتوو نەبوو'});}
});
app.get('/api/staff/timers',auth('staff'),(req,res)=>res.json({ruleSeconds:Number(setting('rule_interval_seconds','30')),quoteSeconds:Number(setting('quote_interval_seconds','60')),fontFamily:setting('staff_font','Noto Sans Arabic'),accentColor:setting('staff_accent','#1769e0'),ruleFont:setting('rule_font','Noto Sans Arabic'),ruleSize:Number(setting('rule_size','18')),ruleMainFont:setting('rule_main_font',setting('rule_font','Noto Sans Arabic')),ruleMainSize:Number(setting('rule_main_size','20')),quoteFont:setting('quote_font','Noto Sans Arabic'),quoteSize:Number(setting('quote_size','28')),titleColor:setting('title_color','#172033'),ruleColor:setting('rule_color','#172033'),quoteColor:setting('quote_color','#1769e0')}));
// Attendance totals appear only for admins, to make permanent deletion consequences explicit.
app.get('/api/admin/employees',auth('admin'),(req,res)=>res.json(db.prepare('SELECT e.id,e.name,e.active,(SELECT COUNT(*) FROM attendance a WHERE a.employee_id=e.id) AS attendanceCount FROM employees e ORDER BY e.name').all()));
app.post('/api/admin/employees',auth('admin'),(req,res)=>{try{const name=(req.body.name||'').trim();if(!name)return res.status(400).json({error:'ناو پێویستە'});db.prepare('INSERT INTO employees(name,active) VALUES(?,1)').run(name);res.json({ok:true})}catch(e){res.status(400).json({error:'ئەم ناوە پێشتر هەیە'})}});
// Renaming the employee keeps the numeric ID, so all existing attendance entries remain attached.
app.put('/api/admin/employees/:id',auth('admin'),(req,res)=>{
 const id=Number(req.params.id);
 if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({error:'ناسنامەی کارمەند نادروستە'});
 const name=typeof req.body?.name==='string'?req.body.name.trim():'';
 if(!name||name.length>120)return res.status(400).json({error:'ناوی کارمەند دەبێت لە ١ بۆ ١٢٠ پیت بێت'});
 try{
  const result=db.prepare('UPDATE employees SET name=? WHERE id=?').run(name,id);
  if(!result.changes)return res.status(404).json({error:'کارمەند نەدۆزرایەوە'});
  res.json({ok:true,name});
 }catch(e){
  if(e.code&&e.code.startsWith('SQLITE_CONSTRAINT'))return res.status(409).json({error:'ئەم ناوە پێشتر هەیە'});
  console.error('Employee rename failed',e);res.status(500).json({error:'دەستکاریکردنی ناو سەرکەوتوو نەبوو'});
 }
});

// Hard delete only on explicit admin request, with exact-name confirmation.
// The employee and their attendance history are deleted together in a single transaction.
const permanentlyDeleteEmployee=db.transaction((id,confirmedName)=>{
 const employee=db.prepare('SELECT id,name FROM employees WHERE id=?').get(id);
 if(!employee)return {notFound:true};
 if(confirmedName!==employee.name)return {nameMismatch:true};
 const removedAttendance=db.prepare('DELETE FROM attendance WHERE employee_id=?').run(id).changes;
 const removedEmployees=db.prepare('DELETE FROM employees WHERE id=?').run(id).changes;
 if(removedEmployees!==1)throw new Error('Employee deletion was incomplete');
 return {ok:true,deletedAttendance:removedAttendance};
});
app.delete('/api/admin/employees/:id/permanent',auth('admin'),(req,res)=>{
 const id=Number(req.params.id);
 if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({error:'ناسنامەی کارمەند نادروستە'});
 if(req.body?.confirmPermanent!==true||typeof req.body?.confirmName!=='string')return res.status(400).json({error:'پشتڕاستکردنەوەی سڕینەوە پێویستە'});
 try{
  const result=permanentlyDeleteEmployee(id,req.body.confirmName);
  if(result.notFound)return res.status(404).json({error:'کارمەند نەدۆزرایەوە'});
  if(result.nameMismatch)return res.status(400).json({error:'ناوی پشتڕاستکردنەوە هاوشێوە نییە'});
  res.json(result);
 }catch(e){console.error('Permanent employee deletion failed',e);res.status(500).json({error:'سڕینەوە سەرکەوتوو نەبوو'});}
});
app.delete('/api/admin/employees/:id',auth('admin'),(req,res)=>{db.prepare('UPDATE employees SET active=0 WHERE id=?').run(req.params.id);res.json({ok:true})});app.post('/api/admin/employees/:id/restore',auth('admin'),(req,res)=>{db.prepare('UPDATE employees SET active=1 WHERE id=?').run(req.params.id);res.json({ok:true})});
app.post('/api/admin/leave',auth('admin'),(req,res)=>{const id=Number(req.body.employeeId),date=req.body.date||today();const e=db.prepare('SELECT id FROM employees WHERE id=?').get(id);if(!e)return res.status(404).json({error:'کارمەند نەدۆزرایەوە'});const old=db.prepare('SELECT id FROM attendance WHERE employee_id=? AND date=?').get(id,date);if(old)db.prepare('UPDATE attendance SET leave=1,arrival=NULL,departure=NULL WHERE id=?').run(old.id);else db.prepare('INSERT INTO attendance(employee_id,date,leave) VALUES(?,?,1)').run(id,date);res.json({ok:true})});
// Admin-only independent edits for arrival/departure; no existing database migration is required.
const validAdminDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
const parseAdminTime=value=>{
 if(value===null||value==='')return null;
 if(typeof value!=='string'||!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value))throw new Error('کات دەبێت لە نێوان 00:00 و 23:59 بێت');
 return value.length===5?value+':00':value;
};
app.put('/api/admin/attendance/:id',auth('admin'),(req,res)=>{
 const id=Number(req.params.id);if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({error:'ناسنامەی تۆمار دروست نییە'});
 const row=db.prepare('SELECT id,arrival,departure,leave FROM attendance WHERE id=?').get(id);
 if(!row)return res.status(404).json({error:'تۆمار نەدۆزرایەوە'});
 const {arrival,departure}=req.body||{};
 if(!Object.prototype.hasOwnProperty.call(req.body||{},'arrival')&&!Object.prototype.hasOwnProperty.call(req.body||{},'departure'))return res.status(400).json({error:'کاتی دەستکاریکراو دیاری بکە'});
 try{
  const a=arrival===undefined?row.arrival:parseAdminTime(arrival);
  const d=departure===undefined?row.departure:parseAdminTime(departure);
  if(row.leave&&(a!==null||d!==null))return res.status(400).json({error:'ئەم ڕۆژە مۆڵەتە. پێش دەستکاریکردنی کات مۆڵەتەکە بگۆڕە.'});
  db.prepare('UPDATE attendance SET arrival=?,departure=? WHERE id=?').run(a,d,id);
  res.json({ok:true,arrival:a,departure:d});
 }catch(e){res.status(400).json({error:e.message})}
});
// Create a manual attendance record for a date that does not already have one.
app.post('/api/admin/attendance',auth('admin'),(req,res)=>{
 const employeeId=Number(req.body?.employeeId),date=req.body?.date;
 if(!Number.isSafeInteger(employeeId)||employeeId<1||!validAdminDate(date))return res.status(400).json({error:'کارمەند و بەرواری دروست دیاری بکە'});
 const employee=db.prepare('SELECT id FROM employees WHERE id=?').get(employeeId);
 if(!employee)return res.status(404).json({error:'کارمەند نەدۆزرایەوە'});
 try{
  const arrival=parseAdminTime(req.body?.arrival??null),departure=parseAdminTime(req.body?.departure??null);
  if(arrival===null&&departure===null)return res.status(400).json({error:'لانیکەم یەک کاتی هاتن یان ڕۆشتن دیاری بکە'});
  const existing=db.prepare('SELECT id FROM attendance WHERE employee_id=? AND date=?').get(employeeId,date);
  if(existing)return res.status(409).json({error:'بۆ ئەم کارمەندە لەم بەروارە تۆمار هەیە؛ لە خشتەکە دەستکاری بکە'});
  const result=db.prepare('INSERT INTO attendance(employee_id,date,arrival,departure,leave) VALUES(?,?,?,?,0)').run(employeeId,date,arrival,departure);
  res.json({ok:true,id:result.lastInsertRowid});
 }catch(e){res.status(400).json({error:e.message})}
});
app.delete('/api/admin/attendance/:id',auth('admin'),(req,res)=>{const r=db.prepare('DELETE FROM attendance WHERE id=?').run(Number(req.params.id));if(!r.changes)return res.status(404).json({error:'تۆمار نەدۆزرایەوە'});res.json({ok:true})});
app.get('/api/admin/settings',auth('admin'),(req,res)=>res.json({adminUser:adminUser(),staffUser:staffUser(),ruleSeconds:Number(setting('rule_interval_seconds','30')),quoteSeconds:Number(setting('quote_interval_seconds','60')),fontFamily:setting('staff_font','Noto Sans Arabic'),accentColor:setting('staff_accent','#1769e0'),ruleFont:setting('rule_font','Noto Sans Arabic'),ruleSize:Number(setting('rule_size','18')),ruleMainFont:setting('rule_main_font',setting('rule_font','Noto Sans Arabic')),ruleMainSize:Number(setting('rule_main_size','20')),quoteFont:setting('quote_font','Noto Sans Arabic'),quoteSize:Number(setting('quote_size','28')),titleColor:setting('title_color','#172033'),ruleColor:setting('rule_color','#172033'),quoteColor:setting('quote_color','#1769e0')}));
app.post('/api/admin/settings',auth('admin'),(req,res)=>{const au=(req.body.adminUser||'').trim(),ap=req.body.adminPass||'',su=(req.body.staffUser||'').trim(),sp=req.body.staffPass||'';const rs=Math.max(5,Math.min(3600,Number(req.body.ruleSeconds)||30)),qs=Math.max(5,Math.min(3600,Number(req.body.quoteSeconds)||60));const ff=(req.body.fontFamily||'Noto Sans Arabic').trim();const ac=/^#[0-9a-fA-F]{6}$/.test(req.body.accentColor||'')?req.body.accentColor:'#1769e0';const rf=(req.body.ruleFont||'Noto Sans Arabic').trim();const rmf=(req.body.ruleMainFont||rf).trim();const rsiz=Math.max(12,Math.min(48,Number(req.body.ruleSize)||18));const rmsiz=Math.max(13,Math.min(52,Number(req.body.ruleMainSize)||20));const qf=(req.body.quoteFont||'Noto Sans Arabic').trim();const qsiz=Math.max(12,Math.min(60,Number(req.body.quoteSize)||28));const tc=/^#[0-9a-fA-F]{6}$/.test(req.body.titleColor||'')?req.body.titleColor:'#172033';const rc=/^#[0-9a-fA-F]{6}$/.test(req.body.ruleColor||'')?req.body.ruleColor:'#172033';const qc=/^#[0-9a-fA-F]{6}$/.test(req.body.quoteColor||'')?req.body.quoteColor:'#1769e0';if(!au||!su)return res.status(400).json({error:'ناوی بەکارهێنەر پێویستە'});db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('admin_user',au);if(ap)db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('admin_pass',ap);db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('staff_user',su);if(sp)db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('staff_pass',sp);db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('rule_interval_seconds',String(rs));db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('quote_interval_seconds',String(qs));db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('staff_font',ff);db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('staff_accent',ac);db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('rule_font',rf);db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('rule_main_font',rmf);db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('rule_main_size',String(rmsiz));db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('rule_size',String(rsiz));db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('quote_font',qf);db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('quote_size',String(qsiz));db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('title_color',tc);db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('rule_color',rc);db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run('quote_color',qc);res.json({ok:true})});
app.get('/api/admin/quotes',auth('admin'),(req,res)=>res.json(db.prepare('SELECT id,text,active FROM quotes ORDER BY id').all()));
app.post('/api/admin/quotes',auth('admin'),(req,res)=>{const text=(req.body.text||'').trim();if(!text)return res.status(400).json({error:'وتە پێویستە'});const r=db.prepare('INSERT INTO quotes(text,active) VALUES(?,1)').run(text);res.json({id:r.lastInsertRowid,ok:true})});
app.put('/api/admin/quotes/:id',auth('admin'),(req,res)=>{const text=(req.body.text||'').trim();if(!text)return res.status(400).json({error:'وتە پێویستە'});db.prepare('UPDATE quotes SET text=? WHERE id=?').run(text,Number(req.params.id));res.json({ok:true})});
app.delete('/api/admin/quotes/:id',auth('admin'),(req,res)=>{db.prepare('DELETE FROM quotes WHERE id=?').run(Number(req.params.id));res.json({ok:true})});
app.get('/api/admin/rules',auth('admin'),(req,res)=>res.json(db.prepare('SELECT id,text,active FROM rules ORDER BY id').all()));
app.post('/api/admin/rules',auth('admin'),(req,res)=>{const text=(req.body.text||'').trim();if(!text)return res.status(400).json({error:'یاسا پێویستە'});const r=db.prepare('INSERT INTO rules(text,active) VALUES(?,1)').run(text);res.json({id:r.lastInsertRowid,ok:true})});
app.put('/api/admin/rules/:id',auth('admin'),(req,res)=>{const text=(req.body.text||'').trim();if(!text)return res.status(400).json({error:'یاسا پێویستە'});db.prepare('UPDATE rules SET text=? WHERE id=?').run(text,Number(req.params.id));res.json({ok:true})});
app.delete('/api/admin/rules/:id',auth('admin'),(req,res)=>{db.prepare('DELETE FROM rules WHERE id=?').run(Number(req.params.id));res.json({ok:true})});
app.post('/api/attendance',auth('staff'),(req,res)=>{const id=Number(req.body.employeeId),type=req.body.type,date=today(),time=now();const e=db.prepare('SELECT id FROM employees WHERE id=? AND active=1').get(id);if(!e)return res.status(404).json({error:'کارمەند نەدۆزرایەوە'});let row=db.prepare('SELECT * FROM attendance WHERE employee_id=? AND date=?').get(id,date);if(!row){if(type!=='arrival')return res.status(400).json({error:'سەرەتا هاتن تۆمار بکە'});db.prepare('INSERT INTO attendance(employee_id,date,arrival,departure,leave) VALUES(?,?,?,NULL,0)').run(id,date,time);row=db.prepare('SELECT * FROM attendance WHERE id=last_insert_rowid()').get()}else{if(row.leave)return res.status(400).json({error:'ئەم کارمەندە مۆڵەتی بۆ ئەم ڕۆژە تۆمارکراوە'});if(type==='arrival'){if(row.arrival)return res.status(400).json({error:'هاتوونەکە پێشتر تۆمار کراوە'});db.prepare('UPDATE attendance SET arrival=? WHERE id=?').run(time,row.id)}else{if(!row.arrival)return res.status(400).json({error:'سەرەتا هاتن تۆمار بکە'});if(row.departure)return res.status(400).json({error:'ڕۆشتنەکە پێشتر تۆمار کراوە'});db.prepare('UPDATE attendance SET departure=? WHERE id=?').run(time,row.id)}}res.json({ok:true,time})});
app.get('/api/admin/attendance',auth('admin'),(req,res)=>{const from=req.query.from||'0000-01-01',to=req.query.to||'9999-12-31';res.json(db.prepare(`SELECT a.id,a.date,a.arrival,a.departure,a.leave,e.name FROM attendance a JOIN employees e ON e.id=a.employee_id WHERE a.date BETWEEN ? AND ? ORDER BY a.date DESC,e.name`).all(from,to))});
app.get('/api/admin/export',auth('admin'),async(req,res)=>{
  try {
    const rows=db.prepare(`SELECT
      e.name AS name,
      a.date AS date,
      COALESCE(a.arrival,'') AS arrival,
      COALESCE(a.departure,'') AS departure,
      CASE WHEN a.leave=1 THEN 'مۆڵەت' ELSE '' END AS status
      FROM attendance a
      JOIN employees e ON e.id=a.employee_id
      ORDER BY a.date DESC,e.name`).all();

    const formatExcelTime=(time)=>{
      if(!time)return '';
      const m=String(time).match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
      if(!m)return String(time);
      let h=Number(m[1]);
      if(h>23)return String(time);
      const ap=h>=12?'PM':'AM';
      h=h%12||12;
      return `${String(h).padStart(2,'0')}:${m[2]}:${m[3]||'00'} ${ap}`;
    };
    const data=[
      ['ناوی کارمەند','بەروار','کاتی هاتن','کاتی ڕۆشتن','دۆخ'],
      ...rows.map(r=>[r.name,r.date,formatExcelTime(r.arrival),formatExcelTime(r.departure),r.status])
    ].map(row=>row.map(value=>({value:String(value??''),type:String})));

    const buffer=await writeXlsxFile(data,{
      sheet:'ڕۆژمێری کۆساران',
      columns:[{width:28},{width:15},{width:15},{width:15},{width:15}]
    }).toBuffer();

    res.setHeader('Content-Disposition','attachment; filename="rojmeri-kosaran-12h.xlsx"');
    res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(buffer);
  } catch(err) {
    console.error('Excel export failed:',err);
    res.status(500).json({error:'دەرکردنی ڕاپۆرتی Excel سەرکەوتوو نەبوو'});
  }
});
app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));app.listen(process.env.PORT||3000,()=>console.log('Rojmeri Kosaran running on port '+(process.env.PORT||3000)));
