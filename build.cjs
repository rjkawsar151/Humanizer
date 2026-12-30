const fs=require('node:fs')
const read=n=>fs.readFileSync(n,'utf8').replace(/\r/g,'')
const head=read('start').split('<script>')[0]
const script="(function(){\n'use strict'\n"+read('core.js')+'\n'+read('end').split('</script>')[0]+'\n})();'
fs.writeFileSync('editor.js',script)
fs.writeFileSync('index.html',head+'<script src="./editor.js?v=2"></script></html>')
fs.writeFileSync('Linework.html',head+'<script>'+script+'</script></html>')
