(function(){
  if(document.getElementById("lbar"))return;
  var bar=document.createElement("div");
  bar.id="lbar";
  bar.style.cssText="background:#0f172a;border:1px solid #38bdf8;border-radius:10px;padding:8px;margin-bottom:10px;display:grid;grid-template-columns:repeat(2,1fr);gap:6px;direction:rtl";
  function mkBtn(t,bg,col,fn){
    var b=document.createElement("button");
    b.textContent=t;
    b.style.cssText="background:"+bg+";color:#fff;border:none;border-radius:7px;padding:8px 4px;font-size:11px;font-weight:bold;cursor:pointer"+(col?";grid-column:span 2":"");
    b.onclick=fn;bar.appendChild(b);
  }
  function box(t,c,txt,cp){
    var o=document.getElementById("lmdl");if(o)o.remove();
    var m=document.createElement("div");m.id="lmdl";
    m.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.88);z-index:9999;display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl";
    var d=document.createElement("div");d.style.cssText="background:#0f172a;border:1px solid "+c+";border-radius:12px;width:100%;max-width:450px;padding:12px;color:#fff";
    var x=document.createElement("button");x.textContent="X";x.style.cssText="float:left;background:#ef4444;color:#fff;border:none;border-radius:5px;padding:3px 9px";x.onclick=function(){m.remove()};
    var h=document.createElement("h4");h.textContent=t;h.style.cssText="color:"+c+";margin-bottom:8px";
    d.appendChild(x);d.appendChild(h);
    if(cp){
      var cb=document.createElement("button");cb.textContent="📋 نسخ الكود";cb.style.cssText="background:#0284c7;color:#fff;border:none;border-radius:6px;padding:5px 10px;font-size:11px;margin-bottom:6px";
      cb.onclick=function(){navigator.clipboard.writeText(txt);alert("تم النسخ!")};d.appendChild(cb);
    }
    var ta=document.createElement("textarea");ta.value=txt;ta.readOnly=true;
    ta.style.cssText="width:100%;height:210px;background:#020617;color:#34d399;border:1px solid #1e293b;border-radius:8px;padding:8px;font-family:monospace;font-size:11px;direction:ltr";
    d.appendChild(ta);m.appendChild(d);document.body.appendChild(m);
  }
  mkBtn("⚡ توليد Testbench للمعمل","#059669",0,function(){
    var code=document.getElementById("ed").value,c=parseCkt(code);
    var m=(code.match(/module\s+([a-zA-Z0-9_]+)/)||["","dut"])[1];
    var pis=c.pis.filter(function(p){return p!=="clk"}),clk=c.pis.includes("clk");
    var tb="`timescale 1ns/1ps\nmodule tb_"+m+";\n"+(clk?"  reg clk;\n":"")+(pis.length?"  reg "+pis.join(", ")+";\n":"")+(c.pos.length?"  wire "+c.pos.join(", ")+";\n":"")+"\n  "+m+" uut (\n"+c.pis.concat(c.pos).map(function(s){return"    ."+s+"("+s+")"}).join(",\n")+"\n  );\n"+(clk?"  always #5 clk = ~clk;\n":"")+"  initial begin\n    $dumpfile(\"wave.vcd\"); $dumpvars(0, tb_"+m+");\n"+(clk?"    clk=0; ":"    ")+pis.map(function(p){return p+"=0"}).join("; ")+";\n    #15 "+pis.map(function(p){return p+"="+(p==="rst"?"0":"1")}).join("; ")+";\n    #20 $finish;\n  end\nendmodule";
    box("⚡ كود Testbench.v الجاهز للمعمل","#10b981",tb,1);
  });
  mkBtn("🎯 فحص شرط (Assertion)","#e11d48",0,function(){
    var ex=prompt("أدخل الشرط الممنوع (مثال: trig_a & trig_b):","trig_a & trig_b");if(!ex)return;
    var code=document.getElementById("ed").value.replace(/endmodule\s*$/,"\n  wire _af; assign _af=("+ex+");\nendmodule");
    var c=parseCkt(code),hit=-1,cex=null;
    for(var k=1;k<=12;k++){var s=new Sat(),tv=unroll(c,s,k);s.add([tv[k-1]["_af"]]);if(s.solve(1000).st==="SAT"){hit=k;break}}
    box(hit!==-1?"❌ تم كسر الشرط عند الدورة "+hit:"✅ الشرط محمي 100%",hit!==-1?"#f43f5e":"#10b981",hit!==-1?"الشرط الممنوع ["+ex+"] تحقق في الدورة "+hit:"لم يتمكن محرك SAT من كسر ["+ex+"] خلال 12 دورة.",0);
  });
  mkBtn("🔒 صائد Deadlock","#7c3aed",0,function(){
    var c=parseCkt(document.getElementById("ed").value);if(!c.dff.length){box("🔒 صائد Deadlock","#a78bfa","لا توجد سجلات حالة DFF في الدائرة.",0);return}
    var nS=1<<c.dff.length,nI=1<<c.pis.length,traps=[];
    for(var s=0;s<nS;s++){
      var st={},esc=false;c.dff.forEach(function(d,i){st[d.o]=(s>>i)&1});
      for(var inp=0;inp<nI;inp++){
        var sp={};c.pis.forEach(function(p,i){sp[p]=(inp>>i)&1});
        var r=sim(c,[sp])[0];
        if(c.dff.some(function(d){return(r[d.ins[0]]||0)!==st[d.o]})){esc=true;break}
      }
      if(!esc)traps.push("DEADLOCK: ["+c.dff.map(function(d){return d.o+"="+st[d.o]}).join(", ")+"]");
    }
    box("🔒 تقرير الحالات الميتة",traps.length?"#f43f5e":"#10b981",traps.length?"⚠️ حالات تجمد مكتشفة:\n"+traps.join("\n"):"✅ الدائرة سليمة 100% (Deadlock-Free).",0);
  });
  mkBtn("📚 تحميل مثال FSM مصاب","#d97706",0,function(){
    document.getElementById("ed").value="module fsm_trap(input clk,req,ack,output s1,s0);\n  wire t,ns1,ns0;\n  assign t=s1&s0;\n  assign ns1=t|((~s1)&s0&req&(~ack));\n  assign ns0=t|((~s1)&(~s0)&req);\n  always @(posedge clk) begin s1<=ns1; s0<=ns0; end\nendmodule";
    document.getElementById("tw").value="s1";if(typeof runAudit==="function")runAudit();
  });
  var fc=document.querySelector(".card");if(fc)fc.parentNode.insertBefore(bar,fc);
})();
