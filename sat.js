<script>
function $(id){return document.getElementById(id)}
function Sat(){this.n=0;this.cl=new Array()}
Sat.prototype.v=function(){return++this.n};
Sat.prototype.add=function(l){var s=new Set(l),a=Array.from(s);for(var i=0;i<a.length;i++)if(s.has(-a[i]))return;this.cl.push(a)};
Sat.prototype.and=function(a,b,o){this.add([-a,-b,o]);this.add([a,-o]);this.add([b,-o])};
Sat.prototype.or=function(a,b,o){this.add([a,b,-o]);this.add([-a,o]);this.add([-b,o])};
Sat.prototype.not=function(a,o){this.add([-a,-o]);this.add([a,o])};
Sat.prototype.xor=function(a,b,o){this.add([-a,-b,-o]);this.add([a,b,-o]);this.add([a,-b,o]);this.add([-a,b,o])};
Sat.prototype.solve=function(ms){ms=ms||2000;for(var k=0;k<this.cl.length;k++)if(!this.cl[k].length)return{st:'UNSAT'};var t0=performance.now(),N=this.n,C=this.cl;
function up(a){var cur=new Int8Array(a),ch=true;while(ch){if(performance.now()-t0>ms)return{st:'TO'};ch=false;for(var i=0;i<C.length;i++){var c=C[i],u=0,cnt=0,ok=false;for(var j=0;j<c.length;j++){var l=c[j],v=cur[Math.abs(l)];if(v!==0){if((l>0&&v===1)||(l<0&&v===-1)){ok=true;break}}else{u=l;cnt++;if(cnt>1)break}}if(ok)continue;if(cnt===0)return{st:'UNSAT'};if(cnt===1){cur[Math.abs(u)]=u>0?1:-1;ch=true}}}return{st:'OK',cur:cur}}
function dp(a){if(performance.now()-t0>ms)return{st:'TO'};var r=up(a);if(r.st!=='OK')return{st:r.st};var bv=0;for(var v=N;v>=1;v--)if(r.cur[v]===0){bv=v;break}if(bv===0){var m={};for(var v2=1;v2<=N;v2++)m[v2]=(r.cur[v2]===1);return{st:'SAT',m:m}}var vals=[1,-1];for(var vi=0;vi<2;vi++){var nx=new Int8Array(r.cur);nx[bv]=vals[vi];var d=dp(nx);if(d.st==='SAT'||d.st==='TO')return d}return{st:'UNSAT'}}return dp(new Int8Array(N+1))};

function Ckt(){this.pis=new Array();this.pos=new Array();this.g={};this.w=new Set();this.dff=new Array();this.ord=new Array();this.aid=0}
Ckt.prototype.pi=function(x){if(!this.pis.includes(x)){this.pis.push(x);this.w.add(x)}};
Ckt.prototype.po=function(x){if(!this.pos.includes(x)){this.pos.push(x);this.w.add(x)}};
Ckt.prototype.gate=function(t,ins,o){if(this.g[o])return o;var n={t:t.toUpperCase(),ins:Array.from(ins),o:o};this.g[o]=n;this.w.add(o);var sf=this;ins.forEach(function(i){sf.w.add(i)});if(n.t==='DFF')this.dff.push(n);return o};
Ckt.prototype.aux=function(){return'aux'+(++this.aid)};
Ckt.prototype.expr=function(s){s=s.trim();while(s.startsWith('(')&&s.endsWith(')')){var d=0,ok=true;for(var i=0;i<s.length;i++){if(s[i]==='(')d++;else if(s[i]===')')d--;if(d===0&&i<s.length-1){ok=false;break}}if(ok)s=s.slice(1,-1).trim();else break}
var ops=[['|','OR'],['^','XOR'],['&','AND']];for(var k=0;k<ops.length;k++){var op=ops[k][0],gt=ops[k][1],d2=0,p=new Array(),l=0;for(var j=0;j<s.length;j++){if(s[j]==='(')d2++;else if(s[j]===')')d2--;else if(d2===0&&s[j]===op){p.push(s.slice(l,j));l=j+1}}if(p.length>0){p.push(s.slice(l));var sf=this;return this.gate(gt,p.map(function(x){return sf.expr(x)}),this.aux())}}
if(s.startsWith('~')||s.startsWith('!'))return this.gate('NOT',[this.expr(s.slice(1))],this.aux());if(s==="1'b0"||s==='0')return this.gate('C0',new Array(),this.aux());if(s==="1'b1"||s==='1')return this.gate('C1',new Array(),this.aux());return s};
Ckt.prototype.comp=function(){var sf=this;this.w.forEach(function(x){if(!sf.pis.includes(x)&&!sf.g[x])sf.pi(x)});var cb=Object.values(this.g).filter(function(x){return x.t!=='DFF'}),deg={},adj={};cb.forEach(function(x){deg[x.o]=0;x.ins.forEach(function(i){if(sf.g[i]&&sf.g[i].t!=='DFF'){deg[x.o]++;(adj[i]=adj[i]||new Array()).push(x.o)}})});var q=Object.keys(deg).filter(function(k){return deg[k]===0});while(q.length>0){var cur=q.shift();this.ord.push(this.g[cur]);(adj[cur]||new Array()).forEach(function(nxt){if(--deg[nxt]===0)q.push(nxt)})}if(this.ord.length!==cb.length)throw new Error('Loop')};
Ckt.prototype.coi=function(ts){var v=new Set(ts),q=Array.from(ts);while(q.length>0){var x=q.shift(),g=this.g[x];if(g)g.ins.forEach(function(i){if(!v.has(i)){v.add(i);q.push(i)}})}return v};
Ckt.prototype.crit=function(){var d={};this.w.forEach(function(x){d[x]=0});this.ord.forEach(function(g){var m=0;g.ins.forEach(function(i){if(d[i]>m)m=d[i]});d[g.o]=m+1});return Math.max(0,Math.max.apply(null,Object.values(d)))};
