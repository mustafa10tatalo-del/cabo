// Cabo Online – Server ohne Abhängigkeiten. Start: node server.js
const http=require('http'),fs=require('fs'),path=require('path');
const PORT=process.env.PORT||3000, rooms={}; // code -> {data, clients:Set}
const room=c=>rooms[c]||(rooms[c]={data:null,clients:new Set(),t:Date.now()});
const push=r=>r.clients.forEach(res=>res.write('data: '+JSON.stringify(r.data)+'\n\n'));
setInterval(()=>{for(const c in rooms)if(Date.now()-rooms[c].t>6*3600e3&&!rooms[c].clients.size)delete rooms[c]},600e3);
http.createServer((req,res)=>{
  const u=new URL(req.url,'http://x'),code=(u.searchParams.get('code')||'').toUpperCase().slice(0,8);
  if(req.method==='GET'&&u.pathname==='/api/get'){const r=rooms[code];res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({exists:!!(r&&r.data),data:r&&r.data}))}
  if(req.method==='GET'&&u.pathname==='/api/stream'){
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache',Connection:'keep-alive'});
    const r=room(code);r.clients.add(res);if(r.data)res.write('data: '+JSON.stringify(r.data)+'\n\n');
    const ka=setInterval(()=>res.write(': ping\n\n'),20000);
    return req.on('close',()=>{r.clients.delete(res);clearInterval(ka)})}
  if(req.method==='POST'&&(u.pathname==='/api/set'||u.pathname==='/api/update')){
    let b='';req.on('data',d=>{b+=d;if(b.length>2e6)req.destroy()});
    return req.on('end',()=>{try{const {code:c,data}=JSON.parse(b),k=String(c).toUpperCase().slice(0,8),r=room(k);
      r.data=u.pathname==='/api/set'?data:{...(r.data||{}),...data};r.t=Date.now();push(r);
      res.setHeader('Content-Type','application/json');res.end('{"ok":true}')}catch(e){res.statusCode=400;res.end('{}')}})}
  const f=path.join(__dirname,'public','index.html');
  res.setHeader('Content-Type','text/html; charset=utf-8');fs.createReadStream(f).pipe(res);
}).listen(PORT,()=>console.log('Cabo läuft auf http://localhost:'+PORT));
