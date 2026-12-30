import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const code=read("activites.html").split("<script>")[1].split("</script>")[0];
new vm.Script(code);
class Element {
  value=""; dataset={}; options=[]; children=[];
  add(x){this.options.push(x)}
  replaceChildren(){this.children=[];this.value=""}
  append(...items){this.children.push(...items);if(!this.value)this.value=items[0]?.value||""}
  setAttribute(){} addEventListener(){}
}
const data=[{id:"t",projectId:"tabaski",status:"realisee"},{id:"r",projectId:"ramadan",status:"planifiee"},{id:"other"}];
for(const [project,expected] of [["ramadan",["r"]],["tabaski",["t"]],["/",[]],["",["t","r","other"]]]){
  test("Feuille et compteurs : "+(project||"tous"),()=>{
    const nodes={},document={getElementById:id=>nodes[id]??=new Element(),createElement:()=>new Element()};
    document.getElementById("projectFilter").value=project;
    document.getElementById("selectedActivity").value="other";
    vm.runInNewContext(code.slice(0,code.indexOf('$("periodFilter").onchange'))+
      code.slice(code.indexOf("let assignmentRead="),code.indexOf("\n}",code.indexOf("function resetAssignmentPicker"))+2)+"\n"+
      code.slice(code.indexOf("function campaignActivities"),code.indexOf("async function load("))+
      code.split("\n").find(x=>x.startsWith("function renderActivityDistribution"))+
      "\nactivities=data;render()",{document,data,Option:Element});
    assert.deepEqual(nodes.selectedActivity.children.map(x=>x.value),expected);
    assert.equal(nodes.statActivities.textContent,expected.length);
    assert.equal(nodes.rows.children.length,expected.length);
  });
}
test("Nour : accès visibles uniquement, puis déconnexion",()=>{
  const office=read("lib/wat-nour-office.mjs"),nav=new Element();
  const panels=Object.fromEntries("teaching sessionRegister attendance history directory intake review consentCapture consentVerify".split(" ").map(id=>[id,{id,hidden:id!=="attendance",querySelector:()=>({dataset:{copy:id}})}]));
  const paint=vm.runInNewContext(office.slice(office.indexOf("function officeLinks"),office.indexOf("\n  }",office.indexOf("function officeLinks"))+4)+";officeLinks",
    {...panels,translate:k=>k,document:{getElementById:()=>nav,createElement:()=>new Element()}});
  paint();assert.deepEqual(nav.children.map(a=>a.href),["#attendance"]);
  panels.attendance.hidden=true;paint();assert.equal(nav.children.length,0);
});
for(const [hash,expected] of [["#projet=ramadan","r"],["#projet=tabaski","t"],["#projet=inconnu",""]]){
  test("Projet avant première lecture de présence "+hash,async()=>{
    const nodes={},document={getElementById:id=>nodes[id]??=new Element(),createElement:()=>new Element()};
    const staff={uid:"test"};
    const tables={activities:data,projects:[{id:"tabaski"},{id:"ramadan"}]};
    const WATFirebase={db:{collection:key=>({get:async()=>({docs:tables[key].map(row=>({id:row.id,data:()=>row}))})})}};
    const context={document,staff,WATFirebase,Option:Element,location:{hash},read:[]};
    await vm.runInNewContext(code.slice(0,code.indexOf('$("periodFilter").onchange'))+
      code.slice(code.indexOf("let assignmentRead="),code.indexOf("\n}",code.indexOf("function resetAssignmentPicker"))+2)+"\n"+
      code.slice(code.indexOf("function campaignActivities"),code.indexOf("function filteredAttendance"))+
      code.split("\n").find(x=>x.startsWith("function renderActivityDistribution"))+
      `\nfunction isCurrentStaffSession(){return true}
      function loadAttendance(){read.push($("selectedActivity").value)}
      user=staff;canFilterProject=canAttendanceRead=true;load(0,true)`,context);
    assert.deepEqual(context.read,[expected]);
    assert.equal(nodes.projectId.value,"");
  });
}
