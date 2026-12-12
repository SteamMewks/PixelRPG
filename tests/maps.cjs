const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(fs.readdirSync('.').find(x=>x.endsWith('.html')),'utf8');
const scope={};
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],scope);
for(const method of ['bsp','field','cave','labyrinth','dendrite']){
 let fallback=0;
 const start=Date.now();
 for(let seed=1;seed<=Number(process.argv[2]||32);seed++){
  const w=scope.MazeEngine.generate({method,seed}),a=w.entrance,b=w.stairs;
  if(!w.findPath(a.x,a.y,b.x,b.y)?.length)throw Error(method+seed);
  if(w.fallbackCount)fallback++;
 }
 console.log(method,fallback,Date.now()-start);
}
