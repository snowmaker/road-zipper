// Optional: bundle web/ into a compact static build in dist/.
// web/ already runs as-is (native ES modules, no build step); this just
// produces the smaller single-script version that is deployed.
// Usage: bun scripts/build.ts   (requires Bun, https://bun.sh)
import {readFileSync,writeFileSync,readdirSync,mkdirSync,rmSync} from 'node:fs'
import {resolve,join,dirname} from 'node:path'
import {strict as assert} from 'node:assert'
const root=resolve('web'),dest=resolve('dist')
const read=path=>readFileSync(join(root,path),'utf8')
const plugins=[{name:'Vendored Three',setup(build){
 build.onResolve({filter:/^three$/},()=>({path:join(root,'vendor/three.module.min.js')}))
 build.onResolve({filter:/^three\/addons\//},args=>({path:join(root,'vendor',args.path.slice(6))}))
}}]
const result=await Bun.build({entrypoints:[root+'/js/boot.js'],target:'browser',format:'esm',
 splitting:false,minify:{whitespace:true,syntax:true,identifiers:false},sourcemap:'none',plugins})
if(!result.success){console.error(result.logs);process.exit(1)}
assert.equal(result.outputs.length,1)
const script=await result.outputs[0].text()
assert.ok(!/import\s*\(/.test(script),'External dynamic import')
const page=read('index.html')
 .replace(/ *<script type="importmap">.*?<\/script>\s*\n/,'')
 .replace(/\.\/js\/(?:boot|main)\.js/g,'./js/zipper.js')
 .replace(/ *<link rel="stylesheet" href="\.\/(?:studio|phone)\.css">\s*\n/g,'')
assert.ok(!page.includes('importmap')&&!page.includes('boot.js'))
const css=read('style.css')+'\n'+read('studio.css')+'\n'+read('phone.css')
rmSync(dest,{recursive:true,force:true})
let count=0
function add(file,bytes){
 const output=resolve(dest,file)
 assert.ok(output.startsWith(dest+'/'))
 mkdirSync(dirname(output),{recursive:true})
 writeFileSync(output,bytes);count++
}
add('index.html',page)
add('check.html',read('check.html'))
add('js/frame-sample.js',read('js/frame-sample.js'))
add('js/zipper.js',script)
add('style.css',css)
add('CREDITS.md',readFileSync('CREDITS.md'))
add('vendor/THREE-LICENSE.txt',read('vendor/THREE-LICENSE.txt'))
function collect(dir){
 for(const item of readdirSync(join(root,dir),{withFileTypes:true})){
   const name=join(dir,item.name)
   if(item.isDirectory())collect(name)
   else if(item.isFile()&&!item.name.startsWith('.'))add(name,readFileSync(join(root,name)))
 }
}
collect('assets')
console.log('dist/:',count,'files')
