/* app-verify.js: استاد کی تصویر، شناختی کارڈ کا نشان، تصدیقی کارڈ اور واٹس ایپ */
const WA_NUM="923196494172",PH={};
async function signedUrl(p){if(!p)return null;const{data}=await SB.storage.from("photos").createSignedUrl(p,3600);return data?data.signedUrl:null}
async function loadPhotos(paths){
  const L=paths.filter(Boolean);if(!L.length)return;
  const{data}=await SB.storage.from("photos").createSignedUrls(L,3600);
  (data||[]).forEach(x=>{if(x.signedUrl)PH[x.path]=x.signedUrl})}
async function upPhoto(inp){
  const f=inp.files[0];if(!f)return;
  if(f.size>2*1024*1024)return say("تصویر 2 MB سے چھوٹی ہونی چاہیے۔");
  const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[f.type];
  if(!ext)return say("صرف JPG، PNG یا WEBP تصویر قبول ہے۔");
  $("pn").textContent="⏳ تصویر اپلوڈ ہو رہی ہے…";
  const path=`${me.id}/${Date.now()}.${ext}`;
  const u=await SB.storage.from("photos").upload(path,f,{contentType:f.type});
  if(u.error){$("pn").textContent="❌ تصویر اپلوڈ نہیں ہوئی";return say("اپلوڈ خرابی: "+u.error.message)}
  const r=await SB.from("teacher_profiles").upsert({user_id:me.id,photo_path:path});
  if(r.error){$("pn").textContent="❌ تصویر محفوظ نہیں ہوئی";return say("خرابی: "+r.error.message)}
  TP.photo_path=path;refreshCk();$("pn").textContent="✅ تصویر اپلوڈ ہو گئی";
  const url=await signedUrl(path);if(url){$("pimg").src=url;$("pimg").hidden=false}
  inp.value=""}
function ckItems(){
  const ed=($("t2")&&$("t2").value.trim())||TP.education;
  return[["تعلیم / ڈگری",!!ed],["سند کی فائل",!!TP.sanad_path],["پروفائل تصویر",!!TP.photo_path],["شناختی کارڈ نمبر",!!TP.cnic_hash],["کھاتے میں فون نمبر",!!(prof&&prof.phone)]]}
function ckHtml(){
  return"<b>ضروری چیزیں</b>"+ckItems().map(([l,ok])=>`<div>${ok?"✅":"⬜"} ${l}</div>`).join("")+(TP.docs_deleted_at?`<div class="tr">🗑 آپ کی بھیجی ہوئی شناختی دستاویزات ڈیلیٹ ہو چکی ہیں (${esc(String(TP.docs_deleted_at).slice(0,10))})</div>`:"")}
function refreshCk(){const e=$("ckl");if(e)e.innerHTML=ckHtml()}
async function ensureCnic(required){
  const d=(($("cn")&&$("cn").value)||"").replace(/\D/g,"");
  if(!d){if(required&&!TP.cnic_hash){say("شناختی کارڈ نمبر لکھیں۔");return false}return true}
  if(d.length!==13){say("شناختی کارڈ نمبر 13 ہندسوں کا ہونا چاہیے۔");return false}
  if(TP._cn===d)return true;
  const{data,error}=await SB.rpc("submit_cnic",{num:d});
  if(error){say("خرابی: "+error.message);return false}
  const M={invalid:"شناختی کارڈ نمبر 13 ہندسوں کا ہونا چاہیے۔",limit:"کوششوں کی حد پوری ہو گئی، ہم سے رابطہ کریں۔",duplicate:"یہ شناختی کارڈ پہلے سے کسی پروفائل میں استعمال ہو چکا ہے۔ ہم سے رابطہ کریں۔",noprofile:"پہلے پروفائل محفوظ کریں۔"};
  if(data==="ok"||data==="checked"){TP.cnic_hash=TP.cnic_hash||"set";TP._cn=d;refreshCk();const e=$("cs");if(e)e.textContent=data==="checked"?"✅ جانچ ہو چکی":"✅ نمبر درج ہے (جانچ باقی)";return true}
  say(M[data]||("خرابی: "+data));return false}
