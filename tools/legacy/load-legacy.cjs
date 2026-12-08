const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function load(root, html='index.html'){
  const c={console,setTimeout,clearTimeout};c.window=c;c.global=c;
  // minimal DOM shims so app.js doesn't crash
  c.document={readyState:'loading',addEventListener(){},getElementById(){return null},querySelector(){return null},querySelectorAll(){return []},createElement(){return {style:{},setAttribute(){},appendChild(){},addEventListener(){}}}};
  c.addEventListener=()=>{};c.location={hash:'',pathname:'/'};c.navigator={};c.history={replaceState(){},pushState(){}};
  const mem={};c.localStorage={getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>{delete mem[k]},clear:()=>{throw new Error('clear forbidden')},key:i=>Object.keys(mem)[i],get length(){return Object.keys(mem).length}};
  vm.createContext(c);
  const errs=[];
  for(const m of fs.readFileSync(path.join(root,html),'utf8').matchAll(/<script src="([^"]+)"/g)){
    try{vm.runInContext(fs.readFileSync(path.join(root,m[1]),'utf8'),c,{filename:m[1]});}catch(e){errs.push(m[1]+': '+e.message)}
  }
  return {CPW:c.CPW,errs,mem};
}
module.exports={load};
