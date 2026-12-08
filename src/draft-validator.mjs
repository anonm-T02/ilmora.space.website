// Extracted from ILMORA staging Worker; standalone metadata validator.
const isObj = x => x !== null && typeof x === "object" && !Array.isArray(x);
const own = (x,k) => Object.prototype.hasOwnProperty.call(x,k);
class Fault extends Error {
  constructor(status, code, message, field) { super(message); Object.assign(this,{status,code,field}); }
}
const bad = (code,message,field) => { throw new Fault(422,code,message,field); };
const upgrade = field => { throw new Fault(403,"UPGRADE_REQUIRED","Bu funksiya Standard tarifida mavjud bo‘ladi. Hozircha Coming soon.",field); };
function fields(obj,allowed,field) {
  if (!isObj(obj) || Object.keys(obj).some(k=>!allowed.includes(k))) bad("INVALID_FIELDS","Noto‘g‘ri yoki qo‘llab-quvvatlanmagan maydon.",field);
}
function str(s,min,max,field) {
  if (typeof s!=="string" || s.trim().length<min || s.length>max || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(s)) bad("INVALID_TEXT","Matn uzunligi yoki formati noto‘g‘ri.",field);
  return s;
}
function commandName(c,field) {
  if(typeof c!=="string" || !/^[a-z0-9_]{1,32}$/.test(c)) bad("INVALID_COMMAND","Komanda 1–32 ta kichik lotin harfi, raqam yoki pastki chiziqdan iborat bo‘lishi kerak (slashsiz).",field);
}
function httpsUrl(value,field) {
  str(value,1,2048,field);
  let u; try {u=new URL(value);}catch{bad("INVALID_URL","Havola noto‘g‘ri.",field);}
  if(u.protocol!=="https:" || u.username || u.password || !u.hostname || /\s/u.test(value)) bad("INVALID_URL","Faqat xavfsiz HTTPS havola ishlatiladi.",field);
}
function validateDraft(body,cfg) {
  fields(body,["name","commands","media"],"draft");
  str(body.name,1,64,"name");
  if(!Array.isArray(body.commands)||body.commands.length<1)bad("COMMAND_REQUIRED","Kamida bitta komanda kerak.","commands");
  if(body.commands.length>cfg.free.command_limit)bad("COMMAND_LIMIT","Tarif bo‘yicha komanda limiti tugadi.","commands");
  if(!Array.isArray(body.media))bad("INVALID_MEDIA","Media ro‘yxati kerak.","media");
  if(body.media.length>3)bad("IMAGE_LIMIT","FREE tarifida maksimal 3 ta rasm.","media");
  const ids=new Set(); let total=0;
  for(const [i,m] of body.media.entries()){
    const f="media."+i;
    fields(m,["id","type","mime","bytes"],f);
    if(m.type!=="image")upgrade(f+".type");
    if(!cfg.media.image.allowed_mime_types.includes(m.mime))bad("INVALID_MIME","Faqat JPG, PNG va WEBP.",f+".mime");
    if(!Number.isSafeInteger(m.bytes)||m.bytes<1||m.bytes>cfg.media.image.max_bytes_per_asset)bad("IMAGE_SIZE","Rasm hajmi 2 MiB dan oshmasligi kerak.",f+".bytes");
    if(typeof m.id!=="string"||!/^[A-Za-z0-9_-]{1,64}$/.test(m.id)||ids.has(m.id))bad("INVALID_ASSET_ID","Media identifikatori noto‘g‘ri yoki takrorlangan.",f+".id");
    ids.add(m.id);total+=m.bytes;
  }
  if(total>cfg.media.max_total_media_bytes_per_bot)bad("MEDIA_TOTAL_LIMIT","Jami rasm hajmi 6 MiB dan oshmasligi kerak.","media");
  const names=new Set();
  for(const [i,c] of body.commands.entries()){
    const f="commands."+i;
    fields(c,["command","description","text","buttons","image_id","caption"],f);
    commandName(c.command,f+".command");
    if(names.has(c.command))bad("DUPLICATE_COMMAND","Komanda takrorlangan.",f+".command");
    names.add(c.command);
    str(c.description,1,256,f+".description");
    str(c.text,1,4096,f+".text");
    if(own(c,"image_id") && !ids.has(c.image_id))bad("UNKNOWN_IMAGE","Rasm shu bot ro‘yxatida bo‘lishi kerak.",f+".image_id");
    if(own(c,"caption")){if(!own(c,"image_id"))bad("CAPTION_WITHOUT_IMAGE","Izoh uchun rasm kerak.",f+".caption");str(c.caption,1,1024,f+".caption");}
    if(!Array.isArray(c.buttons)||c.buttons.length>8)bad("BUTTON_LIMIT","Komandada maksimal 8 ta tugma.",f+".buttons");
    for(const [j,b] of c.buttons.entries()){
      const bf=f+".buttons."+j;
      fields(b,["label","command","url"],bf);str(b.label,1,64,bf+".label");
      if(own(b,"command")===own(b,"url"))bad("INVALID_BUTTON","Tugma bitta komanda yoki HTTPS havolaga ega bo‘lishi kerak.",bf);
      if(own(b,"command"))commandName(b.command,bf+".command");else httpsUrl(b.url,bf+".url");
    }
  }
  if(!names.has("start"))bad("START_REQUIRED","/start komandasi kerak.","commands");
  for(const [i,c] of body.commands.entries())for(const [j,b] of c.buttons.entries())if(own(b,"command")&&!names.has(b.command))bad("UNKNOWN_COMMAND","Tugma mavjud bo‘lmagan komandaga ulangan.","commands."+i+".buttons."+j);
  return {valid:true,commands:names.size,images:ids.size,declared_media_bytes:total,mode:"metadata_preview_only"};
}

export { validateDraft, Fault };
export const defaultDraftConfig = Object.freeze({free:Object.freeze({command_limit:20}),media:Object.freeze({image:Object.freeze({allowed_mime_types:Object.freeze(["image/jpeg","image/png","image/webp"]),max_bytes_per_asset:2097152}),max_total_media_bytes_per_bot:6291456})});
