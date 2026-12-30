const assert=require('node:assert/strict'),fs=require('node:fs')
const {sample,extended,rewrite,distance,analyze,sentences,Queue,anchors}=require('./core')
const r=rewrite(sample)
assert.equal(r.before.words,123)
assert.equal(r.after.words,103)
assert.equal(r.output,fs.readFileSync('after.txt','utf8'))
assert.equal(anchors(r.output),anchors(sample))
assert.equal(rewrite(sample,false,new Set(r.edits.map(x=>x.id))).output,sample)
assert.equal(rewrite('No edits here.\n\nKeep this line.').output,'No edits here.\n\nKeep this line.')
assert.equal(rewrite('She said, “In order to learn, practice.”').edits.length,0)
assert.equal(rewrite('We utilize https://example.org for our team.').edits.length,0)
assert.equal(rewrite('We must not utilize 12.5 kg of flour.').output,'We must not use 12.5 kg of flour.')
assert.equal(rewrite('I utilize tools every day.',true).edits.length,0)
assert.ok(rewrite(extended).after.words>=300)
assert.equal(distance(['a','b'],['a','c','d']),2)
assert.equal(sentences('Dr. Jane arrived. She left.').length,2)
assert.ok(analyze('They is here.').flags.length)
assert.ok(analyze('We read books. We read books.').links.length)
assert.equal(rewrite('').output,'')
let q=new Queue()
for(let score of [3,6,2,9,5])q.push({score})
assert.deepEqual(Array.from({length:5},()=>q.pop().score),[9,6,5,3,2])
// Run the standalone script with lightweight DOM doubles
const page=fs.readFileSync('Linework.html','utf8')
class Element{
 dataset={};click(){this.onclick()};children=[];selectedIndex=0;_value='';set value(x){this._value=String(x)} get value(){return this._value}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(){this.children=[]}
 insertRow(){let x=new Element();this.append(x);return x}
 insertCell(){return this.insertRow()}
 set innerHTML(v){this.children=Array.from(v.matchAll(/<\w+/g),()=>new Element())}
 setAttribute(){}
 focus(){}
}
const ids=Object.fromEntries([...page.matchAll(/id="(\w+)"/g)].map(m=>[m[1],new Element()]))
new Function('document',page.split('<script>')[1].split('</script>')[0])({getElementById:id=>ids[id],createElement:()=>new Element()})
ids.short.onclick()
assert.equal(ids.dst.value,r.output)
assert.equal(ids.rows.children.length,4)
ids.edits.children[0].children[0].onchange({target:{checked:false}})
assert.ok(ids.dst.value.startsWith('It is important'))
ids.long.onclick()
assert.equal(ids.dst.value,rewrite(extended).output)
ids.clear.onclick()
assert.equal(ids.dst.value,'')

const vm=require('node:vm')
const script=fs.readFileSync('editor.js','utf8')
assert.equal(page.split('<script>')[1].split('</script>')[0],script)
assert.ok(fs.readFileSync('index.html','utf8').includes('src="./editor.js?v=2"'))
function clickTest(Intl){
 const fields=Object.fromEntries(Object.keys(ids).map(k=>[k,new Element()]))
 const document={getElementById:id=>fields[id],createElement:()=>new Element()}
 vm.runInNewContext(script,{Intl,document,location:{search:'?test'},console})
 assert.ok(fields.status.textContent.startsWith('PASS'))
 fields.clear.onclick()
 fields.run.click()
 assert.ok(fields.status.textContent.includes('Paste text'))
 fields.src.value='The bus leaves at noon.'
 fields.run.click()
 assert.equal(fields.dst.value,fields.src.value)
 assert.ok(fields.status.textContent.includes('unchanged'))
 fields.src.value='In today’s fast-paced world, technology plays a pivotal role in shaping the way we communicate.'
 fields.src.onkeydown({ctrlKey:true,key:'Enter',preventDefault(){}})
 assert.equal(fields.dst.value,'Technology strongly shapes how we communicate.')
 fields.src.value='Please do not hesitate to contact us if you have any questions.'
 fields.run.click()
 assert.equal(fields.run.disabled,false)
 assert.equal(fields.dst.value,'Please contact us if you have any questions.')
}
clickTest(Intl);clickTest({});clickTest({Segmenter:function(){throw Error('unavailable')}})
assert.equal(rewrite('We would like to inform you that the office will close at 6 PM.').output,'The office will close at 6 PM.')
assert.equal(rewrite('It is important to note that demand may fall.').output,'Demand may fall.')
assert.equal(rewrite('We do not plan to change the fee.').output,'We do not plan to change the fee.')
assert.equal(rewrite('The report was due on 12 May 2026.').output,'The report was due on 12 May 2026.')
assert.equal(rewrite('In conclusion, we utilize data in order to improve service.').output,'We use data to improve service.')
assert.equal(rewrite('We utilize the same tools.\n\nIn order to save time, we utilize templates.').output,'We use the same tools.\n\nTo save time, we use templates.')
console.log('51 assertions passed')


