/* app-core.js: سپابیس، لاگ ان/سائن اپ، مینو، ہوم اور راستے */
const SB=supabase.createClient("https://brtijnvkvsxiavceccks.supabase.co","sb_publishable_l6AVf5lMYFfRrxxrGnX7Qw_zXJZzsl8");
let me=null,prof=null,tab="landing",TP={},TL=[],recovering=false;
const A=$("app"),say=t=>alert(t);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const RS={learner:"طالب علم",teacher:"استاد",admin:"ایڈمن"};
const ST={pending:"ایڈمن کی منظوری کا انتظار",admin_approved:"استاد کے جواب کا انتظار",admin_rejected:"ایڈمن نے منظور نہیں کی",accepted:"قبول ہو گئی ✅",rejected:"استاد نے معذرت کی"};
const VS={not_submitted:"ابھی جمع نہیں کی",pending:"ویریفکیشن کا انتظار",verified:"ویریفائی شدہ ✅",rejected:"مسترد"};
const FS={unpaid:"ادا نہیں ہوئی",pending:"جانچ میں",paid:"ادا شدہ ✅"};
const wait=()=>{A.innerHTML='<div class="p">⏳ لوڈ ہو رہا ہے…</div>'};
const PUB=["landing","login","signup","forgot","privacy","practice"];
const TT={landing:"ڈیجیٹل استاد",login:"لاگ ان",signup:"نیا اکاؤنٹ",forgot:"پاسورڈ کی بحالی",recover:"نیا پاسورڈ",home:"ہوم",practice:"قرآن پاک کی مشق",noorani:"نورانی قاعدہ",teachers:"اساتذہ",myreq:"میری ریکویسٹس",tprofile:"استاد کی پروفائل",treq:"ریکویسٹس",admin:"ایڈمن پینل",account:"میرا کھاتہ",privacy:"پرائیویسی اور اصول"};
const logo=z=>`<img src="logo.webp" width="${z}" height="${z}" alt="ڈیجیٹل استاد" style="display:block;margin:6px auto">`;

async function loadProf(){
  prof=null;if(!me)return;
  let {data,error}=await SB.from("profiles").select("*").eq("id",me.id).maybeSingle();
  if(error){say("پروفائل لوڈ کرنے میں خرابی: "+error.message);return}
  if(!data){
    const m=me.user_metadata||{};
    const row={id:me.id,full_name:m.full_name||"",gender:m.gender==="female"?"female":"male",role:m.role==="teacher"?"teacher":"learner",fee_status:"unpaid"};
    if(m.dob&&row.role==="learner")row.dob=m.dob;
    const res=await SB.from("profiles").upsert(row).select("*").maybeSingle();
    if(res.error){say("پروفائل بنانے میں خرابی: "+res.error.message);return}
    data=res.data||row}
  data.role=String(data.role||"learner").trim().toLowerCase();
  if(!data.fee_status)data.fee_status="unpaid";
  prof=data}

/* ---- مینو اور راستے ---- */
function menuItems(){
  if(!me)return[["landing","🏠 شروع"],["login","🔑 لاگ ان"],["signup","📝 نیا اکاؤنٹ"],["practice","📖 مشق (بغیر اکاؤنٹ)"],["privacy","🔒 پرائیویسی اور اصول"]];
  const r=prof&&prof.role,L=[["home","🏠 ہوم"],["practice","📖 قرآن پاک کی مشق"],["noorani","🔤 نورانی قاعدہ"]];
  if(r==="learner")L.push(["teachers","👨‍🏫 اساتذہ"],["myreq","📨 میری ریکویسٹس"]);
  if(r==="teacher")L.push(["tprofile","📝 میری پروفائل"],["treq","📨 ریکویسٹس"]);
  if(r==="admin")L.push(["admin","🛡 ایڈمن پینل"]);
  L.push(["account","👤 میرا کھاتہ"],["privacy","🔒 پرائیویسی اور اصول"]);return L}
function renderBar(){
  $("ttl").textContent=TT[tab]||"";
  $("menu").innerHTML='<button onclick="closeMenu()">✕ بند کریں</button>'+menuItems().map(([k,l])=>`<button class="${k===tab?"on":""}" onclick="go('${k}')">${l}</button>`).join("")+(me?'<button onclick="logout()">🚪 لاگ آؤٹ</button>':"")}
