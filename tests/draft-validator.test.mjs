import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateDraft, defaultDraftConfig } from '../src/draft-validator.mjs';

function tests(cfg) {
  const cmd=(command="start")=>({command,description:"Yordam",text:"Assalomu alaykum!",buttons:[]});
  const image=(i=1,bytes=2097152)=>({id:"image_"+i,type:"image",mime:"image/png",bytes});
  const draft=(commands=[cmd()],media=[])=>({name:"Test bot",commands,media});
  const results=[];
  const test=(name,fn,expected="OK")=>{let actual="OK";try{fn();}catch(e){actual=e.code||"INTERNAL_ERROR";}results.push({name,expected,actual,passed:actual===expected});};
  test("valid_start",()=>validateDraft(draft(),cfg));
  test("three_images",()=>validateDraft(draft([cmd()],[image(1),image(2),image(3)]),cfg));
  test("fourth_image_blocked",()=>validateDraft(draft([cmd()],[image(1),image(2),image(3),image(4)]),cfg),"IMAGE_LIMIT");
  test("oversize_image",()=>validateDraft(draft([cmd()],[image(1,2097153)]),cfg),"IMAGE_SIZE");
  test("video_upgrade",()=>validateDraft(draft([cmd()],[{...image(),type:"video"}]),cfg),"UPGRADE_REQUIRED");
  test("audio_upgrade",()=>validateDraft(draft([cmd()],[{...image(),type:"audio"}]),cfg),"UPGRADE_REQUIRED");
  test("document_upgrade",()=>validateDraft(draft([cmd()],[{...image(),type:"document"}]),cfg),"UPGRADE_REQUIRED");
  test("gif_blocked",()=>validateDraft(draft([cmd()],[{...image(),mime:"image/gif"}]),cfg),"INVALID_MIME");
  test("external_media_field_blocked",()=>validateDraft(draft([cmd()],[{...image(),url:"https://example.com/a.mp4"}]),cfg),"INVALID_FIELDS");
  test("duplicate_asset",()=>validateDraft(draft([cmd()],[image(),image()]),cfg),"INVALID_ASSET_ID");
  test("20_commands",()=>validateDraft(draft([cmd(),...Array.from({length:19},(_,i)=>cmd("c"+i))]),cfg));
  test("21st_command_blocked",()=>validateDraft(draft([cmd(),...Array.from({length:20},(_,i)=>cmd("c"+i))]),cfg),"COMMAND_LIMIT");
  test("duplicate_command",()=>validateDraft(draft([cmd(),cmd()]),cfg),"DUPLICATE_COMMAND");
  test("invalid_command",()=>validateDraft(draft([cmd(),cmd("BUY!")]),cfg),"INVALID_COMMAND");
  test("missing_start",()=>validateDraft(draft([cmd("menu")]),cfg),"START_REQUIRED");
  test("missing_button_target",()=>validateDraft(draft([{...cmd(),buttons:[{label:"Menu",command:"menu"}]}]),cfg),"UNKNOWN_COMMAND");
  test("valid_button_target",()=>validateDraft(draft([{...cmd(),buttons:[{label:"Menu",command:"menu"}]},cmd("menu")]),cfg));
  test("unsafe_button_url",()=>validateDraft(draft([{...cmd(),buttons:[{label:"Open",url:"javascript:alert(1)"}]}]),cfg),"INVALID_URL");
  test("message_too_long",()=>validateDraft(draft([{...cmd(),text:"a".repeat(4097)}]),cfg),"INVALID_TEXT");
  test("unknown_image",()=>validateDraft(draft([{...cmd(),image_id:"not_found"}]),cfg),"UNKNOWN_IMAGE");
  return {passed:results.filter(r=>r.passed).length,total:results.length,results};
}

for (const result of tests(defaultDraftConfig).results) {
  test(result.name, () => assert.equal(result.actual, result.expected));
}
