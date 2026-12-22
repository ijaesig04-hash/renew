import fs from 'node:fs';
async function runAudit(html){
 const passed=[],failed=[];const check=(n,v)=>(v?passed:failed).push(n);
 const line=n=>{const x=html.split('\n').find(x=>x.startsWith('function '+n+'(')||x.startsWith('async function '+n+'('));if(!x)throw Error('Missing '+n);return x};
 const section=(a,b)=>{let i=html.indexOf(a),j=html.indexOf(b,i+a.length);if(i<0||j<0)throw Error('Missing section '+a);return html.slice(i,j)};
 let scripts=0;for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){if(/\bsrc\s*=|type=["'](?:application\/json|module)/i.test(m[1]))continue;try{new Function(m[2]);scripts++}catch(e){failed.push(String(e))}}check('All inline scripts compile',scripts===5);
 const ids=[...new Set([...html.matchAll(/<button\b[^>]*\bid="(b-[\w-]+)"/g)].map(x=>x[1]))];
 check('Fixed button references '+ids.length,ids.every(id=>html.includes("case '"+id+"'")||html.includes("==='"+id+"'")||html.includes("#"+id)||html.includes("getElementById('"+id+"')")));
 check('Add item action',html.includes("case 'b-lnadd':$('#lines').insertAdjacentHTML"));check('Both category orders',html.includes("['전체'].concat(CT.ks)")&&html.includes("['전체'].concat(ks)"));check('Single staff datalist',(html.match(/id="plist"/g)||[]).length===1);check('Category scroll retained',html.includes('cats.scrollLeft=oldX')&&html.includes('lc.scrollLeft=lx'));check('All filters cleared',html.includes("fCat='전체';fEm='all';fMob='all';fType='all'"));
 const fold=section('var pvFoldState=','document.addEventListener(\'click\',function(e){var b=e.target.closest&&e.target.closest(\'#ov-prev [data-pvfold]\')');
 const ui=new Function(fold+`var mobile=true,PVGO={},els={};function mk(){return {hidden:false,attrs:{},setAttribute(k,v){this.attrs[k]=v},getBoundingClientRect(){return {top:100,height:100}},isConnected:true,clientHeight:100,scrollTop:0}};['#pv-fold-cover','#pv-fold-recipient','#pv-panel-cover','#pv-panel-recipient','#ov-prev .pvset'].forEach(k=>els[k]=mk());function $(k){return els[k]}var window={matchMedia(){return {matches:mobile}}};function requestAnimationFrame(f){f()}pvFoldSync();var initial=els['#pv-panel-cover'].hidden&&els['#pv-panel-recipient'].hidden;pvFoldToggle('cover');var cover=!els['#pv-panel-cover'].hidden;pvFoldToggle('recipient');var recipient=!els['#pv-panel-recipient'].hidden&&els['#pv-panel-cover'].hidden&&els['#pv-fold-recipient'].attrs['aria-expanded']==='true';pvFoldToggle('recipient');var close=els['#pv-panel-recipient'].hidden;mobile=false;pvFoldSync();return {initial,cover,recipient,close,desktop:!els['#pv-panel-cover'].hidden&&!els['#pv-panel-recipient'].hidden};`)();
 Object.entries(ui).forEach(([k,v])=>check('Preview accordion '+k,v));
 const owner=new Function('me','salesOwner',line('salesAllowed')+';return salesAllowed()');check('Owner gate',owner({user_id:'owner'},'owner')&&!owner({user_id:'staff'},'owner')&&!owner(null,'owner'));
 const branch=new Function('curBr','branchDocs','company','brSet',`var DEF={docs:[],bizNo:''},COMPANY_KEYS=['docs','bizNo'],settings;function myMgr(){}function meDefault(){}function pList(){}${line('applySettings')};applySettings();return settings;`);
 check('North docs retained',branch('bukseoul',null,{docs:[{n:'old'}]},{}).docs.length===1);check('Other branch starts empty',branch('other',null,{docs:[{n:'old'}]},{}).docs.length===0);check('Branch own docs only',branch('other',[{n:'new'}],{docs:[{n:'old'}]},{}).docs[0].n==='new');
 const ag=new Function(section('function openAgr(ids,g){','function renderAgr(){')+`var contracts=[{id:'c',svc:465000,base:{svc:435000}}],AGB={};function rnYear(){return 2027}function agNext(){return '2027-03-01'}function agOf(){return null}function quoteBase(){return 435000}function baseOf(c){return c.base}function renderAgr(){}function open(){}openAgr(['c'],true);return AGB.rows.c;`)();check('Confirmed 435000 vs draft 465000',ag.s0===435000&&ag.s1===465000);
 const cons=new Function([line('consentSame'),line('consentLatest'),line('consentMaps'),line('replyState')].join('\n')+`var i={s0:435000,s1:455000,eff:'2027-03-01'},m={token:'m',contract_id:'c',yr:2027,created_at:'2026-12-20T00:00:00Z',info:{...i,manual_reply:'sent',manual:1}},a={token:'a',contract_id:'c',yr:2027,created_at:'2026-12-19T00:00:00Z',ans:'agree',ans_at:'2026-12-21T00:00:00Z',info:i},other={...a,info:{...i,s1:500000}},consult={...m,info:{...m.info,manual_reply:'consult'}};return {late:consentMaps([m,a]).l.c.token==='a',different:consentMaps([m,other]).l.c.token==='m',consult:replyState(consult)==='consult',wait:replyState(m)==='wait',agree:replyState(a)==='agree'};`)();Object.entries(cons).forEach(([k,v])=>check('Consent '+k,v));
 const paging=new Function('sb',line('readConsentPages')+';return readConsentPages("b",true)');const rows=Array.from({length:2501},(_,i)=>({token:String(i)}));let pages=0;const paged=await paging({from(){return {select(){return this},eq(){return this},order(){return this},range(a,b){pages++;return Promise.resolve({data:rows.slice(a,b+1)})}}}});check('2501 consent records / 3 requests',paged.length===2501&&pages===3&&paged.every(x=>x.view_tracking));
 const sms=new Function(line('replyText')+`var curBr='b';function brName(){return 'branch'}function recipientName(x){return x}function won(x){return Number(x).toLocaleString('en-US')}function agVx(i,c,n){return n}function agVl(){return 'VAT'}function sgn(n){return '+'+won(n)}return replyText({name:'test'},'ag',{s0:435000,s1:455000,eff:'2027-03-01',br:'branch',mgr:'staff'});`)();check('SMS no URL and correct amounts',!(/https?:\/\//.test(sms))&&sms.includes('435,000')&&sms.includes('455,000')&&sms.includes('20,000')&&sms.includes('상담 요청'));
 const notify=new Function('me','x',line('alMine')+';return alMine(x)');check('Alert only for sender',notify({user_id:'a',name:'staff'},{created_by:'a'})&&!notify({user_id:'b',name:'staff'},{created_by:'a'}));
 const testSettings=new Function('sb',section('async function putSettings(s){','async function logEv(')+`var curBr='b',branchLoadSeq=1,me={role:'admin'},brSet={},company={},COMPANY_KEYS=['awards'];function clean(x){return x}function applySettings(){}function render(){}return putSettings({people:[],awards:[]});`);function db(fail){return {from(name){return {upsert(){return this},select(){return Promise.resolve(name==='app_settings'&&fail?{error:new Error('blocked')}:{data:[{key:'ok'}]})}}}}}let rejected=false;try{await testSettings(db(true))}catch(e){rejected=true}check('Settings failed write rejected',rejected);await testSettings(db(false));check('Settings verified write succeeds',true);
 const finish=section('async function rnFinSave(){','document.addEventListener(\'click\',function(e){var t=e.target.closest&&e.target.closest(\'[data-rnf]');
 const sim=new Function('answers','calls',finish+`var contracts=[{id:'c',name:'test',svc:435000}],rnFin='c',els={'#f-rns0':{value:'435000'},'#f-rns1':{value:'455000'},'#f-rnfs':{value:'2027-03-01'},'#f-rnfe':{value:'2028-02-29'},'#f-rnap':{checked:true},'#b-rnfin':{disabled:false}};function $(k){return els[k]}function rnYear(){return 2027}function num(v){return +v}function won(v){return String(v)}function confirm(){calls.confirm++;return answers.shift()}function toast(){}function rnPct(a,b){return (b-a)/a*100}function isoD(){return '2026-12-20'}function rnPut(c,y,p,e){calls.saved++;calls.base=e.quoteBase;return Promise.resolve()}function addChange(){calls.history++;return Promise.resolve(true)}var RNR={up:['up']};function close(){}function render(){}return rnFinSave();`);
 const a={confirm:0,saved:0,history:0};await sim([true,false],a);check('Renewal cancel second confirmation no save',a.confirm===2&&a.saved===0);const b={confirm:0,saved:0,history:0};await sim([true,true],b);check('Renewal confirmed update once',b.confirm===2&&b.saved===1&&b.history===1&&b.base===455000);
 check('List completion routes to edit confirmation',html.includes("openEdit(qc.id);$('#f-status').value='done'"));check('Document download preserves form',html.includes('docBlob=r.data;renderDoc(true)')&&html.includes("if(fileOnly){var fb=$('#doc-file')"));check('Preview restoration scoped',html.includes('v.uid!==me.user_id||v.branch!==curBr'));check('Branch cache reset',html.includes("MTI=null;MTIk='';MOBk=-1"));check('History edit navigation guarded',html.includes("if(qEdit&&!confirm('수정 중인 견적 이력을 저장하지 않고 이동할까요?'))"));
 const importCore=new Function(section('var SI_FIELDS=','var IMP={k:')+";function jkind(){return '기관·기타'};return {parse:siParseText,infer:siInfer,build:siBuild,contract:siContract,match:siMatch,index:siIndex};")();
 function imported(txt,kind='cust',existing=[],people=[]){return importCore.build(importCore.infer(importCore.parse(txt),kind,'auto'),kind,existing,people)}
 const i1=imported('이메일\t월 서비스료\t계약번호\t고객명\t고객코드\t전화번호\nschool@test.kr\t435,000\tN12345678\t가나초등학교\t00123\t010-1234-5678');check('Import reordered columns and leading zeros',i1.issues.length===0&&i1.rows[0].fee===435000&&i1.rows[0].code==='00123'&&i1.rows[0].tel==='01012345678');
 const i2=imported('school@test.kr\t435,000원\tN12345678\t가나초등학교\t010-1234-5678');check('Import no header',i2.issues.length===0&&i2.rows[0].name==='가나초등학교'&&i2.rows[0].fee===435000);
 const i3=imported('고객명,월 서비스료,이메일\n"가나, 주식회사","435,000",a@b.kr');check('Import quoted CSV commas',i3.rows[0].name==='가나, 주식회사'&&i3.rows[0].fee===435000);
 const i4=imported('월 서비스료(VAT 별도)\t상호\n400000\t가나상사');check('Import explicit VAT excluded',i4.rows[0].fee===440000);
 const i5=imported('2027년도 고객 자료\n고객명\t고객코드\t월서비스료\n가나상사\t0001\t435000');check('Import detects header below title',i5.rows[0].code==='0001');
 const i6=imported('고객명\t고객코드\t계약번호\t월서비스료\n가나상사\t001\tN123456\t100000\n가나상사\t001\tN123457\t200000\n가나상사\t001\tN123457\t200000');check('Import duplicate contract not counted twice',i6.rows.length===1&&i6.rows[0].lines.length===2&&i6.rows[0].fee===300000);
 const i7=imported('홍길동\t가나다\t435000\n김철수\t라마바\t455000');check('Ambiguous headerless names blocked',i7.issues.length>0&&i7.rows.length===0);
 const old={id:'old',name:'가나초등학교',custCode:'00123',svc:410000,quoteBase:410000,base:{svc:410000},status:'done',email:''};const i8=imported('고객명\t고객코드\t월서비스료\t메일\n가나초등학교\t00123\t500000\ta@b.kr','cust',[old]);const patched=importCore.contract(i8.rows[0],old,old.id);check('Existing contract price and status protected',patched.svc===410000&&patched.quoteBase===410000&&patched.status==='done'&&patched.email==='a@b.kr');
 const created=importCore.contract(i1.rows[0],null,'new');check('New record enters actual contracts as draft',created.id==='new'&&created.status==='plan'&&created.svc===435000&&created.quoteBase===435000);
 const i9=imported('고객명\t고객코드\t월서비스료\n다른상사\t00123\t500000','cust',[old]);check('Conflicting customer ID blocked',i9.rows.length===0&&i9.issues.length>0);
 const i10=imported('고객명\t계약번호\t월서비스료\n가나상사\tN123456\t100000\n다른상사\tN123456\t200000');check('Same contract ID across different customers blocked',i10.rows.length===0&&i10.issues.length>0);
 const i11=imported('이메일\t직급\t성명\t휴대폰\nstaff@test.kr\t프로\t홍길동\t010-1111-2222','staff');check('Staff reordered columns',i11.rows.length===1&&i11.rows[0].n==='홍길동'&&i11.rows[0].em==='staff@test.kr');
 const i12=imported('고객명\t계약 시작일\n가나상사\t2027-02-30');check('Invalid calendar date blocked',i12.rows.length===0&&i12.issues.length>0);
 const i13=imported('고객명\t기타 비고\n가나상사\t현장 안내');check('Unmapped data retained',Object.values(i13.rows[0].x).includes('현장 안내'));
 const mail=new Function(section('var SI_FIELDS=','var IMP={k:')+'\n'+line('siMailMatch')+';return siMailMatch;')();const m1=mail([['mail@a.kr','00123']],[old]);check('Bulk mail exact customer code',m1.out.length===1&&m1.out[0].c.id==='old');const m2=mail([['mail@a.kr','가나초등']],[old]);check('Bulk mail unsafe partial match blocked',m2.out.length===0&&m2.miss.length===1);const m3=mail([['a@b.kr','00123'],['c@d.kr','00123']],[old]);check('Bulk mail conflicting emails blocked',m3.out.length===0&&m3.miss.length>0);
 check('Import writes actual contracts table',html.includes("sb.from('contracts').upsert(payload).select('id')"));
 const sharedLead=new Function('me','salesOwner','k',line('salesAllowed')+'\n'+line('salesTabAllowed')+';return salesTabAllowed(k)');check('Authenticated staff see leads but not owner AI',sharedLead({user_id:'staff'},null,'lead')&&!sharedLead({user_id:'staff'},null,'ai'));check('Owner sees both; logged-out sees neither',sharedLead({user_id:'owner'},'owner','lead')&&sharedLead({user_id:'owner'},'owner','ai')&&!sharedLead(null,null,'lead')&&!sharedLead(null,null,'ai'));
 const winCore=new Function(section('function winStamp(c,old,actor,branch,now,mode){','function winStop(){')+';return {stamp:winStamp,pending:winPending};')();
 const actor={name:'담당 직원'},branchId='b',now=Date.now(),oldWin={id:'w',name:'테스트 학교',status:'quote',svc:455000,base:{svc:435000},quoteBase:435000,contractNo:'A123',qtype:'인상'};
 const newWin=winCore.stamp({...oldWin,status:'done'},oldWin,actor,branchId,now,{contract:true});
 check('Confirmed contract creates one durable celebration',newWin.winEvents.length===1&&newWin.winEvents[0].fee===455000&&newWin.winEvents[0].before===435000);
 check('Draft or edit of completed contract no new celebration',!winCore.stamp(oldWin,oldWin,actor,branchId,now,{contract:true}).winEvents&&winCore.stamp({...newWin,memo:'수정'},newWin,actor,branchId,now+1,{contract:true}).winEvents.length===1);
 check('Identical completed terms not duplicated after status changes',winCore.stamp(newWin,{...newWin,status:'quote'},actor,branchId,now+2,{contract:true}).winEvents.length===1);
 const oldRenew={...newWin,rn:{2027:{st:'wait'}}},renewWin=winCore.stamp({...oldRenew,rn:{2027:{st:'done',s0:455000,s1:475000}}},oldRenew,actor,branchId,now+3,{year:2027});
 check('Renewal completion creates separate celebration with actual renewal amount',renewWin.winEvents.length===2&&renewWin.winEvents[1].fee===475000&&renewWin.winEvents[1].year===2027);
 check('Renewal repeated save creates no duplicate',winCore.stamp(renewWin,renewWin,actor,branchId,now+4,{year:2027}).winEvents.length===2);
 const pending=winCore.pending([renewWin],branchId,{});
 check('Celebration isolated to branch',pending.length===2&&winCore.pending([renewWin],'other',{}).length===0);
 check('Dismissal per viewer, individual and all',winCore.pending([renewWin],branchId,{[pending[0].key]:1}).length===1&&winCore.pending([renewWin],branchId,Object.fromEntries(pending.map(x=>[x.key,1]))).length===0&&winCore.pending([renewWin],branchId,{}).length===2);
 check('Customer response wording updated',html.includes('고객 응답 '+ "'+L.length")&&!html.includes('고객 답 알림'));
 check('Confetti never blocks input and respects reduced motion',html.includes('pointer-events:none;overflow:hidden;z-index:9999')&&html.includes('prefers-reduced-motion: reduce')&&html.includes('winTimer=setTimeout(winStop,4500)'));
 
 const trail=new Function(line('simpleTrail')+';return simpleTrail;')();check('Four-step progress labels and active stage',trail(2).includes('<b>2 상품·금액</b>')&&trail(2).includes('1 고객·업무 ✓')&&trail(2).includes('4 보내기'));
 const validate=new Function('v','qType','calls',line('contractNoRequired')+'\n'+line('simpleValidate')+';function qVal(){return v}function toast(x){calls.push(x)}function simpleEditApply(){}function $(){return {focus(){}}}return simpleValidate(2)');
 const base={name:'학교',no:'N123',svc:455000,inst:0,equip:0,b:{svc:435000},start:'2027-03-01',end:'2028-02-29'};
 check('Guided validation rejects wrong increase/decrease and empty proposal',validate(base,'인상',[])&&!validate({...base,svc:420000},'인상',[])&&!validate(base,'인하',[])&&!validate({...base,svc:0},'재계약',[]));
 check('Guided validation allows one-time equipment proposal',validate({...base,svc:0,equip:100000},'신규 계약',[]));
 check('Guided editor preserves underlying inputs in both modes',html.includes("e.dataset.simpleHide='1'")&&html.includes("delete e.dataset.simpleHide")&&html.includes("simpleEditApply(true,simpleStep,k==='full')"));
 check('Quote type statistics collapsed by default',html.includes('<details class="card fold" data-sec="kt"><summary>'));
 check('Preview selection retained on single-document send',html.includes('quickSend(prevIds.slice(),true)')&&html.includes("if(!keepPreview){pvZ=pvDefaultZoom(pvDesktop());tpl='auto'"));
 check('Guided draft uses confirmed price and no premature submission prompt',html.includes("newQ();NQS=0;var base=quoteBase(id)")&&html.includes("setAmt('b-svc',base);setAmt('svc',base)"));
 check('Simple preview toggles original document settings',html.includes('data-simplecheck="cv-on"')&&html.includes('data-simplecheck="cv-intro"')&&html.includes("real.dispatchEvent(new Event('change',{bubbles:true}))"));
 check('Guided mode reuses original editor save and authenticated entry',html.includes("saveEdit(k==='preview'?'doc':undefined)")&&html.includes("function simplePick(){if(!loaded||!me)"));
 check('Unified workspace always opens detailed staged editor',html.includes("simpleEditApply(true,1,true)")&&html.includes("simpleEditApply(true,2,true)"));
check('Expert detail sections available on appropriate stage',html.includes("editAdvanced&&(e.matches('details')?simpleStep===2:simpleStep===1)")&&html.includes("ov.classList.toggle('expert-edit',simpleEditOn&&editAdvanced)"));
check('Expert retains deletion action',html.includes('data-simplego="delete"')&&html.includes("if(k==='delete'&&editAdvanced)"));
check('Both modes show preview step navigation',line('simplePreviewApply').includes('pv.hidden=false;set.hidden=!simplePVOpen'));
check('Guide length outside settings',html.indexOf('id="pv-levelbar"')<html.indexOf('<div class="pvset"><div class="pbar pvr" id="pbar">')&&(html.match(/id="lvseg"/g)||[]).length===1);
check('Guide selection scrolls to guide',html.includes("t.closest('#pbar,#pv-levelbar')?'pd'")&&html.includes('data-lv="1"')&&html.includes('data-lv="2"'));
const coverFlow=new Function('style','on','level','original',section('function docsHtml(ids){','function pvSave(){')+"var tpl='auto',contracts=[{id:'test',pcat:'school'}],cov={style:style,on:on,intro:false};function pickTpl(){return 'pcat'}function docBell(){return '<section>PRODUCT</section><section>BODY</section>'}function docCover(){return '<section>BASIC</section>'}function pvMark(h,k){return h}function docErp(){return ''}function covLv(){return level}function pcatOf(c){return c.pcat}function ogsOf(){return original}return docsHtml(['test']);");
check('Default first cover used for product proposal',coverFlow('basic',true,0,false)==='<section>BASIC</section><section>BODY</section>');
check('Optional product-specific cover retained',coverFlow('product',true,0,false)==='<section>PRODUCT</section><section>BODY</section>');
check('Original guide retains all original pages',coverFlow('basic',true,2,true)==='<section>BASIC</section><section>PRODUCT</section><section>BODY</section>');
check('Unchecked cover does not add standard cover',coverFlow('basic',false,0,false)==='<section>BODY</section>');
 const legacy=new Function('me','value',line('salesLayoutOn')+';function lsGet(k,d){return value===undefined?d:value}return salesLayoutOn()');check('New workspace always active for authenticated users, including old preference',legacy({user_id:'x'},undefined)&&legacy({user_id:'x'},false)&&!legacy(null,true));
const use=new Function('fee','force','base','allow',line('salesUseAmount')+';var qEdit="",editSaving=false,qSaving=false,qType="재계약",writes={};function salesConfirmedBase(){return base}function salesPrepareDraft(){return allow}function setAmt(k,v){writes[k]=v}function qSetType(k){qType=k}function chgCheck(){}function qRender(){}return {ok:salesUseAmount(fee,force),writes:writes,type:qType}');const u=use(455000,true,435000,true),v=use(465000,true,435000,true);check('Quick raise is noncumulative and preserves confirmed base',u.ok&&u.writes['b-svc']===435000&&u.writes.svc===455000&&v.writes['b-svc']===435000&&v.writes.svc===465000&&u.type==='인상');check('Quick raise requires base and cancelled draft never changes inputs',!use(455000,true,null,true).ok&&Object.keys(use(455000,true,435000,false).writes).length===0);
check('Unified workspace keeps existing staged editor and save',html.includes("simpleEditApply(true,1,true)")&&html.includes("saveEdit(k==='preview'?'doc':undefined)"));
check('Product shortcut retains selected product and restores hidden items',html.includes("b.getAttribute('aria-pressed')!=='true'")&&html.includes("delete b.dataset.salesHidden"));
check('Previous quote amounts require confirmation and actual submission remains separate',line('salesRestoreLast').includes('confirm(')&&!line('salesRestoreLast').includes('put(')&&html.includes("simplePick(true)"));

 const rf=new Function(line('rnFilterMatch')+';return rnFilterMatch')();
 const states=['wait','req','quote','docs','done','lost'];
 check('Renewal all targets include all six stages',states.every(x=>rf(x,'all')));
 check('Renewal submitted detail includes quote, documents and completed',states.filter(x=>rf(x,'submitted')).join(',')==='quote,docs,done');
 check('Renewal documents detail includes documents and completed',states.filter(x=>rf(x,'documents')).join(',')==='docs,done');
 check('Renewal completed detail exact match',states.filter(x=>rf(x,'done')).join(',')==='done');
 check('Renewal remaining detail excludes completed and lost',states.filter(x=>rf(x,'remaining')).join(',')==='wait,req,quote,docs');
 check('Renewal stage chips retain exact match',states.filter(x=>rf(x,'quote')).join(',')==='quote'&&states.filter(x=>rf(x,'docs')).join(',')==='docs');
 check('Renewal card and list use same filter predicate',html.includes("rnSummaryCount(T,y,'submitted')")&&html.includes("rnSummaryCount(T,y,'documents')")&&html.includes("rnSummaryCount(T,y,'remaining')")&&html.includes('rnFilterMatch(rnSt(c,y),k)')&&html.includes('rnFilterMatch(rnSt(c,y),rnF)')&&!html.includes('class="chips agch"'));
 check('Renewal summary click clears incompatible filters and moves to details',html.includes("rnQ='';rnAg='all';rnSel.clear();render();requestAnimationFrame")&&html.includes("id=\"rn-detail-list\"")&&html.includes("data-rnsummary=\"1\""));
 check('No global mode switch or saved mode override',!html.includes('id="modebar"')&&!html.includes('data-workmode')&&!html.includes('cr_workmode_')&&!html.includes('workModeFor('));

 
 check('Contact filters are two compact rows without duplicated total',html.includes("ch('lem',[['y','있음',y],['n','없음',bE.length-y],['f','↑ 우선','']],fEm)")&&html.includes("ch('lmb',[['y','있음',mb],['n','없음',bM.length-mb],['f','↑ 우선','']],fMob)"));
 check('Compact contact filters retain toggle-off and priority sorting',html.includes("fMob=fMob===t.dataset.lmb&&t.dataset.lmb!=='all'?'all':t.dataset.lmb")&&html.includes("fEm=fEm===t.dataset.lem&&t.dataset.lem!=='all'?'all':t.dataset.lem")&&html.includes("다시 누르면 해제"));
 check('Mobile contact filter labels stay inline',html.includes(".lemr{grid-template-columns:46px minmax(0,1fr) minmax(0,1fr) 54px}")&&html.includes('.lem .lml{grid-column:auto'));

 
 const header=section('<div class="top">','<div id="storeNote"');
 const menu=section('<div class="ov" id="ov-more">','<div class="ov" id="ov-mail">');
 check('Compact header has single menu button only',header.includes('id="b-more"')&&!['brSel','b-reload','b-pw','b-install'].some(id=>header.includes('id="'+id+'"')));
 check('All header utilities moved to existing menu', ['brSel','b-reload','b-pw','b-install','who'].every(id=>menu.includes('id="'+id+'"')&&(html.match(new RegExp('id="'+id+'"','g'))||[]).length===1));
 check('Branch menu visibility preserves admin permissions',html.includes("mb.hidden=me.role!=='admin'")&&html.includes("if(me.role==='admin'){s.hidden=false"));
 check('Account and installation actions close parent menu',html.includes("case 'b-pw':close('ov-more');open('ov-pw')")&&html.includes("case 'b-install':close('ov-more');if(window.installDashboard)"));
 check('Reload and branch handlers retained',html.includes('onclick="hardReload()"')&&html.includes("if(t.id==='brSel'&&t.value!==curBr)")&&html.includes('loadBranch(t.value)'));

 
 check('Removed daily task widgets and related report section',!html.includes('id="todo"')&&!html.includes('todoSets(')&&!html.includes('openTodo(')&&!html.includes('다음 할 일')&&!html.includes("['todo','오늘 할 일']"));
 check('Removed multiple quote scenario editor and shortcuts',!html.includes('복수 견적')&&!html.includes('sales-compare')&&!html.includes('data-sales-use')&&html.includes("sec(4,'견적 금액','증감 자동 계산')"));
 check('Actual quote entry and save retained',html.includes("sec(4,'견적 금액','증감 자동 계산')")&&html.includes("cmpRow('svc','월 서비스료','매월')")&&html.includes("cmpRow('inst','설치비','1회')")&&html.includes("cmpRow('equip','기기비 (매각)','1회')")&&html.includes("saveEdit(k==='preview'?'doc':undefined)"));
 check('Quick raise and previous quote tools retain original confirmed base',line('salesQuickUpdate').includes('salesConfirmedBase()')&&html.includes("setAmt('b-svc',base);setAmt('svc',fee)")&&html.includes('지난 견적 금액 불러오기'));

 
 check('Expert sales strategy duplicate panel fully removed',!html.includes('id="sales-expert"')&&!html.includes('salesHomeRender(')&&!html.includes('영업 전략 및 실적 관리'));
 check('Expert original result metrics remain visible',!html.includes('.sales-enhanced:not(.work-simple):not(.dedit) #v-c [data-sec=res] .qrbox{display:none')&&html.includes('data-sec="res"'));
 check('Quote and previous quote entry remain accessible in shared menu',menu.includes('data-simplego="quote"')&&menu.includes('data-sales-action="history"')&&html.includes("if(k==='quote'){close('ov-more');simplePick();return}")&&html.includes("if(k==='history'){close('ov-more');simplePick(true);return}"));
 check('Existing reports, bulk actions and staff permissions remain',menu.includes('id="b-rep"')&&menu.includes('id="b-bulk"')&&html.includes("sec.hidden=!isMgr()")&&html.includes('data-tab="lead"'));

 
 check('Expert home metrics and detailed statistics no longer hidden by mode',!html.includes('work-simple')&&html.includes('data-sec="res"')&&html.includes('id="staffsec"')&&html.includes('data-sec="kt"'));
 check('Retain local display toggle without changing workspace or inputs',html.includes("editAdvanced?'필수 항목만 보기':'세부 항목 보기'")&&html.includes("simpleEditApply(true,simpleStep,k==='full')")&&html.includes("e.dataset.simpleHide='1'"));
 check('Quick amount adjustment available for all quotes and prior quote only when exists',html.includes("$('#sales-quick').hidden=false")&&html.includes("$('#sales-last').hidden=!hasLast")&&html.includes('data-amt-step="-10000"')&&html.includes('data-amt-step="10000"'));
 check('Former simple home functions accessible through menu and tabs',menu.includes('data-simplego="quote"')&&menu.includes('data-sales-action="history"')&&html.includes('data-tab="rn"')&&html.includes('data-tab="pd"')&&html.includes('data-tab="lead"'));

 
 const updateCode=section('/* UPDATE POLICY:','\n</script>');
 check('Automatic update uses confirmed version and idle work guard',updateCode.includes('newer(v)')&&updateCode.includes('Date.now()-lastActivity<20000')&&updateCode.includes('dashboardAutoUpdateBusy')&&updateCode.includes("sessionStorage.getItem('renew-auto-target')"));
 check('Version checks on open, resume, focus and every minute',updateCode.includes('check();')&&updateCode.includes("addEventListener('pageshow',check)")&&updateCode.includes("addEventListener('focus',check)")&&updateCode.includes('setInterval(check,60*1000)'));
 check('Manual update refuses active work before and after fetch',updateCode.includes('var why=reason();if(why){notice(why);return false}')&&updateCode.includes('why=reason();if(why){notice(why);return false}')&&updateCode.includes('location.replace(updateUrl())')&&!updateCode.includes('caches.delete'));
 check('Update guard covers all work dialogs, inline editing and active writes',line('updateBlockReason').includes(".ov.on:not(#ov-more)")&&line('updateBlockReason').includes('deDraft')&&line('updateBlockReason').includes('updateWrites')&&line('updateBlockReason').includes("tab==='vc'")&&line('updateBlockReason').includes('IMP.busy'));
 check('Database writes tracked by original fetch',html.includes('global:{fetch:updateSafeFetch}')&&line('updateSafeFetch').includes('await window.fetch(input,init)')&&line('updateSafeFetch').includes('finally'));
 check('Version banner has explicit update and later actions',updateCode.includes('data-update-apply')&&updateCode.includes('data-update-later')&&updateCode.includes('dismissed=latest;d.remove()'));
 check('Browser reload warning and offline failure retain current screen',updateCode.includes("addEventListener('beforeunload'")&&updateCode.includes('현재 화면과 작업은 유지됩니다.'));
 check('Version request retries canonical same-origin paths without cache',updateCode.includes('urls=[fresh.href,base.href,plain.href]')&&updateCode.includes("cache:'no-store'")&&updateCode.includes('12000')&&updateCode.includes('reader.cancel()')&&html.includes("updateViaCache:'none'"));
 const simUpdate=new Function('scenario', "var events={},devents={},navigations=[],messages=[],banner=null,guard='',fetchHook=null,clock=1000,calls=0,store={};var Date={now(){return clock}};var URL=function(u,b){this.href=u;this.searchParams={set(){},delete(){}}};var location={href:'https://example.com/renew/',replace(u){navigations.push(u)}};var sessionStorage={getItem(k){return store[k]},setItem(k,v){store[k]=v}};var window={dashboardUpdateBlockReason(){return guard},dashboardUpdateNotice(m){messages.push(m)},addEventListener(k,f){events[k]=f}};var document={visibilityState:'visible',querySelector(s){return s.includes('meta')?{content:'20261222060000'}:null},getElementById(id){return id==='verbar'?banner:null},createElement(){return {dataset:{},setAttribute(){},querySelector(){return {addEventListener(){}}},remove(){banner=null}}},body:{appendChild(d){banner=d}},addEventListener(k,f){devents[k]=f}};var setInterval=function(f){events.timer=f},setTimeout=function(){return 0},clearTimeout=function(){},AbortController=undefined,alert=function(){};function fetch(){calls++;if(fetchHook)fetchHook();return scenario.offline||(scenario.retry&&calls===1)?Promise.reject(Error('offline')):Promise.resolve({ok:true,text(){return Promise.resolve('<meta name=\"renew-ver\" content=\"'+(scenario.older?'20261222050000':'20261222070000')+'\">')}})};"+updateCode+";return (async function(){await events.focus();var passive=navigations.length===0,shown=!!banner;guard='working';clock+=30000;await events.timer();await window.hardReload();var blocked=navigations.length===0;guard='';if(scenario.auto){await events.timer();await events.timer();return {passive,shown,blocked,manual:navigations.length,calls}}fetchHook=function(){guard='new work'};await window.hardReload();var race=navigations.length===0;fetchHook=null;guard='';await window.hardReload();return {passive,shown,blocked,race,manual:navigations.length,notice:messages.length,calls}})();");
 const up=await simUpdate({}),off=await simUpdate({offline:true}),auto=await simUpdate({auto:true}),retry=await simUpdate({retry:true}),older=await simUpdate({older:true});
 check('Simulated active session initially only notifies',up.passive&&up.shown);
 check('Simulated update while editing or newly editing never navigates',up.blocked&&up.race);
 check('Simulated explicit update navigates once only after work is clear',up.manual===1);
 check('Simulated offline update preserves existing screen',off.manual===0&&off.notice>0);
 check('Simulated idle session applies confirmed update once',auto.blocked&&auto.manual===1);
 check('Simulated blocked first request retries alternative endpoint',retry.shown&&retry.calls>=2);
 check('Simulated older proxy response never reloads',older.manual===0&&!older.shown);
 
 const historyPanel=section('function recBox(c){','function renderRec(cid){');
 check('Removed duplicate new quote and summary controls from customer stage',!html.includes('b-nq2')&&!html.includes('quote-base-edit')&&!html.includes('data-qbase')&&!historyPanel.includes('지금 계약')&&!historyPanel.includes('class="rsum"'));
 check('All three history tabs and record body remain',["견적 제출 이력","계약 변경 이력","수정 기록",'id="rbody"'].every(x=>historyPanel.includes(x))&&html.includes('if(recTab===\'q\')b.innerHTML=qTable(cid)'));
 check('Existing baseline still auto-populates amount tab and cannot be overwritten by a draft',html.includes('if(id&&quoteBase(id)!=null)b0=Object.assign({},b0,{svc:quoteBase(id)})')&&html.includes('if(old&&!chg){c.quoteBase=quoteBase(old.id);c.base=old.base||c.base}'));
 check('Automatic draft setup preserves confirmed base and no separate submission prompt',html.includes("var confirmed=k==='svc'?quoteBase(editId):null")&&html.includes('function newQ(){if(!editId)return;NQS=0;')&&!html.includes("if(NQS){NQS=0;var nq=c;"));

 
 const agShare=section('async function agKk(c,a){','function agVn('),prShare=section('async function prKk(c,a){',"document.addEventListener('click',async function(e){var t=e.target.closest&&e.target.closest('[data-prg]");
 const capture=new Function('source','token',"var company={kakaoKey:'test'},AGURL='https://example.com/agree.html',calls=[],Kakao={isInitialized(){return true},Share:{sendDefault(p){calls.push(p)}}};function kkLoad(){return Promise.resolve()}function agCn4(){return ''}function recipientName(n){return n}function toast(m){throw Error(m)};return (async function(){"+'eval(source); await (typeof agKk===\'function\'?agKk:prKk)({name:\'학교\'},{token:token,info:{prod:\'비상벨\'}});return calls[0]})()');
 const ac=await capture(agShare,'a123'),pc=await capture(prShare,'p123');
 check('Formal consent share message and short button',ac.content.title==='[에스원] 서비스료 조정 안내'&&ac.content.description==='서비스료 조정 안내 공문을 송부드립니다. 내용을 확인하여 주시기 바랍니다.'&&ac.buttons[0].title==='공문 확인');
 check('Formal product share message remains distinct',pc.content.title==='[에스원] 비상벨 제안 안내'&&pc.content.description==='상품 제안서를 송부드립니다. 내용을 확인하여 주시기 바랍니다.'&&pc.buttons[0].title==='제안서 확인');
 check('Consent and product links retain exact customer token',ac.buttons[0].link.mobileWebUrl.endsWith('?t=a123')&&pc.buttons[0].link.mobileWebUrl.endsWith('?t=p123')&&ac.content.link.webUrl===ac.buttons[0].link.webUrl);

 
 const noRequired=new Function(line('contractNoRequired')+';return contractNoRequired;')();
 check('New contracts alone may omit contract number',!noRequired('신규 계약')&&['재계약','변경추가','인상','인하'].every(noRequired));
 check('New quote without number proceeds; existing quote still requires it',validate({...base,no:''},'신규 계약',[])&&!validate({...base,no:''},'재계약',[])&&validate(base,'재계약',[]));
 const numberVal=new Function(line('contractNoValue')+';return contractNoValue;')();
 check('Contract number can also come from existing contract line items',numberVal('',[{no:'N1'},{no:''},{no:'N2'}])==='N1, N2'&&numberVal('',[])===''&&numberVal(' N3 ',[{no:'N1'}])==='N3');
 const numberUi=new Function('type',line('contractNoRequired')+'\n'+line('contractNoSync')+`var qType=type,e={setAttribute(k,v){this[k]=v}},l={};function $(){return e}var document={querySelector(){return l}};contractNoSync();return {e,l}`);
 const optional=numberUi('신규 계약'),required=numberUi('인상');
 check('Contract number label, required status and placeholder update dynamically',!optional.e.required&&optional.e['aria-required']==='false'&&!optional.l.innerHTML.includes('class="req"')&&required.e.required&&required.l.innerHTML.includes('class="req"'));
 check('Single new contract option and no empty quote type',!html.includes('data-simple-new')&&html.includes("['신규 계약','신규 고객 또는 새 계약")&&!html.includes("qSetType('')"));
 check('Summary and actual save both accept empty contract number for new quote',line('qIssues').includes("if(contractNoRequired(qType)&&!v.no)")&&html.includes("c.contractNo=contractNoValue(c.contractNo,c.lines);if(contractNoRequired(qType)&&!c.contractNo)")&&line('qRender').includes('contractNoSync()'));

 
 const pm=new Function(line('profileFromMeta')+';return profileFromMeta')();
 check('Personal profile reads only dedicated metadata fields',pm(null)===null&&JSON.stringify(pm({renew_quote_profile:{mgr:' A ',mgrTel:'123',mgrEmail:'a@b.co',dept:'지사',role:'admin'}}))===JSON.stringify({mgr:'A',mgrTel:'123',mgrEmail:'a@b.co',dept:'지사'}));
 check('Personal and company menus appear first in more menu',menu.indexOf('id="b-myprofile"')<menu.indexOf('id="b-set"')&&menu.indexOf('id="b-set"')<menu.indexOf('id="b-pw"'));
 check('Personal save writes only authenticated user metadata',line('saveMyProfile').includes('sb.auth.updateUser({data:{renew_quote_profile:p}})')&&!line('saveMyProfile').includes('putSettings(')&&line('saveMyProfile').includes('r.data.user.id!==uid'));
 check('Account metadata takes priority over legacy branch defaults and local cover cache',line('myMgr').includes('myProfile||(brSet.mgrs||{})[me.id]')&&line('meDefault').includes('if(myProfile){')&&html.includes('myProfile=profileFromMeta(u.user_metadata)')&&html.includes('me=null;myProfile=null'));
 check('Company settings never write personal contact defaults',!section('var SETF=','function profileFromMeta').includes("['mgr'")&&!section('var SETF=','function profileFromMeta').includes("['mgrTel'")&&!section('var SETF=','function profileFromMeta').includes("['mgrEmail'")&&!section('async function saveSet(){','async function exportXlsx').includes('s.mgrs[me.id]'));
 check('Company settings readonly for non-managers and update protected during saves',html.includes("$('#b-setsave').hidden=!can")&&line('saveSet').includes('!isMgr()')&&line('updateBlockReason').includes('myProfileSaving||companySetSaving'));

 
 check('Mobile staff modal ignores dashboard zoom and fits viewport',html.includes('#ov-staff>.md{zoom:1!important')&&html.includes('max-height:calc(100dvh - 16px)!important'));
 check('Staff list fixed responsive height and independent vertical scrolling',html.includes('height:clamp(240px,53dvh,540px)')&&html.includes('overflow-y:auto;overscroll-behavior-y:contain;touch-action:pan-y')&&html.includes('#staff-body>*{flex-shrink:0}'));
 check('Mobile staff list fits width and action buttons wrap',html.includes('#staff-body .stb thead{display:none}')&&html.includes('data-label="권한"')&&html.includes('data-label="상태"')&&html.includes('#staff-body .stb .acts{display:flex;flex-wrap:wrap'));
 check('Staff table retains all management actions and list scroll position',html.includes('data-stname=')&&html.includes('data-strole=')&&html.includes('data-streset=')&&html.includes('data-stact=')&&html.includes('data-stdel=')&&html.includes('list.scrollTop=listTop;box.scrollTop=outerTop'));
 check('Staff results ignored on changed branch or closed dialog',html.includes("me.user_id!==actor||curBr!==branch||!isMgr()||!$('#ov-staff').classList.contains('on')"));

 
 const step=new Function(line('proposalStepValue')+';return proposalStepValue')();
 check('Proposal steps are cumulative and support both directions',step(step(621000,1000,false),1000,false)===623000&&step(step(621000,-10000,false),-10000,false)===601000);
 check('Proposal amount steps follow VAT input mode and never go negative',step(110000,1000,true)===111100&&step(110000,-10000,true)===99000&&step(500,-1000,false)===0&&step(0,1000,false)===1000);
 check('Proposal step rejects unsupported or unsafe amounts',step(1000,500,false)===null&&step(Number.MAX_SAFE_INTEGER,1000,false)===null);
 check('Only final proposal amounts have thousand-won steppers',section('function cmpRow(','function monthsOpts(').includes('data-amt-step="1000"')&&section('function cmpRow(','function monthsOpts(').includes('data-amt-step="-1000"')&&line('proposalStep').includes('setAmt(k,next)')&&!line('proposalStep').includes("setAmt('b-")&&line('proposalStep').includes('chgCheck();qRender()'));
 check('Step buttons preserve chosen quote type and do not save directly',!line('proposalStep').includes('qSetType')&&!line('proposalStep').includes('saveEdit')&&line('proposalStep').includes('salesPrepareDraft()'));

 
 const route=new Function('then',line('savedEditRoute')+`var calls=[],body={scrollTop:350},head={};function $(k){return k==='#edit-body'?body:head}function keepSavedEditor(){calls.push('keep')}function close(k){calls.push('close')}function quickSend(ids){calls.push('send:'+ids[0])}function openDocs(ids){calls.push('doc:'+ids[0])}function toast(){}function chgCheck(){calls.push('check')}function qRender(){calls.push('render');body.scrollTop=0}savedEditRoute({id:'x',name:'고객'},then);return {calls,top:body.scrollTop,title:head.textContent}`);
 const kept=route(undefined),previewed=route('doc'),sent=route('send');
 check('Plain save keeps editor open, refreshes values and restores scroll',kept.calls.join(',')==='keep,check,render'&&kept.top===350&&kept.title==='고객');
 check('Preview and send keep intentional navigation',previewed.calls.join(',')==='close,doc:x'&&sent.calls.join(',')==='close,send:x');
 const saved=section('async function saveEdit(then)','/* ---------- 견적서 생성 ---------- */');
 check('First save retains new contract id before any history writes to avoid duplicate records',saved.indexOf('editId=c.id')>saved.indexOf('await put(c,')&&saved.indexOf('editId=c.id')<saved.indexOf('await addChange(chg)')&&saved.includes('savedEditRoute(c,then)'));
 check('Save does not rebuild form or reset stage and disables visible footer during write',!saved.includes('openEdit(')&&saved.includes("document.querySelectorAll('#simplefoot button,#edit-body .section-save')")&&saved.includes('actions.forEach(function(x){x.disabled=false})'));
 check('Completed save rejects stale account or branch changes',saved.includes('me.user_id!==saveUser||curBr!==saveBranch||branchLoadSeq!==saveSeq'));

 
 check('Contract change form is collapsed by default with a compact optional summary',html.includes('<details class="chg" id="chgbox" hidden><summary>계약 변경 이력 입력 (선택)</summary>')&&html.includes(".chg[open]{border-color:var(--warn)")&&!html.includes('<details class="chg" id="chgbox" open'));
 check('Change history fold never automatically expands during quote editing',section('function chgCheck(){','/* --- 이력 --- */').includes("box.open=false;box.dataset.on='1'")&&!section('function chgCheck(){','/* --- 이력 --- */').includes('box.open=true'));
 check('Folded history retains selected inputs and existing confirmation workflow',html.includes("if(old&&cb&&!cb.hidden&&$('#f-ch-t').value)")&&html.includes("if(!confirm('실제 계약 변경이 완료되었습니까?'))")&&html.includes('await addChange(chg)'));

 
 const fit=new Function(line('pvFitScale')+';return pvFitScale')(),nextZoom=new Function(line('pvZoomMax')+'\n'+line('pvNextZoom')+';return pvNextZoom')();
 check('Desktop fit uses document width and is independent of settings panel height',fit(900,250,true)===fit(900,700,true)&&Math.round(794*fit(900,250,true)*1.7)===1530);
 const previewScale=new Function([line('pvDefaultZoom'),line('pvFitZoom'),line('pvDisplayScale')].join('\n')+';return {defaultZoom:pvDefaultZoom,fitZoom:pvFitZoom,scale:pvDisplayScale}')();
 check('Desktop new 100% equals previous 50% and screen fit equals 200%',previewScale.defaultZoom(true)===100&&previewScale.fitZoom(true)===200&&Math.abs(previewScale.scale(fit(1200,650,true),100,true)-fit(1200,650,true)*.5)<1e-9&&Math.abs(previewScale.scale(fit(1200,650,true),200,true)-fit(1200,650,true))<1e-9&&html.includes('d===0?pvFitZoom(desktop):d'));
 check('Mobile preview scaling is unchanged',previewScale.defaultZoom(false)===100&&previewScale.fitZoom(false)===100&&Math.abs(previewScale.scale(fit(350,600,false),170,false)-fit(350,600,false)*1.7)<1e-9);
 check('Desktop menu stays unscaled and workflow steps use bold 16px text',html.includes('.wrap,.ov>.md{zoom:1!important}')&&html.includes('.simpletrail>span,.simpletrail>b,#ov-prev .simpletrail>*{font-size:16px;font-weight:800'));
 check('Mobile fit keeps original full-page fit',fit(350,600,false)===Math.min(350/794,600/1123)&&fit(350,250,false)===250/1123);
 check('Desktop supports zoom up to 500% while mobile maximum stays 250%',nextZoom(250,1,true)===260&&nextZoom(490,1,true)===500&&nextZoom(500,1,true)===500&&nextZoom(250,1,false)===250&&nextZoom(500,0,true)===100&&nextZoom(100,170,true)===170);
 const paint=new Function(line('pvPaint')+`var s={style:{},offsetHeight:2246},w={style:{}};pvPaint(s,w,1.7,true);var native={s:{...s.style},w:{...w.style}};pvPaint(s,w,.5,false);return {native,fallback:{s:s.style,w:w.style}}`)();
 check('Native desktop zoom rerenders HTML text and reserves full scrollable page dimensions',paint.native.s.zoom==='1.7'&&paint.native.s.transform==='none'&&Math.abs(parseFloat(paint.native.w.width)-1349.8)<.01&&Math.abs(parseFloat(paint.native.w.height)-3818.2)<.01);
 check('Mobile and unsupported native zoom keep transform fallback',paint.fallback.s.zoom==='1'&&paint.fallback.s.transform==='scale(0.5)'&&paint.fallback.w.height==='1123px');
 check('Desktop preview expands workspace and limits settings height without changing document output',html.includes('#ov-prev>.md{max-width:1440px}')&&html.includes('max-height:28dvh')&&html.includes('pvPaint(sh,wr,k,desktop&&')&&html.includes("html2canvas(pgs[i],{scale:3"));


 check('All signed-in staff may edit quote submitter with staff suggestions',html.includes("F('qby','견적 제출자',quoteSubmitter(c),{list:'plist'")&&!html.includes('id="f-qby" readonly')&&html.includes('c.qby=editSubmitter(c)'));
 check('Submitter is separate from authenticated audit identity',line('snapOf').includes('qby:quoteSubmitter(c)')&&html.includes('chg.note=submitterNote(c.qby,chg.note)')&&html.includes('note:submitterNote(editSubmitter(c))')&&line('logEv').includes('by_user:me.user_id,by_name:me.name'));
 const submitterSim=new Function([line('cleanSubmitter'),line('quoteSubmitter'),line('editSubmitter'),line('submitterNote')].join('\n')+";var settings={mgr:'로그인 직원'},me={name:'실제 등록자'},e={value:'다른 직원'};function $(k){return e}return {saved:quoteSubmitter({qby:'기존 담당'}),current:editSubmitter({}),note:submitterNote(editSubmitter({}),'수정 내용'),defaultName:quoteSubmitter({})}")();
 check('Selected staff name persists in history while account identity stays independent',submitterSim.saved==='기존 담당'&&submitterSim.current==='다른 직원'&&submitterSim.note==='견적 제출자: 다른 직원 · 수정 내용'&&submitterSim.defaultName==='로그인 직원');
 check('All editor sections and both stages have explicit save buttons',html.includes('class="btn sm section-save" data-simplego="sectionsave"')&&html.includes('sf.innerHTML=simpleStep===1?\'<button type="button" class="btn" data-simplego="save">저장</button>')&&html.includes("simpleValidate(k==='preview'?2:1)"));
 check('Close parks draft without confirmation or contract write',!html.includes('입력 중인 견적을 저장하지 않고 닫을까요?')&&html.includes('if(!qEdit&&!parkEditDraft())return')&&!line('parkEditDraft').includes('put(')&&line('parkEditDraft').includes('sessionStorage.setItem'));
 check('Draft recovery scoped by login, branch, and original contract revision',line('editDraftKey').includes('me.user_id')&&line('editDraftKey').includes('curBr')&&line('restoreEditDraft').includes('d.rev!==editDraftRevision(id)')&&line('clearAccountUI').includes('editDraftClearAll()')&&html.includes('editDraftMarkSaved(draftOldId,c.id)'));
 const pinOrder=new Function(line('prioritizeSaved')+';return prioritizeSaved')();const pList=[{id:'a'},{id:'b'},{id:'c'}];check('Saved contract is pinned before pagination without duplicating rows',pinOrder(pList,'c').map(x=>x.id).join(',')==='c,a,b'&&pinOrder(pList,'missing').length===3&&pList[0].id==='a');
 check('Saved row stays accessible under incompatible filters without corrupting counts',html.includes('savedOutsideFilter(vAll)')&&html.includes('savedOutsideFilter(list)')&&line('savedOutsideFilter').includes('현재 검색 조건 밖')&&line('savedScope').includes('me.user_id')&&line('savedScope').includes('curBr'));
 check('Ordinary save keeps editor open and change history selected',line('savedEditRoute').includes('keepSavedEditor()')&&html.includes("recTab='c';if($('#rec'))refreshRec(c.id)")&&line('refreshRec').includes('next.hidden=hidden'));
 const startupCode=section('/* STARTUP FRESHNESS:','\n(function(){try{var sa=');
 check('Startup checks published version before authenticating or loading data',html.includes('if(window.renewStartupGate&&await window.renewStartupGate)return;')&&startupCode.includes("cache:'no-store'")&&startupCode.includes('location.replace(target.href)')&&startupCode.includes('5700'));
 check('Startup avoids reload loops on stale proxies and limits automatic retries',startupCode.includes("target.searchParams.get('renew_target')===result")&&startupCode.includes('30000')&&updateCode.includes('Date.now()-attemptedAt>=120000'));
 const startSim=new Function('scenario', "var nav=[],store={},clock=1000;var Date={now(){return clock}};var window={},document={querySelector(){return {content:'20261222060000'}}};var location={href:'https://example.com/renew/',replace(u){nav.push(u)}};var URL=function(u,b){this.href=u;this.searchParams={set(){},delete(){},get(){return scenario.loop?'20261222070000':null}}};var sessionStorage={getItem(k){return store[k]},setItem(k,v){store[k]=v}};var AbortController=undefined,setTimeout=function(){return 0},clearTimeout=function(){};var fetch=function(){return scenario.offline?Promise.reject(Error('offline')):Promise.resolve({ok:true,text(){return Promise.resolve('<meta name=\\\"renew-ver\\\" content=\\\"'+(scenario.current?'20261222060000':'20261222070000')+'\\\">')}})};"+startupCode+";return window.renewStartupGate.then(function(v){return {redirect:v,n:nav.length}});");
 const startupNew=await startSim({}),startupCurrent=await startSim({current:true}),startupOff=await startSim({offline:true}),startupLoop=await startSim({loop:true});
 check('Startup redirects only for confirmed newer version',startupNew.redirect&&startupNew.n===1&&!startupCurrent.redirect&&!startupCurrent.n);
 check('Startup network error or stale reload falls back without navigation',!startupOff.redirect&&!startupOff.n&&!startupLoop.redirect&&!startupLoop.n);
 return {passed,failed,scripts,buttonIds:ids.length};
}
const result=await runAudit(fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'));
console.log(JSON.stringify(result,null,2));
if(result.failed.length)process.exitCode=1;