const toggleMenu=()=>{$("menu").hidden=!$("menu").hidden},closeMenu=()=>{$("menu").hidden=true};
async function logout(){closeMenu();await SB.auth.signOut()}
function go(k){
  if(!me&&!PUB.includes(k))k="landing";
  if(me&&["landing","login","signup","forgot"].includes(k))k="home";
  if(k!=="practice"&&typeof listening!=="undefined"&&listening)halt();
  tab=k;closeMenu();
  const isP=k==="practice";$("practice").hidden=!isP;A.hidden=isP;renderBar();
  if(!isP){(Pages[k]||Views[k]||Pages.home)()}
  window.scrollTo(0,0)}
async function syncUser(ss){
  me=ss?ss.user:null;
  if(!me){const r=await SB.auth.getSession();me=r.data&&r.data.session?r.data.session.user:null}
  await loadProf();
  if(me&&(location.hash.includes("access_token")||location.search.includes("code=")))history.replaceState(null,"",location.pathname);
  if(recovering&&me){go("recover");return}
  if(me&&["landing","login","signup","forgot"].includes(tab))tab="home";
  go(tab)}
SB.auth.onAuthStateChange((ev,ss)=>{if(ev==="PASSWORD_RECOVERY")recovering=true;setTimeout(()=>syncUser(ss),0)});

/* ---- سائن اپ / لاگ ان ---- */
const em=()=>$("em").value.trim();
async function doLogin(){
  const email=em(),password=$("pw").value;if(!email||!password)return say("ای میل اور پاسورڈ لکھیں");
  const{error}=await SB.auth.signInWithPassword({email,password});
  if(error)say(/confirm/i.test(error.message)?"پہلے ای میل کی تصدیق کریں (ان باکس اور Spam دیکھیں)۔":"ای میل یا پاسورڈ غلط ہے۔")}
function roleChg(){const r=document.querySelector('input[name=role]:checked').value;$("lbox").hidden=r!=="learner"}
async function doSignup(){
  const email=em(),pw=$("pw").value,name=$("fn").value.trim(),gender=$("gn").value;
  const role=document.querySelector('input[name=role]:checked').value,dob=role==="learner"?$("db").value:"";
  if(name.length<2)return say("پورا نام لکھیں");
  if(!email)return say("ای میل لکھیں");
  if(pw.length<8)return say("پاسورڈ کم از کم 8 حروف کا ہو");
  if(pw!==$("pw2").value)return say("دونوں پاسورڈ ایک جیسے نہیں");
  if(role==="learner"){
    if(!dob)return say("تاریخ پیدائش لکھیں");
    const d=new Date(dob),now=new Date();
    if(isNaN(d)||d>now||d.getFullYear()<1920)return say("تاریخ پیدائش درست نہیں");
    if((now-d)/31557600000<18&&!$("gd").checked)return say("18 سال سے کم عمر طالب علم کا اکاؤنٹ والدین یا سرپرست بنائیں۔ نیچے والا خانہ ٹک کریں۔")}
  const{data,error}=await SB.auth.signUp({email,password:pw,options:{emailRedirectTo:location.origin+location.pathname,data:{role,full_name:name,gender,dob}}});
  if(error)return say("خرابی: "+error.message);
  if(!data.session)A.innerHTML=`<div class="p hero"><h2>ای میل چیک کریں 📧</h2><p>تصدیقی لنک <b dir="ltr">${esc(email)}</b> پر بھیج دیا گیا ہے۔ اس پر ٹیپ کریں، پھر لاگ ان کریں۔ (Spam بھی دیکھ لیں)</p><button class="big alt" onclick="go('login')">لاگ ان</button></div>`}
async function doForgot(){
  const email=em();if(!email)return say("ای میل لکھیں");
  const{error}=await SB.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
  say(error?"خرابی: "+error.message:"اگر یہ ای میل رجسٹرڈ ہے تو پاسورڈ بدلنے کا لنک بھیج دیا گیا ہے۔")}
async function doRecover(){
  const p=$("pw").value;if(p.length<8)return say("پاسورڈ کم از کم 8 حروف کا ہو");
  if(p!==$("pw2").value)return say("دونوں پاسورڈ ایک جیسے نہیں");
  const{error}=await SB.auth.updateUser({password:p});if(error)return say("خرابی: "+error.message);
  recovering=false;say("پاسورڈ بدل گیا۔");go("home")}
