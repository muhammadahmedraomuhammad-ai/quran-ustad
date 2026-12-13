/* app-views.js: اساتذہ، ریکویسٹ، پروفائل اور ایڈمن کے صفحات */
function reqErr(e){if(e.code==="23505")return "اس استاد کو آپ کی ریکویسٹ پہلے سے کھلی ہے۔";if(e.code==="42501")return "ریکویسٹ نہیں بھیجی جا سکتی: یا تو عمر/جنس کے اصول کے مطابق یہ استاد آپ کے لیے نہیں، یا آپ کی 3 کھلی ریکویسٹیں پوری ہیں۔";return "خرابی: "+e.message}
async function reqT(id){const m=prompt("استاد کے لیے مختصر پیغام (کون سی سورت، کون سا وقت):");if(m===null)return;
  const{error}=await SB.from("requests").insert({learner_id:me.id,teacher_id:id,message:m});
  say(error?reqErr(error):"آپ کی ریکویسٹ ویریفائی ہونے کے لیے بھیج دی گئی ہے۔ سب کچھ ٹھیک ہوا تو عام طور پر 24 گھنٹے میں منظوری مل جائے گی۔")}
async function repT(id){const m=prompt("رپورٹ کی وجہ لکھیں:");if(!m)return;
  const{error}=await SB.from("reports").insert({reporter_id:me.id,reported_id:id,reason:m});say(error?"خرابی: "+error.message:"رپورٹ ہماری ٹیم کو بھیج دی گئی۔")}
function drawT(){const f=$("tf").value,L=TL.filter(t=>f==="all"||t.gender===f);
  $("tl").innerHTML=L.length?L.map(t=>`<div class="p">${t.photo_path&&PH[t.photo_path]?`<img src="${PH[t.photo_path]}" class="ph" alt="">`:""}<b>${esc(t.full_name)}</b> <small>${esc(t.city)} ${t.wifaq_registered?"· وفاق رجسٹرڈ ✅":""}</small><div class="tr">${esc(t.education)}</div><div>${esc(t.bio)}</div><div class="row"><button onclick="reqT('${t.id}')">ریکویسٹ بھیجیں</button><button onclick="repT('${t.id}')">رپورٹ</button></div></div>`).join(""):'<div class="p">ابھی کوئی ویریفائی شدہ استاد نہیں۔</div>'}

async function upSanad(inp){
  const f=inp.files[0];if(!f)return;
  if(f.size>5*1024*1024)return say("فائل 5 MB سے چھوٹی ہونی چاہیے۔");
  const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","application/pdf":"pdf"}[f.type];
  if(!ext)return say("صرف JPG، PNG، WEBP تصویر یا PDF قبول ہے۔");
  $("sn").textContent="⏳ سند اپلوڈ ہو رہی ہے…";
  const path=`${me.id}/${Date.now()}.${ext}`;
  const u=await SB.storage.from("sanad").upload(path,f,{contentType:f.type});
  if(u.error){$("sn").textContent="❌ سند اپلوڈ نہیں ہوئی";return say("اپلوڈ خرابی: "+u.error.message)}
  const r=await SB.from("teacher_profiles").upsert({user_id:me.id,sanad_path:path});
  if(r.error){$("sn").textContent="❌ سند محفوظ نہیں ہوئی";return say("خرابی: "+r.error.message)}
  TP.sanad_path=path;refreshCk();$("sn").textContent="✅ سند اپلوڈ ہو گئی: "+f.name;inp.value=""}
async function saveT(submit){
  if(!(await ensureCnic(submit)))return;
  const row={user_id:me.id,bio:$("t1").value.trim(),education:$("t2").value.trim(),experience:$("t3").value.trim(),wifaq_registered:$("t4").checked,photo_public:$("t7").checked};
  if(submit){
    const miss=[];
    if(!row.education)miss.push("تعلیم / ڈگری");
    if(!TP.sanad_path)miss.push("سند کی فائل");
    if(!TP.photo_path)miss.push("پروفائل تصویر");
    if(!TP.cnic_hash)miss.push("شناختی کارڈ نمبر");
    if(!(prof&&prof.phone))miss.push("کھاتے میں فون نمبر");
    if(miss.length)return say("ابھی یہ باقی ہے: "+miss.join("، ")+"۔");
    row.verification_status="pending"}
  const{error}=await SB.from("teacher_profiles").upsert(row);
  if(error)return say("خرابی: "+error.message);
  if(submit){say("آپ کی درخواست ویریفائی ہونے کے لیے بھیج دی گئی ہے۔ سب کچھ ٹھیک ہوا تو عام طور پر 24 گھنٹے میں منظوری مل جائے گی۔ اب کھلنے والے کارڈ اور اپنے شناختی کارڈ کی تصویر واٹس ایپ پر بھیجیں۔");await showCard()}
  else say("محفوظ ہو گیا۔");
  Views.tprofile()}