function videoVerify(){
  if(!TP.verify_code)return say("کوڈ نہیں ملا۔ پروفائل محفوظ کر کے صفحہ دوبارہ کھولیں۔");
  const msg=`السلام علیکم! میں "قرآن پاک ڈیجیٹل استاد" پر استاد کی ویریفکیشن کے لیے ویڈیو کال پر اپنی شناخت دکھانا چاہتا/چاہتی ہوں۔ کال کا مناسب وقت بتا دیں۔\nنام: ${prof.full_name}\nای میل: ${me.email}\nکوڈ: ${TP.verify_code}`;
  window.open(`https://wa.me/${WA_NUM}?text=${encodeURIComponent(msg)}`,"_blank")}
async function admDocs(u){const{error}=await SB.from("teacher_profiles").update({docs_deleted_at:new Date().toISOString()}).eq("user_id",u);if(error)say(error.message);Views.admin()}
async function showCard(){
  if(!(await ensureCnic(true)))return;
  const d=($("cn").value||"").replace(/\D/g,"");
  if(d.length!==13)return say("کارڈ بنانے کے لیے اوپر خانے میں اپنا 13 ہندسوں کا شناختی کارڈ نمبر لکھیں۔");
  if(!TP.photo_path)return say("پہلے پروفائل تصویر اپلوڈ کریں۔");
  if(!TP.verify_code)return say("کوڈ نہیں ملا۔ پروفائل محفوظ کر کے صفحہ دوبارہ کھولیں۔");
  const url=await signedUrl(TP.photo_path);
  const cn=d.slice(0,5)+"-"+d.slice(5,12)+"-"+d.slice(12);
  const msg=`السلام علیکم! میں "قرآن پاک ڈیجیٹل استاد" پر استاد کی ویریفکیشن کے لیے اپنا شناختی کارڈ اور سیلفی بھیج رہا/رہی ہوں۔\nنام: ${prof.full_name}\nای میل: ${me.email}\nکوڈ: ${TP.verify_code}`;
  const o=document.createElement("div");o.id="cardov";
  o.innerHTML=`<div class="vcard"><div class="vh">قرآن پاک ڈیجیٹل استاد<br><small>تصدیقی کارڈ</small></div>
    ${url?`<img src="${url}" class="ph2" alt="">`:""}
    <table><tr><td>نام</td><td>${esc(prof.full_name)}</td></tr><tr><td>شناختی کارڈ</td><td dir="ltr">${cn}</td></tr><tr><td>کوڈ</td><td dir="ltr"><b>${esc(TP.verify_code)}</b></td></tr><tr><td>تاریخ</td><td dir="ltr">${new Date().toISOString().slice(0,10)}</td></tr></table>
    <p class="vn">یہ کارڈ اور اپنا اصل شناختی کارڈ ہاتھ میں پکڑ کر سیلفی لیں۔ پھر شناختی کارڈ کی صاف تصویر اور سیلفی واٹس ایپ پر بھیجیں۔</p>
    <div class="noprint row"><button onclick="window.print()">🖨 پرنٹ / PDF</button><a class="wa" href="https://wa.me/${WA_NUM}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">واٹس ایپ پر بھیجیں</a><button onclick="document.getElementById('cardov').remove()">✕ بند کریں</button></div></div>`;
  document.body.appendChild(o)}
async function admCheck(u){
  const{data,error}=await SB.rpc("admin_check_cnic",{t:u,num:$("cn_"+u).value,code:$("cd_"+u).value});
  const el=$("ck_"+u);if(error){el.textContent="خرابی: "+error.message;return}
  el.textContent=(data.cnic_match?"✅ نمبر درست":"❌ نمبر نہیں ملا")+" · "+(data.code_match?"✅ کوڈ درست":"❌ کوڈ غلط")}
async function admPhoto(u){const{error}=await SB.from("teacher_profiles").update({photo_approved:true}).eq("user_id",u);if(error)say(error.message);Views.admin()}
