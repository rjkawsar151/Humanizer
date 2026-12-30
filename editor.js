(function(){
'use strict'
const sample = 'It is important to note that public libraries provide access to a wide variety of educational resources. In order to support students who do not have reliable internet access at home, many libraries offer computers and wireless connections. Furthermore, students are able to use these resources to complete assignments and conduct research. Furthermore, librarians provide assistance to students who need help finding trustworthy sources. Due to the fact that some families share a single device, access to a computer after school can make a significant difference. For example, a student may need to submit a project by 6 PM while a parent uses the family computer for work. In this situation, a library computer gives the student another way to meet the deadline.'
const extended = sample + '\n\nA library also needs a fair way to allocate its computers. If every visitor can reserve a desk for the entire afternoon, a student who arrives after the last school bus may never find a seat. One option is to set aside a few computers for short tasks. A visitor who needs to print a boarding pass could spend five minutes at one of those desks without waiting for a longer appointment. A student working on a research paper could book a separate desk for an hour.\n\nIn order to find out whether the arrangement works, staff could keep a record of waiting times for two weeks. They could also ask visitors who leave without using a computer what they needed to do. A shorter queue might mean that the new schedule works well. It might also mean that visitors have stopped trying to book a desk. The interviews would help staff distinguish between these explanations.\n\nAt the end of the trial, the library could publish a simple summary of the results. The summary could include the number of requests, the typical wait and the number of visitors who left without a seat. In the event that the busiest period falls just after school, staff could make a decision about whether to offer more short appointments during that hour. They could then repeat the trial and compare the results with the first two weeks.'

function sentenceEngine(){
 try{if(typeof Intl!=='undefined'&&typeof Intl.Segmenter==='function')return new Intl.Segmenter('en',{granularity:'sentence'})}catch{}
 return {segment(line){
  const result=[];let start=0
  const boundary=/[.!?]+["”’)]*(?:[ \t]+|$)/g
  let m
  while((m=boundary.exec(line))){
   result.push({segment:line.slice(start,boundary.lastIndex)});start=boundary.lastIndex
  }
  if(start<line.length)result.push({segment:line.slice(start)})
  return result
 }}
}
const segments=sentenceEngine()
const tokens=s=>[...s.matchAll(/[\p{L}\p{M}\d]+(?:[’'-][\p{L}\p{M}\d]+)*/gu)].map(m=>({raw:m[0],w:m[0].normalize('NFC').toLowerCase().replace(/’/g,"'"),i:m.index,end:m.index+m[0].length}))
const words=s=>tokens(s).map(t=>t.w)
function sentences(s){
 const out=[]
 for(const line of s.split(/(\r?\n)/)){
  let buf=''
  for(const {segment} of segments.segment(line)){
   buf+=segment
   if(!/\b(?:Dr|Mr|Mrs|Ms|Prof|e\.g|i\.e)\.\s*$/i.test(buf)){out.push(buf);buf=''}
  }
  if(buf)out.push(buf)
 }
 return out
}
const lex=new Map()
for(const [tag,list] of Object.entries({
 DET:'a an the this that these those every each some many its their our your his her',
 PRON:'i you he she we they it who which what them us me',
 AUX:'can could will would shall should may might must is are am was were be been being has have had do did does',
 ADP:'for by to on from of at in with into after before during about through without as',
 CONJ:'and or but if while because although when',
 ADV:'not never also furthermore moreover however often then now',
 ADJ:'important able essential reliable significant public educational new short long',
 VERB:'use uses provide provides offer offers need needs give gives make makes help helps support work works find check write read save improve reduce increase conduct complete submit run do'
}))for(const w of list.split(' '))lex.set(w,tag)
function tag(w,prev){
 if(lex.has(w))return lex.get(w)
 if(/^\d/.test(w))return 'NUM'
 if(/ly$/.test(w))return 'ADV'
 if(/(?:ous|ive|able|ful|less|ical|al)$/.test(w))return 'ADJ'
 if(/(?:ing|ed)$/.test(w)||/^(can|could|will|would|should|must|may|might)$/.test(prev))return 'VERB'
 return 'NOUN'
}
const stop=w=>/^(DET|ADP|PRON|CONJ|AUX)$/.test(lex.get(w))
const bump=(m,k)=>m.set(k,(m.get(k)||0)+1)
const top=m=>[...m].filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1]).slice(0,8)
function issues(s){
 const hits=[]
 for(const [re,msg] of [[/\b(the|a|an|and|to|of|is|are)\s+\1\b/i,'Duplicate word'],[/\b(they|we|you) (is|was|has|does)\b|\b(he|she|it) (are|were|have|do)\b/i,'Check subject–verb agreement'],[/\s+[,!?;]/,'Space before punctuation'],[/\b(a [aeiou][a-z]*|an [bcdfgjklmnpqrstvwxyz][a-z]*)\b/i,'Check indefinite article']])if(re.test(s))hits.push(msg)
 return hits
}
function analyze(s){
 const freq=new Map(),phr=new Map(),forms=new Map(),opens=new Map(),flags=[],pos=[],links=[],last=new Map()
 let count=0,n=0,syll=0
 for(const line of sentences(s)){
  const a=words(line);if(!a.length)continue
  n++;count+=a.length
  const tags=a.map((w,i)=>tag(w,a[i-1]))
  if(a.length>=3)bump(forms,tags.slice(0,3).join(' '))
  bump(opens,a.slice(0,2).join(' '))
  for(const msg of issues(line))flags.push([n,msg])
  if(a.length>32)flags.push([n,'Long sentence'])
  a.forEach((w,i)=>{
   syll+=Math.max(1,(w.replace(/[^l]e$/,'').match(/[aeiouy]+/g)||[]).length)
   if(pos.length<40)pos.push([w,tags[i]])
   if(i>=2)bump(phr,a.slice(i-2,i+1).join(' '))
   if(stop(w))return
   bump(freq,w)
   if(last.has(w)&&last.get(w)!==n)links.push([last.get(w),n,w])
   last.set(w,n)
  })
 }
 return {words:count,sentences:n,ease:n?Math.round(206.835-1.015*count/n-84.6*syll/count):null,repeats:top(freq),phrases:top(phr),structures:top(forms),openings:top(opens),flags,pos,links:links.slice(0,30)}
}
// Phrase trie. Each leaf carries a replacement and an optional context constraint.
const root=new Map()
function add(key,to,mode='plain'){
 let p=root
 for(const w of key.split(' ')){if(!p.has(w))p.set(w,new Map());p=p.get(w)}
 p.rule={key,to,mode}
}
for(const pair of [
 'in an effort to|to','in an attempt to|to try to',
 'in the near future|soon','at this moment in time|now','at the present moment|now',
 'during the course of|during','over the course of|over','in the process of doing|doing',
 'for the reason that|because','on account of the fact that|because','in light of the fact that|given that',
 
 'in a manner that|in a way that','on a monthly basis|monthly','on an annual basis|annually',
 'in the majority of cases|usually','a considerable number of|many',
 'an extensive range of|a wide range of','a diverse array of|a variety of',
 'a multitude of|many','in a wide variety of|in many different',
 'with regard to|about','with respect to the question of|on the question of',
 'in relation to the topic of|about',
 'in conjunction with|along with',
 'has a significant impact on|strongly affects','have a significant impact on|strongly affect',
 'plays a pivotal role in|is central to',
 'plays a crucial role in|is key to','plays a vital role in|is key to',
 'plays an important role in|is important for','plays a key role in|is key to',
 
 'delve deeper into|look more closely at','delve into|explore','delves into|explores',
 'enhance|improve','enhances|improves','enhancing|improving',
 'leveraging|using','leverage the power of|use','harness the power of|use',
 'facilitate the process of|help with','streamline the process of|simplify',
 'conduct a review of|review','conducted a review of|reviewed','carry out an analysis of|analyze',
 'perform an assessment of|assess','make an attempt to|try to','made an attempt to|tried to',
 'make a request for|request','give consideration to|consider','take a look at|look at',
 'please be advised that|please note that','please do not hesitate to contact|please contact',
 'feel free to reach out to|feel free to contact','we would like to inform you that|please note that',
 'for further information|for more information','in the case of an emergency|in an emergency',
 'each and every|each','first and foremost|first','basic fundamentals|fundamentals',
 'end result|result','future plans|plans','completely eliminate|eliminate',
 'it is necessary for us to|we need to','it is essential for us to|we need to',
 'there is a need for us to|we need to','it is possible for us to|we can',
 'it is possible for you to|you can','it is possible for them to|they can',
 'provides users with the ability to|lets users','allows users to|lets users',
 'enables users to|lets users','allow users to|let users','enable users to|let users',

 'in this situation|here','in order to|to','due to the fact that|because','owing to the fact that|because','despite the fact that|although','in spite of the fact that|although','in the event that|if','at this point in time|now','at the present time|now','at a later date|later','on a daily basis|daily','on a weekly basis|weekly','on a regular basis|regularly','in close proximity to|near','with the exception of|except for','in the vicinity of|near','prior to|before','subsequent to|after','in a timely manner|promptly','for the purpose of|for','a wide variety of|a wide range of','a large number of|many','the vast majority of|most of','make use of|use','makes use of|uses','made use of|used','making use of|using','make a decision about|decide','make a decision to|decide to','made a decision to|decided to','provide assistance to|help','provides assistance to|helps','provided assistance to|helped','conduct an analysis of|analyze','conducted an analysis of|analyzed','take into consideration|consider','takes into consideration|considers','has the ability to|can','have the ability to|can','is able to|can','are able to|can','in most cases|usually','utilize|use','utilizes|uses','utilized|used','utilizing|using','approximately|about','numerous|many','commence|begin','commenced|began','whether or not|whether'
])add(...pair.split('|'))
for(const k of ["in today's fast-paced world","in today's rapidly evolving world","in today's ever-evolving world","in today's digital age","in today's modern world","in the modern world","in today's fast-paced digital landscape","in the ever-evolving digital landscape","in this day and age","in conclusion","to sum up","all things considered","as a matter of fact","at the end of the day","last but not least","moreover","additionally","furthermore"])add(k,'','preamble')
for(const k of ['it is important to remember that','it is also important to note that','it is essential to note that','it is crucial to note that','it is interesting to note that','it is worth pointing out that','it is worth highlighting that','it is important to note that','it is worth noting that','it should be noted that','it is important to mention that','it is worth mentioning that'])add(k,'','intro')

function distance(a,b){
 if(a.length<b.length)return distance(b,a)
 let d=Array.from({length:b.length+1},(_,i)=>i)
 for(let i=1;i<=a.length;i++){
  let prev=d[0];d[0]=i
  for(let j=1;j<=b.length;j++){
   const old=d[j];d[j]=Math.min(old+1,d[j-1]+1,prev+Number(a[i-1]!==b[j-1]));prev=old
  }
 }
 return d[b.length]
}
function similarity(a,b){
 const vec=s=>{const m=new Map();for(let w of words(s))if(!stop(w))bump(m,lexAlias.get(w)||w);return m}
 const x=vec(a),y=vec(b),dot=(x,y)=>[...x].reduce((v,[k,n])=>v+n*(y.get(k)||0),0)
 return dot(x,y)/Math.sqrt(dot(x,x)*dot(y,y))||Number(a===b)
}
const lexAlias=new Map(Object.entries({utilize:'use',assistance:'help',commence:'begin',approximately:'about',prior:'before',numerous:'many',decision:'decide',analysis:'analyze',utilized:'used'}))

// Max heap for deterministic selection among overlapping spans.
class Queue{
 a=[]
 push(x){let i=this.a.length;while(i&&this.a[(i-1)>>1].score<x.score){this.a[i]=this.a[(i-1)>>1];i=(i-1)>>1}this.a[i]=x}
 pop(){const a=this.a,r=a[0],x=a.pop();if(a.length){let i=0;while(2*i+1<a.length){let j=2*i+1;if(a[j+1]?.score>a[j].score)j++;if(a[j].score<=x.score)break;a[i]=a[j];i=j}a[i]=x}return r}
}
add('plays a pivotal role in shaping','strongly shapes')
add('plays a key role in shaping','helps shape')
add('plays a crucial role in shaping','strongly shapes')
add('plays a pivotal role in shaping the way we','strongly shapes how we')
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1)
const anchors=s=>words(s.replace(/^\s*please do not hesitate to contact\b/i,'Please contact').replace(/^\s*(?:it should be noted that|we would like to inform you that)\s+/i,'')).filter(w=>/\d/.test(w)||/^(no|not|never|none|without|unless|may|might|must|should|could|would|cannot|neither|nor|only)$/.test(w)||/n['’]t$/.test(w)).join(' ')
function rewrite(s,light=false,skip=new Set()){
 const edits=[],chunks=[];let previous='',offset=0,total=0,locked=false
 for(const line of sentences(s)){
  const t=tokens(line),q=new Queue(),base=offset;offset+=line.length
  const quote=/["“”\x60]|(?:^|\s)['‘]|['’](?=\s|$)/g
  const protect=locked||quote.test(line)||/https?:|www\.|@|\[|\]|[<>]/i.test(line)
  if((line.match(/["“”\x60]/g)||[]).length%2)locked=!locked
  const lead=t[0]?.w||'',repeat=lead===previous
  if(lead)previous=lead
  if(protect||!lead||t.length>300){chunks.push(line);continue}
  for(let i=0;i<t.length;i++){
   let p=root
   for(let j=i;j<t.length;j++){
    if(j>i&&!/^[ \t]+$/.test(line.slice(t[j-1].end,t[j].i)))break
    p=p.get(t[j].w);if(!p)break
    if(!p.rule)continue
    let {to,key,mode}=p.rule
    if(key==='we would like to inform you that')mode='intro'
    let start=t[i].i,end=t[j].end
    const next=t[j+1],tail=line.slice(end),before=line.slice(0,start)
    if(t.slice(i,j+1).some((v,k)=>v.w!==v.raw.replace(/’/g,"'")&&(i+k!==0||cap(v.w)!==v.raw.replace(/’/g,"'"))))continue
    if(light&&(j-i<2||mode!=='plain'))continue
    if(mode!=='plain'){
     if(i||!next||!lowerOrName(next.raw)||/^(and|or|but|so|because|which|whose)$/.test(next.w)||t.length-j<4||before.trim())continue
     if(mode==='preamble'&&!/^,\s+/.test(tail))continue
     if(mode==='intro'&&(!/^\s/.test(tail)||line.trimEnd().endsWith('?')))continue
     end=next.end;to=cap(next.raw)
    }else{
     if(/^(plays |has a significant|have a significant|allows users|enables users|provides users)/.test(key)&&(!i||/^(can|may|could|should|would|must|will|to|not|does|do|did|might|and|or)$/.test(t[i-1].w)))continue
     if(/^(we would like|please |it is |there is |feel free)/.test(key)&&i)continue
     if(/^(a small number of|a considerable number of|a multitude of)$/.test(key)&&/^\s+(?:the|those|these|our|their|my|his|her|its|your)\b/i.test(tail))continue
     if(/^(plays |has a significant|have a significant)/.test(key)&&/\b(and|or|nor|not|never|to|does|did|may|might|will|would|must|can|could|should)\s+$/i.test(before))continue
     if(/^(allow users|enable users)/.test(key)&&/^\s+(?:be|have)\b/i.test(tail))continue
     if(key==='please do not hesitate to contact'&&i)continue
     if(i===0&&t[i].raw!==lead)to=cap(to)
     if(/^(is able|are able|has the ability|have the ability)/.test(key)&&(!i||!next||line.trimEnd().endsWith('?')||/^(to|be|been|will|does|do|did|not|can|may|must|could|would|should|might)$/.test(t[i-1].w)))continue
     if(/^provide[ds]? assistance to$/.test(key)&&/\bhelp\b/i.test(tail))to=to.replace(/help/i,m=>m==='Help'?'Assist':'assist')
     if(key==='in this situation'&&(i||!tail.startsWith(',')))continue
     if(key==='make a decision about'&&!/^\s+(whether|how|when|what|where|who)\b/i.test(tail))continue
     if(key==='whether or not'&&!/\b(decide|know|ask|check|determine|see)\s+$/i.test(before))continue
     if(key==='a large number of'&&/^(\s+the|\s+these|\s+those|\s+our|\s+their)\b/i.test(tail))continue
     if(key==='in order to'&&(!next||/^(the|his|her|our|their|my|your|a|an)$/i.test(next.w)))continue
     if(/^(a|an)$/i.test(t[i-1]?.w||'')&&/^[aeiou]/i.test(to)!==/^[aeiou]/i.test(key))continue
     if(/[-/]/.test(line[end]||'')||/[-/]$/.test(before))continue
    }
    if(mode==='plain'&&next&&/^(to|for|of)$/.test(next.w)&&to.toLowerCase().endsWith(next.w))continue
    const id=base+start
    q.push({id,start,end,from:line.slice(start,end),to,reason:mode==='preamble'?'Stock opening':mode==='intro'?'Indirect opening':'Simpler wording',score:(j-i+1)*10+Number(repeat)})
   }
  }
  if(!light&&t.length>=23){
   const m=/; +(?=(?:the|we|it|they|she|he|this|these|you|our)\s)/i.exec(line)
   if(m&&!line.includes(':')&&line.split(';').length===2&&words(line.slice(m.index)).length>=6){
    const end=m.index+m[0].length+1
    q.push({id:base+m.index,start:m.index,end,from:line.slice(m.index,end),to:'. '+line[end-1].toUpperCase(),score:9,reason:'Split long sentence'})
   }
  }
  const accepted=[]
  while(q.a.length){
   const e=q.pop()
   if(!accepted.some(x=>e.start<x.end&&e.end>x.start))accepted.push(e)
  }
  let out=line
  for(const e of accepted.sort((a,b)=>b.start-a.start))if(!skip.has(e.id))out=out.slice(0,e.start)+e.to+out.slice(e.end)
  const content=accepted.filter(e=>!skip.has(e.id)).reduce((s,e)=>e.reason==='Stock opening'||e.reason==='Indirect opening'?s.slice(0,e.start)+e.to+s.slice(e.end):s,line)
  if(anchors(line)!==anchors(out)||issues(out).length>issues(line).length||(similarity(content,out)<.30&&words(content).length>12)){chunks.push(line);continue}
  edits.push(...accepted.reverse());chunks.push(out)
  if(line!==out)total+=distance(words(line),words(out))
 }
 const output=chunks.join('')
 return {output,edits,distance:total,overlap:+similarity(s,output).toFixed(3),before:analyze(s),after:analyze(output)}
}
function lowerOrName(w){return /^[a-zA-Z]/.test(w)}
if(typeof module!=='undefined')module.exports={sample,extended,rewrite,distance,analyze,similarity,sentences,Queue,anchors}

const $=id=>document.getElementById(id)
const platforms=['Turnitin','QuillBot','ZeroGPT','Copyleaks']
const urls=['https://www.turnitin.com/','https://quillbot.com/ai-content-detector','https://www.zerogpt.com/','https://copyleaks.com/ai-detector']
let r,removed=new Set(),scores=[]
function reset(){
 $('status').dataset.state=''
 $('report').hidden=true;r=null;removed.clear()
 $('dst').value='';$('ac').textContent='0 words'
 $('wc').textContent=words($('src').value).length+' words'
 $('status').textContent='Up to 5,000 words'
 for(const id of ['txt','copyOut'])$(id).disabled=true
}
function revise(fresh=true){
 if(fresh)reset()
 const s=$('src').value
 if(!s.trim()){$('status').textContent='Paste text in Original or choose Try example.';$('status').dataset.state='error';$('src').focus();return}
 if(s.length>60000||words(s).length>5000||!/[a-z]/i.test(s)){
 $('status').textContent='Use English prose up to 5,000 words and 60,000 characters.';return}
 const light=$('mode').selectedIndex===1
 r=rewrite(s,light,removed)
 $('dst').value=r.output;$('report').hidden=false
 for(const id of ['txt','copyOut'])$(id).disabled=false
 $('ac').textContent=r.after.words+' words'
 $('status').dataset.state='done'
 const active=r.edits.filter(e=>!removed.has(e.id)).length
 $('status').textContent=active?active+(active===1?' change applied.':' changes applied.'):removed.size?'All edits undone.':'Checked your text. No matching edits found, so the wording is unchanged.'
 $('stats').replaceChildren()
 for(const [name,value] of [['Reading ease',r.before.ease+' → '+r.after.ease],['Word overlap',Math.round(r.overlap*100)+'%'],['Word edits',r.distance],['Review flags',r.before.flags.length+' → '+r.after.flags.length]]){
 const d=document.createElement('div');d.innerHTML='<small>'+name+'</small><b>'+value+'</b>';$('stats').append(d)}
 if(fresh){
 $('edits').replaceChildren()
 if(!r.edits.length)$('edits').textContent='No matching edits passed the checks. See language analysis for patterns to review.'
 for(const e of r.edits){
 const d=document.createElement('label');d.className='edit';d.innerHTML='<input type="checkbox" checked><del></del> → <ins></ins><small></small>'
 d.children[1].textContent=e.from;d.children[2].textContent=e.to;d.children[3].textContent=e.reason
 d.children[0].onchange=ev=>{if(ev.target.checked)removed.delete(e.id);else removed.add(e.id);run(false)}
 $('edits').append(d)}
 }
 $('review').textContent='Review edits ('+active+' applied)'
 $('analysis').replaceChildren()
 for(const [name,a] of [['Original',r.before],['Revision',r.after]]){
 const d=document.createElement('div');d.className='analysis';d.innerHTML='<h3>'+name+' · '+a.sentences+' sentences</h3>'
 for(const [key,label] of Object.entries({repeats:'Repeated words',phrases:'Repeated phrases',openings:'Repeated openings',structures:'Opening POS patterns',flags:'Review by sentence',pos:'First 40 POS tags',links:'Shared terms across sentences (first 30)'})){
 const b=document.createElement('b'),p=document.createElement('p');b.textContent=label
 p.textContent=a[key].map(([x,y,z])=>z?x+' → '+y+' ('+z+')':x+' '+(typeof y==='number'?'×':'')+y).join('  ·  ')||'None'
 d.append(b,p)}
 $('analysis').append(d)}
 
 $('note').textContent='Manual comparison. No text is submitted automatically.'
 $('limit').textContent=Math.min(r.before.words,r.after.words)<300?'Turnitin requires at least 300 words of qualifying prose per file. Try the long example.':'Use the same format and settings for both versions.'
 $('rows').replaceChildren();scores=[]
 platforms.forEach((name,i)=>{
 const row=$('rows').insertRow(),a=document.createElement('a');a.textContent=name;a.href=urls[i];a.target='_blank';a.rel='noopener noreferrer';row.insertCell().append(a)
 const inp=['before','after'].map((k,j)=>{const el=document.createElement('input');el.setAttribute('aria-label',name+' '+k);el.placeholder='—';el.value='';row.insertCell().append(el);return el})
 const delta=row.insertCell(),band=row.insertCell()
 function update(){
 const pair=inp.map(el=>{const v=el.value.trim();return !v?null:i===0&&/^\*%?$/.test(v)?'*':/^\d+(\.\d+)?$/.test(v)&&+v<=100?+v:'invalid'})
 scores[i]={name,before:pair[0],after:pair[1]}
 delta.textContent=pair.includes('invalid')?'Invalid':pair.every(Number.isFinite)?+(pair[1]-pair[0]).toFixed(2)+' pp':'—'
 band.textContent=Number.isFinite(pair[1])?(pair[1]<10?'Below':pair[1]<=20?'Within':'Above'):'—'}
 inp.forEach(el=>el.oninput=()=>{update();$('note').textContent='Manually edited comparison.'});update()
 })
}
function run(fresh=true){
 const button=$('run')
 try{
  button.disabled=true
  revise(fresh)
  if(fresh&&r&&typeof window!=='undefined'&&window.innerWidth<741)$('dst').scrollIntoView({block:'center'})
 }catch(err){
  $('status').dataset.state='error'
  $('status').textContent='Could not finish this edit. Your original is still here. '+err.message
  console.error(err)
 }finally{button.disabled=false}
}
function download(name,text){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
$('save').onclick=()=>{if(scores.some(x=>[x.before,x.after].includes('invalid'))){$('compare').open=true;$('status').textContent='Correct the invalid detector score.';return}
 download('Linework-report.json',JSON.stringify({date:new Date(),original:$('src').value,mode:$('mode').value,...r,excluded:[...removed],scores,source:$('note').textContent},null,2))}
$('txt').onclick=()=>download('Revision.txt',r.output)
for(const [id,target] of [['copyIn','src'],['copyOut','dst']])$(id).onclick=async()=>{const el=$(target);try{await navigator.clipboard.writeText(el.value);$('status').textContent='Copied'}catch{el.select();$('status').textContent='Press Ctrl+C or Cmd+C to copy'}}
$('src').oninput=reset;$('mode').onchange=reset;$('run').onclick=()=>run()
$('clear').onclick=()=>{$('src').value='';reset();$('src').focus()}
for(const [id,s] of [['short',sample],['long',extended]])$(id).onclick=()=>{$('src').value=s;$('mode').selectedIndex=0;run()}
$('src').onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run()}}
reset()
$('run').disabled=false
// On an empty test page, exercise the actual click handler using only a fixed fixture.
if(typeof location!=='undefined'&&location.search==='?test'&&!$('src').value){
 $('src').value='In order to save time, we utilize templates.'
 $('run').click()
 const ok=$('dst').value==='To save time, we use templates.'&&$('edits').children.length===2
 $('status').textContent=ok?'PASS. Revise text produced two edits.':'FAIL. '+$('status').textContent
 $('status').dataset.state=ok?'done':'error'
}

})();