async function ansReq(id,ok){const{error}=await SB.from("requests").update({status:ok?"accepted":"rejected"}).eq("id",id);if(error)say(error.message);Views.treq()}

async function verT(id,ok){const n=ok?null:prompt("مسترد کرنے کی وجہ:");if(!ok&&n===null)return;
  const{error}=await SB.from("teacher_profiles").update({verification_status:ok?"verified":"rejected",admin_note:n,...(ok?{photo_approved:true}:{})}).eq("user_id",id);if(error)say(error.message);Views.admin()}
const SAN={};
async function seeSanad(u){const p=SAN[u];if(!p)return say("سند نہیں ملی");const{data,error}=await SB.storage.from("sanad").createSignedUrl(p,300);if(error)return say(error.message);window.open(data.signedUrl,"_blank")}
async function admReq(id,ok){const{error}=await SB.from("requests").update({status:ok?"admin_approved":"admin_rejected"}).eq("id",id);if(error)say(error.message);Views.admin()}
async function repClose(id){await SB.from("reports").update({status:"closed"}).eq("id",id);Views.admin()}
async function setFee(id,paid,role){const{error}=await SB.from("profiles").update({fee_status:paid?"paid":"unpaid",plan:paid&&role==="teacher"?"premium":"free"}).eq("id",id);if(error)say(error.message);Views.admin()}