async function saveAcc(){
  const u={full_name:$("a1").value.trim(),phone:$("a3").value.trim(),city:$("a4").value.trim(),country:$("a5").value.trim()};
  if(!prof.gender&&$("a2"))u.gender=$("a2").value;
  if(!prof.dob&&$("a6")&&$("a6").value)u.dob=$("a6").value;
  const{error}=await SB.from("profiles").update(u).eq("id",me.id);
  await loadProf();say(error?(error.code==="23505"?"یہ فون نمبر پہلے سے کسی استاد کے پاس درج ہے۔":"خرابی: "+error.message):"محفوظ ہو گیا۔");go("account")}

/* ---- صفحات ---- */
const Pages={
  landing(){A.innerHTML=`<div class="p hero">${logo(190)}<small>تلاوت درست کرنے میں آپ کا اے آئی ساتھی</small>
    <button class="big" onclick="go('signup')">📝 نیا اکاؤنٹ بنائیں</button><button class="big alt" onclick="go('login')">🔑 لاگ ان کریں</button>
    <a class="lk" onclick="go('practice')">بغیر اکاؤنٹ مشق دیکھیں</a><a class="lk" onclick="go('privacy')">پرائیویسی اور اصول</a></div>`},
  login(){A.innerHTML=`<div class="p"><h2>لاگ ان</h2>
    <input id="em" type="email" dir="ltr" placeholder="Email" autocomplete="username"><input id="pw" type="password" dir="ltr" placeholder="پاسورڈ" autocomplete="current-password">
    <button class="big" onclick="doLogin()">لاگ ان</button><a class="lk" onclick="go('forgot')">پاسورڈ بھول گئے؟</a><a class="lk" onclick="go('signup')">نیا اکاؤنٹ بنائیں</a></div>`},
  signup(){A.innerHTML=`<div class="p"><h2>نیا اکاؤنٹ بنائیں</h2>
    <label><input type="radio" name="role" value="learner" checked onchange="roleChg()"> قرآن سیکھنا چاہتا/چاہتی ہوں</label>
    <label><input type="radio" name="role" value="teacher" onchange="roleChg()"> قرآن پڑھانا چاہتا/چاہتی ہوں</label>
    <input id="fn" placeholder="پورا نام"><select id="gn"><option value="male">مرد / لڑکا</option><option value="female">خاتون / لڑکی</option></select>
    <div id="lbox"><small>تاریخ پیدائش (طالب علم کی)</small><input id="db" type="date">
    <label><input type="checkbox" id="gd"> میں اس طالب علم کا والد/والدہ یا سرپرست ہوں (18 سال سے کم عمر کے لیے ضروری)</label></div>
    <input id="em" type="email" dir="ltr" placeholder="Email" autocomplete="username">
    <input id="pw" type="password" dir="ltr" placeholder="پاسورڈ (کم از کم 8 حروف)" autocomplete="new-password"><input id="pw2" type="password" dir="ltr" placeholder="پاسورڈ دوبارہ" autocomplete="new-password">
    <button class="big" onclick="doSignup()">اکاؤنٹ بنائیں</button><a class="lk" onclick="go('login')">پہلے سے اکاؤنٹ ہے؟ لاگ ان</a></div>`},
  forgot(){A.innerHTML=`<div class="p"><h2>پاسورڈ کی بحالی</h2><input id="em" type="email" dir="ltr" placeholder="Email"><button class="big" onclick="doForgot()">بحالی کا لنک بھیجیں</button><a class="lk" onclick="go('login')">واپس لاگ ان</a></div>`},
  recover(){A.innerHTML=`<div class="p"><h2>نیا پاسورڈ</h2><input id="pw" type="password" dir="ltr" placeholder="نیا پاسورڈ (کم از کم 8 حروف)" autocomplete="new-password"><input id="pw2" type="password" dir="ltr" placeholder="دوبارہ لکھیں" autocomplete="new-password"><button class="big" onclick="doRecover()">پاسورڈ بدلیں</button></div>`},
  home(){const r=prof&&prof.role;
    A.innerHTML=`<div class="p hero">${logo(70)}<small>السلام علیکم ${esc(prof&&prof.full_name)}</small></div>
    ${r==="learner"&&prof&&!prof.dob?`<div class="warn">⚠️ پروفائل مکمل کریں: تاریخ پیدائش لکھیں تاکہ مناسب اساتذہ نظر آئیں۔ <a class="lk" onclick="go('account')">کھاتہ کھولیں</a></div>`:""}
    <div class="boxes"><div class="box" onclick="go('noorani')"><span>🔤</span><b>نورانی قاعدہ</b></div><div class="box" onclick="go('practice')"><span>📖</span><b>قرآن پاک</b></div></div>
    ${r==="learner"?`<button class="big alt" onclick="go('teachers')">👨‍🏫 اساتذہ تلاش کریں</button>`:""}
    ${r==="teacher"?`<button class="big alt" onclick="go('tprofile')">📝 میری پروفائل</button>`:""}
    ${r==="admin"?`<button class="big alt" onclick="go('admin')">🛡 ایڈمن پینل</button>`:""}`},
  noorani(){A.innerHTML=`<div class="p hero"><h2>🔤 نورانی قاعدہ</h2><p>یہ حصہ جلد آ رہا ہے، ان شاء اللہ۔</p></div>`},
  account(){const p=prof;
    if(!p){A.innerHTML=`<div class="p">پروفائل نہیں ملی۔ لاگ آؤٹ کر کے دوبارہ لاگ ان کریں۔<br><button onclick="logout()">لاگ آؤٹ</button></div>`;return}
    A.innerHTML=`<div class="p"><h2>میرا کھاتہ</h2><small dir="ltr">${esc(me.email)}</small> <small>· ${RS[p.role]}</small>
    <input id="a1" placeholder="نام" value="${esc(p.full_name)}">
    ${p.gender?`<p>جنس: <b>${p.gender==="female"?"خاتون / لڑکی":"مرد / لڑکا"}</b> <small>(بدلنے کے لیے ایڈمن سے رابطہ کریں)</small></p>`:`<select id="a2"><option value="male">مرد / لڑکا</option><option value="female">خاتون / لڑکی</option></select>`}
    ${p.role==="learner"?(p.dob?`<p>تاریخ پیدائش: <b dir="ltr">${esc(p.dob)}</b> <small>(بدلنے کے لیے ایڈمن سے رابطہ کریں)</small></p>`:`<small>تاریخ پیدائش</small><input id="a6" type="date">`):""}
    <input id="a3" dir="ltr" placeholder="${p.role==="learner"?"والدین کا فون / واٹس ایپ":"فون / واٹس ایپ"}" value="${esc(p.phone)}"><input id="a4" placeholder="شہر" value="${esc(p.city)}"><input id="a5" placeholder="ملک" value="${esc(p.country)}">
    <button class="big" onclick="saveAcc()">محفوظ کریں</button>
    ${p.role==="teacher"?`<p>فیس کی حالت: <b>${FS[p.fee_status]}</b></p>`:""}</div>`},
  privacy(){A.innerHTML=`<div class="p pv"><h2>پرائیویسی اور اصول</h2><div class="warn">یہ ابتدائی مسودہ ہے؛ لانچ سے پہلے کسی وکیل سے جانچ کروائی جائے گی۔</div>
    <h3>ہم کیا کرتے ہیں</h3><p>ہم صرف استاد اور شاگرد کو آپس میں ملاتے ہیں۔ تعلیم اور فیس کا معاملہ دونوں فریقوں کی اپنی ذمہ داری ہے، ویب سائٹ اس کی ذمہ دار نہیں۔</p>
    <h3>ادائیگی میں احتیاط</h3><p>کسی بھی استاد کو ایک ماہ کی کلاسوں سے پہلے ادائیگی نہ کریں۔</p>
    <h3>رپورٹ</h3><p>کسی استاد سے فراڈ یا نامناسب رویہ ہو تو اس کی پروفائل پر "رپورٹ" دبائیں۔ ایڈمن جانچ کر کے کارروائی کرے گا۔</p>
    <h3>بچوں کی حفاظت</h3><ul><li>بچوں کا اکاؤنٹ والدین یا سرپرست بنائیں۔</li><li>کلاس کے وقت والدین قریب رہیں۔</li><li>10 سال سے بڑے بچے اور بالغ صرف اپنی جنس کے اساتذہ کو ریکویسٹ بھیج سکتے ہیں۔</li><li>پلیٹ فارم سے باہر نجی رابطے سے پرہیز کریں۔</li></ul>
    <h3>آپ کی معلومات</h3><p>آپ کی معلومات صرف خدمت فراہم کرنے کے لیے استعمال ہوتی ہیں۔ فون نمبر دوسرے فریق کو تب ملتا ہے جب ریکویسٹ قبول ہو جائے۔</p></div>`}
};
renderBar();wait();
setTimeout(()=>{if(A.textContent.includes("⏳"))syncUser(null)},4000);