const Views={
  async teachers(){
    if(!prof||!prof.dob||!prof.gender){A.innerHTML='<div class="p">⚠️ اساتذہ دیکھنے کے لیے پہلے اپنے کھاتے میں <b>تاریخ پیدائش اور جنس</b> مکمل کریں۔<br><button onclick="go(\'account\')">کھاتہ کھولیں</button></div>';return}
    wait();const{data}=await SB.from("public_teachers").select("*");TL=data||[];await loadPhotos(TL.map(t=>t.photo_path));
    A.innerHTML=`<div class="p"><select id="tf" onchange="drawT()"><option value="all">سب اساتذہ</option><option value="female" ${prof&&prof.gender==="female"?"selected":""}>خواتین اساتذہ</option><option value="male">مرد اساتذہ</option></select></div><div id="tl"></div>`;drawT()},
  async myreq(){wait();
    const{data:R,error}=await SB.from("my_learner_requests").select("*").order("created_at",{ascending:false});
    if(error)return say("خرابی: "+error.message);
    A.innerHTML=R&&R.length?R.map(r=>`<div class="p"><b>${esc(r.full_name||"استاد")}</b><div>${ST[r.status]}</div><div class="tr">${esc(r.message)}</div>${r.status==="accepted"?`<div>📞 ${esc(r.phone||"فون نہیں دیا")}</div>`:""}</div>`).join(""):'<div class="p">ابھی کوئی ریکویسٹ نہیں۔</div>'},
  async tprofile(){wait();const{data}=await SB.from("teacher_profiles").select("*").eq("user_id",me.id).maybeSingle();TP=data||{};
    A.innerHTML=`<div class="p"><h2>استاد کی پروفائل</h2><p>حالت: <b>${VS[TP.verification_status||"not_submitted"]}</b></p>${TP.admin_note?`<p class="tr">ہماری ٹیم کا نوٹ: ${esc(TP.admin_note)}</p>`:""}
    <div class="ck" id="ckl">${ckHtml()}</div>
    <textarea id="t1" rows="3" placeholder="اپنے بارے میں">${esc(TP.bio)}</textarea>
    <input id="t2" oninput="refreshCk()" placeholder="تعلیم / ڈگری" value="${esc(TP.education)}"><input id="t3" placeholder="تجربہ" value="${esc(TP.experience)}">
    <label><input type="checkbox" id="t4" ${TP.wifaq_registered?"checked":""}> وفاق المدارس سے رجسٹرڈ / سند موجود ہے</label>
    <p id="sn">سند: ${TP.sanad_path?"✅ اپلوڈ ہو چکی (نئی چنیں تو بدل جائے گی)":"ابھی اپلوڈ نہیں ہوئی"}</p>
    <label class="filebtn" for="t5">📎 سند کی تصویر یا PDF چنیں</label><input type="file" id="t5" accept="image/jpeg,image/png,image/webp,application/pdf" hidden onchange="upSanad(this)">
    <p id="pn">تصویر: ${TP.photo_path?"✅ اپلوڈ ہو چکی":"ابھی نہیں"}</p><img id="pimg" class="ph" alt="" hidden>
    <label class="filebtn" for="t6">📷 پروفائل تصویر چنیں</label><input type="file" id="t6" accept="image/jpeg,image/png,image/webp" hidden onchange="upPhoto(this)">
    <label><input type="checkbox" id="t7" ${(TP.photo_public==null?(prof&&prof.gender==="male"):TP.photo_public)?"checked":""}> میری تصویر طلبہ کو اساتذہ کی فہرست میں دکھائیں</label>
    <div class="tr">تصویر منظوری کے بعد طلبہ کو نظر آئے گی۔</div>
    <div class="trust">🔒 <b>آپ کی معلومات محفوظ ہیں</b><br>• کیوں: بچوں کے ساتھ کام کرنے والوں کی اصل شناخت جانچنے کے لیے۔<br>• شناختی کارڈ کا صرف <b>سامنے والا رخ</b> بھیجیں۔<br>• آپ کا نمبر ہمارے ڈیٹابیس میں اصل صورت میں نہیں رہتا، صرف ایک الجھا ہوا نشان رہتا ہے۔<br>• جانچ کے بعد آپ کی بھیجی ہوئی تصاویر ڈیلیٹ کر دی جاتی ہیں، اور یہاں "ڈیلیٹ ہو چکی ہیں" لکھا آ جاتا ہے۔</div>
    <p>شناختی کارڈ: <b id="cs">${TP.cnic_checked?"✅ جانچ ہو چکی":TP.cnic_hash?"✅ نمبر درج ہے (جانچ باقی)":"ابھی درج نہیں"}</b></p>
    <input id="cn" dir="ltr" inputmode="numeric" placeholder="شناختی کارڈ نمبر (13 ہندسے)" maxlength="15">
    <div class="tr">نمبر لکھ دیں۔ "محفوظ کریں"، "تصدیقی کارڈ" یا "ویریفکیشن کے لیے بھیجیں" میں سے جو بھی دبائیں گے، نمبر خود محفوظ ہو جائے گا۔</div>
    <div class="row"><button onclick="showCard()">🖨 تصدیقی کارڈ بنائیں</button><button onclick="videoVerify()">📞 ویڈیو کال پر شناخت</button></div>
    <div class="row"><button onclick="saveT(false)">محفوظ کریں</button>${["not_submitted","rejected"].includes(TP.verification_status||"not_submitted")?'<button onclick="saveT(true)">ویریفکیشن کے لیے بھیجیں</button>':""}</div></div>`;
    if(TP.photo_path)signedUrl(TP.photo_path).then(u=>{if(u&&$("pimg")){$("pimg").src=u;$("pimg").hidden=false}})},
  async treq(){wait();
    const{data:R,error}=await SB.from("my_teacher_requests").select("*").order("created_at",{ascending:false});
    if(error)return say("خرابی: "+error.message);
    A.innerHTML=R&&R.length?R.map(r=>`<div class="p"><b>${esc(r.full_name||"طالب علم")}</b> <small>${esc(r.city)}</small><div class="tr">${esc(r.message)}</div><div>${ST[r.status]}</div>
      ${r.status==="accepted"?`<div>📞 ${esc(r.phone||"فون نہیں دیا")}</div>`:""}
      ${r.status==="admin_approved"?`<div class="row"><button onclick="ansReq(${r.id},true)">قبول</button><button onclick="ansReq(${r.id},false)">معذرت</button></div>`:""}</div>`).join(""):'<div class="p">ابھی کوئی ریکویسٹ نہیں۔ (ریکویسٹ ایڈمن کی منظوری کے بعد یہاں آتی ہے۔)</div>'},
  async admin(){wait();
    const[a,b,c,d,e,f]=await Promise.all([
      SB.from("teacher_profiles").select("*,p:profiles!user_id(full_name,phone,city,gender)").eq("verification_status","pending"),
      SB.from("requests").select("*,l:profiles!learner_id(full_name),t:profiles!teacher_id(full_name)").eq("status","pending"),
      SB.from("reports").select("*,r:profiles!reporter_id(full_name),x:profiles!reported_id(full_name)").eq("status","open"),
      SB.from("profiles").select("id,full_name,role,fee_status,phone,city").neq("role","admin").order("created_at",{ascending:false}).limit(50),
      SB.from("teacher_profiles").select("user_id,photo_path,p:profiles!user_id(full_name)").eq("verification_status","verified").eq("photo_approved",false).not("photo_path","is",null),
      SB.from("teacher_profiles").select("user_id,p:profiles!user_id(full_name)").eq("cnic_checked",true).is("docs_deleted_at",null)]);
    (a.data||[]).forEach(t=>{SAN[t.user_id]=t.sanad_path});
    setTimeout(()=>{(a.data||[]).forEach(async t=>{const u=await signedUrl(t.photo_path),el=$("ph_"+t.user_id);if(u&&el){el.src=u;el.hidden=false}});(e.data||[]).forEach(async t=>{const u=await signedUrl(t.photo_path),el=$("pp_"+t.user_id);if(u&&el){el.src=u;el.hidden=false}})},0);
    const sec=(t,L,f)=>`<div class="p"><h2>${t} (${(L||[]).length})</h2>${(L||[]).length?L.map(f).join(""):"<small>کچھ نہیں</small>"}</div>`;
    A.innerHTML=
      sec("ویریفکیشن کے منتظر اساتذہ",a.data,t=>`<div class="p"><b>${esc(t.p&&t.p.full_name)}</b> <small>${esc(t.p&&t.p.city)} · ${esc(t.p&&t.p.phone)}</small><div>${esc(t.education)}</div><div class="tr">${esc(t.experience)} ${t.wifaq_registered?"· وفاق ✅":""}</div><img id="ph_${t.user_id}" class="ph" alt="" hidden>
        <div class="tr">فون: <span dir="ltr">${esc(t.p&&t.p.phone)}</span> · کوڈ: <b dir="ltr">${esc(t.verify_code)}</b> · ${t.cnic_hash?"کارڈ نمبر درج ✅":"کارڈ نمبر درج نہیں ❌"} · ${t.cnic_checked?"جانچ ہو چکی ✅":"جانچ باقی"}</div>
        <input id="cn_${t.user_id}" dir="ltr" inputmode="numeric" placeholder="کارڈ پر لکھا نمبر"><input id="cd_${t.user_id}" dir="ltr" placeholder="سیلفی میں لکھا کوڈ (QS-…)">
        <div class="row"><button onclick="admCheck('${t.user_id}')">🔍 جانچیں</button><span id="ck_${t.user_id}"></span></div>
        <div class="row"><button onclick="seeSanad('${t.user_id}')">سند دیکھیں</button><button onclick="verT('${t.user_id}',true)">ویریفائی</button><button onclick="verT('${t.user_id}',false)">مسترد</button></div></div>`)+
      sec("شناختی دستاویزات ڈیلیٹ کرنی ہیں (واٹس ایپ سے مٹا کر بٹن دبائیں)",f.data,t=>`<div class="p">${esc(t.p&&t.p.full_name)} <button onclick="admDocs('${t.user_id}')">🗑 دستاویزات ڈیلیٹ ہو گئیں</button></div>`)+
      sec("نئی تصاویر کی منظوری",e.data,t=>`<div class="p">${esc(t.p&&t.p.full_name)}<img id="pp_${t.user_id}" class="ph" alt="" hidden><button onclick="admPhoto('${t.user_id}')">تصویر منظور کریں</button></div>`)+
      sec("ریکویسٹس کی منظوری",b.data,r=>`<div class="p">${esc(r.l&&r.l.full_name)} ← ${esc(r.t&&r.t.full_name)}<div class="tr">${esc(r.message)}</div><div class="row"><button onclick="admReq(${r.id},true)">منظور</button><button onclick="admReq(${r.id},false)">نامنظور</button></div></div>`)+
      sec("رپورٹس",c.data,r=>`<div class="p">${esc(r.r&&r.r.full_name)} نے ${esc(r.x&&r.x.full_name)} کی رپورٹ کی:<div class="tr">${esc(r.reason)}</div><button onclick="repClose(${r.id})">بند کریں</button></div>`)+
      sec("صارفین اور فیس",d.data,u=>`<div class="p">${esc(u.full_name)} <small>${RS[u.role]} · ${esc(u.phone)} · فیس: ${FS[u.fee_status||"unpaid"]}</small><div class="row">${u.fee_status==="paid"?`<button onclick="setFee('${u.id}',false,'${u.role}')">غیر ادا کریں</button>`:`<button onclick="setFee('${u.id}',true,'${u.role}')">ادا شدہ کریں</button>`}</div></div>`)}
};
