(() => {
  "use strict";
  let generation=0, unsubscribe;
  const $=id=>document.getElementById(id);
  const server={source:"server"};
  const ui=(fr,en,ar)=>({fr,en,ar})[document.documentElement.lang]||fr;
  function el(parent,tag,text=""){
    const item=document.createElement(tag);
    item.textContent=text;parent.append(item);return item;
  }
  function clear(){
    generation++;
    unsubscribe?.();unsubscribe=null;
    for(const id of ["pilotage","suivi"]){const node=$(id);if(node){node.hidden=true;node.replaceChildren()}}
  }
  function start(root,user,scopes){
    clear();
    const n=generation;
    const current=()=>n===generation&&window.WATFirebase.auth.currentUser?.uid===user.uid;
    const access=WATFirebase.db.collection("staffAccess").doc(user.uid);
    const active=s=>s.exists&&s.data().active===true&&scopes.every(k=>s.data().scopes?.includes(k));
    const stop=()=>{if(n===generation)clear()};
    unsubscribe=access.onSnapshot({includeMetadataChanges:true},s=>{
      if(!current()||!active(s)||s.metadata.hasPendingWrites)stop();
    },stop);
    root.hidden=false;root.style.cssText="background:white;color:#103047;padding:1rem;border-radius:14px;margin-block:1rem;overflow-wrap:anywhere";
    return {current,verify:async()=>{
      if(!current())return false;
      const grant=await access.get(server);
      if(!current()||!active(grant)||grant.metadata.fromCache||grant.metadata.hasPendingWrites){stop();return false}
      return true;
    }};
  }
  const allowed=(scopes,k)=>scopes.includes(k+".read")||scopes.includes(k+".manage");
  async function read(q){
    const snap=await q.limit(201).get(server);
    if(snap.metadata.fromCache||snap.metadata.hasPendingWrites||snap.size>200)throw Error("incomplete");
    return snap.docs.map(d=>({...d.data(),id:d.id}));
  }
  const missing=()=>ui("Indisponible ou plus de 200 lignes. Aucun total partiel.","Unavailable or over 200 records. No partial total.","غير متاح أو أكثر من ٢٠٠ سجل. لا إجمالي جزئي.");
  function balance(entries,statements,year){
    const rows=entries.filter(t=>t.status==="validee"&&String(t.date).startsWith(year+"-"));
    if(!rows.every(t=>["recette","depense"].includes(t.type)&&Number.isSafeInteger(t.amount)&&t.amount>0&&t.amount<=1e12&&
      /^\d{4}-\d{2}-\d{2}$/.test(t.date)&&["especes","mobile_money","virement","cheque","nature"].includes(t.paymentMethod)&&
      (t.paymentMethod!=="nature"||t.type==="recette")))throw Error();
    const sum=filter=>rows.filter(filter).reduce((a,t)=>a+t.amount,0);
    const latest=new Map();
    for(const r of statements??[]){
      if(r.status!=="validee"||!r.accountId||!Number.isSafeInteger(r.difference)||!/^\d{4}-\d\d-\d\d$/.test(r.date))continue;
      const old=latest.get(r.accountId);
      if(!old||old.date<r.date||(old.date===r.date&&old.id<r.id))latest.set(r.accountId,r);
    }
    const cash=rows.filter(t=>t.paymentMethod!=="nature");
    return {income:sum(t=>t.type==="recette"&&t.paymentMethod!=="nature"),kind:sum(t=>t.paymentMethod==="nature"),
      expenses:sum(t=>t.type==="depense"),missing:rows.filter(t=>!String(t.evidenceRef??"").trim()).length,
      unmatched:statements?cash.filter(t=>!(latest.get(t.accountId)?.date>=t.date)).length:null,
      gaps:statements?new Set(cash.filter(t=>latest.get(t.accountId)?.date>=t.date&&latest.get(t.accountId).difference!==0).map(t=>t.accountId)).size:null};
  }
  function indicators(view,data,year){
    const line=(label,...values)=>el(view,"p",label+" · "+values.join(" / "));
    if("financeTransactions" in data){
      el(view,"h3",ui("Finance","Finance","المالية")+" · "+year);
      try{
        const b=balance(data.financeTransactions,data.financeReconciliations,year);
        line(ui("Encaissements / dépenses / flux net (FCFA)","Receipts / expenses / net flow (XOF)","المقبوضات / النفقات / الصافي"),b.income,b.expenses,b.income-b.expenses);
        line(ui("Apports en nature (FCFA)","In-kind contributions (XOF)","مساهمات عينية"),b.kind);
        line(ui("Écritures validées sans référence de pièce","Approved entries without evidence reference","قيود معتمدة بلا مرجع"),b.missing);
        if(b.unmatched===null)el(view,"p",missing());
        else line(ui("Écritures sans rapprochement ultérieur du compte / comptes avec écart","Entries without subsequent account reconciliation / accounts with discrepancies","قيود بلا مطابقة لاحقة للحساب / حسابات بها فروقات"),b.unmatched,b.gaps);
      }catch{el(view,"p",missing())}
    }
    if("financeBudgets" in data){
      const budgets=data.financeBudgets?.filter(b=>b.year===Number(year)&&b.status==="actif");
      line(ui("Budgets actifs","Active budgets","الميزانيات النشطة")+" "+year,budgets?.length??missing());
      el(view,"a",ui("Examiner les pièces et budgets","Review evidence and budgets","مراجعة المستندات والميزانيات")).href="finance.html";
    }
    if("volunteers" in data){
      el(view,"h3","Club Khuddam");
      const {volunteers,volunteerApplications:apps,attendance}=data;
      if(volunteers&&apps){
        const active=new Set(volunteers.filter(v=>v.status==="actif").map(v=>v.id));
        const admitted=apps.filter(a=>a.status==="acceptee");
        line(ui("En attente / admis / admis sans fiche active","Pending / admitted / admitted without active record","قيد الانتظار / المقبولون / المقبولون دون ملف نشط"),
          apps.filter(a=>a.status==="en_attente").length,admitted.length,admitted.filter(a=>!active.has(a.id)).length);
        if(attendance){
          const present=new Set(attendance.filter(a=>a.participantType==="benevole"&&a.status==="present"&&active.has(a.participantRef)).map(a=>a.participantRef));
          line(ui("Actifs / actifs avec présence enregistrée, toutes périodes","Active / active with attendance, all periods","النشطون / النشطون بحضور مسجل لكل الفترات"),active.size,present.size);
        }else if("attendance" in data)el(view,"p",missing());
      }else el(view,"p",missing());
      el(view,"a",ui("Examiner les candidatures","Review applications","مراجعة الطلبات")).href="club-khuddam.html";
    }
  }
  function open(user,staff){
    const root=$("pilotage"),scopes=staff.scopes||[];
    if(!root||!Array.isArray(scopes))return;
    const names=[];
    if(allowed(scopes,"projects"))names.push("projects");
    const finance=allowed(scopes,"finance")||scopes.includes("finance.validate")||scopes.includes("finance.control.read");
    if(finance)names.push("financeTransactions","financeReconciliations");
    if(finance||scopes.includes("finance.budgets.manage"))names.push("financeBudgets");
    if(allowed(scopes,"volunteers")){
      names.push("volunteers","volunteerApplications");
      if(allowed(scopes,"attendance"))names.push("attendance");
    }
    if(!names.length)return;
    const {current,verify}=start(root,user,scopes);
    el(root,"h2",ui("Indicateurs des registres","Register indicators","مؤشرات السجلات"));
    const year=el(root,"input");year.type="number";year.min="2020";year.max="2100";year.required=true;
    year.value=new Intl.DateTimeFormat("en",{timeZone:"Africa/Porto-Novo",year:"numeric"}).format(new Date());
    year.setAttribute("aria-label",ui("Exercice financier","Financial year","السنة المالية"));
    year.hidden=!names.includes("financeBudgets");
    const load=el(root,"button",ui("Actualiser le portefeuille","Refresh portfolio","تحديث المحفظة"));
    const view=el(root,"div");view.setAttribute("aria-live","polite");
    year.oninput=()=>view.replaceChildren();
    load.onclick=async()=>{
      if(load.disabled||!current())return;
      if(!year.hidden&&!year.reportValidity())return;
      load.disabled=year.disabled=true;view.replaceChildren();
      try{
        if(!await verify())return;
        const data=Object.fromEntries(await Promise.all(names.map(async name=>[name,await read(WATFirebase.db.collection(name)).catch(()=>null)])));
        if(!await verify())return;
        indicators(view,data,String(year.valueAsNumber));
        if(!("projects" in data))return;
        const projects=data.projects;
        if(!projects){el(view,"p",missing());return}
        const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Africa/Porto-Novo"}).format(new Date());
        const overdue=p=>p.endDate&&p.endDate<today&&p.status!=="termine";
        el(view,"p",ui("Projets · en cours · échéance dépassée","Projects · active · overdue","المشاريع · قيد التنفيذ · متأخرة")+" — "+
          [projects.length,projects.filter(p=>p.status==="en_cours").length,projects.filter(overdue).length].join(" / "));
        const list=el(view,"ul");
        for(const p of projects.sort((a,b)=>(a.endDate||"9999").localeCompare(b.endDate||"9999"))){
          const item=el(list,"li");
          el(item,"a",p.code+" · "+p.name).href="projets.html#fiche="+encodeURIComponent(p.id);
          if(seasonal(p))campaignSummary(item,p,verify);
          el(item,"span"," — "+(p.endDate||"—")+(overdue(p)?ui(" · À examiner"," · Review"," · للمراجعة"):""));
        }
      }catch{if(current())view.textContent=missing()}finally{load.disabled=year.disabled=false}
    };
  }

  const seasonal=p=>/ramadan|ramadhan|tabaski|a[dïi]+ha|رمضان|الأضحى/i.test([p.name,p.code].join(" "));
  const fingerprint=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
  const campaignEntry=s=>/^DOSSIER-[A-F0-9]{20}$/.test(s.code)&&/^SHA256 [a-f0-9]{64}$/.test(s.source)&&s.target===1&&[0,1].includes(s.actual);
  function findings(steps){
    const latest=new Map();
    for(const s of steps){
      if(!campaignEntry(s))continue;
      if(!latest.has(s.code)||latest.get(s.code).date<s.date)latest.set(s.code,s);
    }
    const terrain=steps.filter(s=>/^TERRAIN-[A-F0-9]{22}$/.test(s.code)&&/^SHA256 [0-9a-f]{64}$/.test(s.source)&&s.code.slice(8)===s.source.slice(7,29).toUpperCase());
    const distinct=new Map(terrain.sort((a,b)=>a.date.localeCompare(b.date)).map(s=>[s.code,s]));
    const note=distinct.size?" · "+ui("Constats terrain / à examiner","Field reports / to review","محاضر ميدانية / للمراجعة")+" "+distinct.size+" / "+[...distinct.values()].filter(s=>s.risk||s.actual!==1).length:"";
    const issues=[...latest.values()].filter(s=>s.actual===0||s.risk).length;
    const tracked=gapReviews(steps);
    const documented=tracked.filter(g=>g.documented).length;
    const detail=tracked.length?" · "+ui("Clôtures déclarées avec empreinte unique / écarts à examiner","Declared closures with unique digest / discrepancies to review","إغلاق معلن ببصمة فريدة / فروقات للمراجعة")+" "+documented+" / "+(tracked.length-documented):"";
    return ui("Dossiers déclarés / avec écarts au dernier constat, toutes périodes","Reported files / with discrepancies at last review, all dates","الملفات المسجلة / ذات الفروقات في آخر مراجعة لكل الفترات")+" · "+latest.size+" / "+issues+note+detail+(tracked.length?" · "+ui("Avis distincts à vérifier, sans visa","Separate opinions pending verification, not approvals","آراء مستقلة بانتظار التحقق دون اعتماد")+" "+tracked.filter(g=>currentReview(steps,g)).length:"");
  }
  function gapFollowups(steps){
    const newest=list=>list.reduce((m,s)=>!m.has(s.code)||m.get(s.code).date<s.date?m.set(s.code,s):m,new Map());
    const follow=newest(steps.filter(s=>/^SUIVI-[A-F0-9]{20}$/.test(s.code)));
    return [...newest(steps.filter(campaignEntry)).values()].filter(s=>s.actual===0||s.risk).map(lot=>{
      const code="SUIVI-"+lot.code.slice(8),entry=follow.get(code);
      const valid=entry&&entry.target===1&&[0,1].includes(entry.actual)&&entry.source===lot.source&&entry.date>=lot.date&&!!entry.response?.trim();
      return {code,lot,action:valid?entry.response:"",state:!valid?"unassigned":entry.actual===1?"closed":"open"};
    });
  }
  function proofKey(lot,entry){
    return [lot.code,lot.date,lot.source,entry.code,entry.date].join(" / ");
  }
  function gapEvidence(steps){
    const proofs=steps.filter(s=>/^PREUVE-[A-F0-9]{20}$/.test(s.code)&&/^SHA256 [a-f0-9]{64}$/.test(s.source));
    return gapFollowups(steps).map(g=>{
      const history=steps.filter(s=>s.code===g.code&&s.source===g.lot.source&&s.date>=g.lot.date&&s.target===1&&
        [0,1].includes(s.actual)&&s.response?.trim()).sort((a,b)=>b.date.localeCompare(a.date));
      const entry=history[0],code="PREUVE-"+g.code.slice(6);
      const linked=entry?proofs.filter(p=>p.code===code&&p.target===1&&p.actual===1&&p.date>=entry.date&&
        p.objective===proofKey(g.lot,entry)&&p.source!==g.lot.source&&p.response?.trim()):[];
      const unique=linked.filter(p=>proofs.filter(s=>s.source===p.source).length===1);
      return {...g,history,entry,proofCode:code,linked,unique,documented:g.state==="closed"&&unique.length>0};
    });
  }
  function gapReviews(steps){
    return gapEvidence(steps).map(g=>{
      const code="AVIS-"+g.lot.code.slice(8);
      const cases=g.documented?g.unique.map(proof=>{
        const objective=proofKey(g.lot,g.entry)+" / "+proof.date+" / "+proof.source;
        const history=steps.filter(s=>s.code===code&&steps.filter(x=>x.code.startsWith("AVIS-")&&x.source===s.source).length===1&&s.objective===objective&&s.date>=proof.date&&
          s.target===1&&[0,1].includes(s.actual)&&s.response?.trim()&&/^REF [A-Z0-9_-]{2,80}$/.test(s.source)&&
          s.createdBy&&[proof,g.lot,...g.history].every(x=>x.createdBy&&x.createdBy!==s.createdBy))
          .sort((a,b)=>b.date.localeCompare(a.date));
        return {proof,objective,history};
      }):[];
      return {...g,codeReview:code,cases};
    });
  }
  function currentReview(steps,g){
    const latest=code=>steps.filter(s=>s.code===code).sort((a,b)=>b.date.localeCompare(a.date))[0];
    const proof=latest(g.proofCode),review=latest(g.codeReview);
    const item=g.cases.find(c=>c.proof===proof&&c.history[0]===review);
    if(!review||!item||latest(g.lot.code)!==g.lot||latest(g.code)!==g.entry)return null;
    return {proof,review};
  }
  function reviewRequest(projectId,g,current){
    const id=s=>s.date+"_"+s.code;
    return {projectId,lotId:id(g.lot),replyId:id(g.entry),proofId:id(current.proof),reviewId:id(current.review)};
  }
  function followupPanel(parent,steps,record,verify,p){
    const gaps=gapReviews(steps);
    if(!gaps.length)return;
    const panel=el(parent,"details");panel.dataset.gapFollowup="";
    const pending=gaps.filter(g=>!g.documented).length;
    el(panel,"summary",ui("Suivi des écarts par lot · à traiter","Lot discrepancy follow-up · pending","متابعة فروقات الدفعات · قيد المعالجة")+" "+pending+" / "+gaps.length);
    const labels={unassigned:ui("Sans responsable","No owner","دون مسؤول"),open:ui("En cours","In progress","قيد المعالجة"),closed:ui("Clôture déclarée","Declared closed","إغلاق معلن")};
    el(panel,"p",ui("Responsabilité déclarée, mandat terrain non vérifié. Le droit de saisie du rédacteur ne vaut pas visa. Seule l’empreinte est inscrite.","Declared role, field mandate unverified. Recording authority does not imply approval. Only the file digest is recorded.","المهمة مصرح بها دون التحقق من التفويض الميداني. صلاحية التسجيل ليست اعتماداً. تُحفظ البصمة فقط."));
    for(const gap of gaps){
      const box=el(panel,"details");
      el(box,"summary",gap.lot.code+" · "+labels[gap.state]+" · "+gap.lot.date);
      el(box,"p",gap.lot.risk||gap.lot.objective);
      for(const h of gap.history)el(box,"p",h.date+" · "+labels[h.actual?"closed":"open"]+" · "+h.response);
      for(const p of gap.linked)el(box,"p",p.date+" · "+p.response+" · "+p.source+(gap.unique.includes(p)?"":" · "+ui("Empreinte répétée","Repeated digest","بصمة متكررة"))).style.overflowWrap="anywhere";
      const selected=currentReview(steps,gap);
      if(selected){
        const avis=selected.review;
        el(box,"p",ui("Dernier avis applicable au dossier","Latest opinion for this file","آخر رأي للملف")+" · "+avis.source+" · "+avis.date+" · "+
          (avis.actual?ui("Proposition en attente de contrôle","Proposal awaiting review","اقتراح قيد المراجعة"):ui("À reprendre","Revise","للمراجعة")));
        if(avis.actual){
          const exportButton=el(box,"button",ui("Exporter la demande de vérification","Export verification request","تصدير طلب التحقق"));
          exportButton.type="button";
          exportButton.onclick=async()=>{
            try{
              if(!box.isConnected||!await verify()||!box.isConnected)return;
              const fresh=await read(WATFirebase.db.collection("projects").doc(p.id).collection("milestones"));
              const g=gapReviews(fresh).find(row=>row.lot.code===gap.lot.code),pair=g&&currentReview(fresh,g);
              const payload=JSON.stringify(reviewRequest(p.id,gap,selected));
              if(!pair||JSON.stringify(reviewRequest(p.id,g,pair))!==payload||!await verify()||!box.isConnected)throw Error();
              const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([payload],{type:"application/json"}));
              a.download=gap.lot.code+"-verification.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
            }catch{if(box.isConnected)el(box,"p",ui("Actualisez le dossier.","Refresh the file.","حدّث الملف."))}
          };
        }
      }else if(steps.some(r=>r.code===gap.codeReview))el(box,"p",ui("Avis antérieur ou incompatible. Nouvel examen requis.","Older or incompatible opinion. Review again.","رأي سابق أو غير متوافق. أعد المراجعة."));
      for(const c of gap.cases){
        el(box,"p",ui("Justificatif du ","Evidence dated ","مستند بتاريخ ")+c.proof.date+" · "+ui("Décision institutionnelle non vérifiée","Institutional decision not verified","القرار المؤسسي غير متحقق منه"));
        for(const h of c.history)el(box,"p",h.date+" · "+h.source+" · "+(h.actual?ui("Régularisation proposée","Remedy proposed","تسوية مقترحة"):ui("À reprendre","Revise","للمراجعة"))+" · "+h.response);
        if(!record)continue;
        const review=el(box,"button",ui("Préparer un avis distinct","Prepare a separate opinion","إعداد رأي مستقل"));
        review.type="button";
        review.onclick=()=>record({code:gap.codeReview,objective:c.objective,indicator:ui("Avis sans visa (0 reprendre, 1 proposer)","Opinion only (0 revise, 1 propose)","رأي فقط (٠ مراجعة، ١ اقتراح)"),
          source:"REF ",actual:0,target:1,risk:ui("Référence REF CODE et motif requis","Provide REF CODE and reason","أدرج REF CODE والسبب"),response:""});
      }
      if(gap.entry){
        const file=el(el(box,"label",ui("Justificatif local (10 Mio max.)","Local evidence (10 MiB max.)","المستند المحلي (١٠ ميبيبايت كحد أقصى)")),"input");
        file.type="file";
        const output=el(box,"p");output.setAttribute("role","status");
        file.onchange=async()=>{
          const f=file.files[0];output.textContent="";
          if(!f)return;
          try{
            if(!f.size||f.size>10485760)throw Error();
            const source="SHA256 "+await fingerprint(await f.arrayBuffer());
            if(!box.isConnected||file.files[0]!==f||!await verify()||!box.isConnected||file.files[0]!==f)return;
            if(gap.unique.some(p=>p.source===source)){
              output.textContent=ui("Empreinte concordante","Matching digest","بصمة مطابقة");return;
            }
            if(steps.some(s=>s.source===source)){
              output.textContent=ui("Pièce déjà référencée, à examiner","Already referenced, review required","مستند مسجل للمراجعة");return;
            }
            output.textContent=ui("Empreinte non rattachée","Unlinked digest","بصمة غير مرتبطة");
            if(!record)return;
            const link=el(output,"button",ui("Préparer le rattachement","Prepare evidence link","إعداد الربط"));
            link.type="button";
            link.onclick=()=>{if(link.isConnected&&file.files[0]===f)record({code:gap.proofCode,source,target:1,actual:1,
              objective:proofKey(gap.lot,gap.entry),indicator:ui("Pièce de régularisation","Remediation evidence","مستند التسوية"),
              risk:ui("Contrôle requis","Review required","تجب المراجعة"),response:""})};
          }catch{if(file.files[0]===f)output.textContent=missing()}
        };
      }
      if(!record)continue;
      const button=el(box,"button",gap.entry?ui("Actualiser ou clore le suivi","Update or close follow-up","تحديث المتابعة أو إغلاقها"):ui("Désigner un responsable","Assign an owner","تعيين مسؤول"));
      button.type="button";
      button.onclick=()=>record({code:gap.code,source:gap.lot.source,target:1,actual:0,
        indicator:ui("Écart traité (0 non, 1 oui)","Discrepancy resolved (0 no, 1 yes)","عولج الفارق (0 لا، 1 نعم)"),
        objective:ui("Traiter l’écart du lot ","Resolve the discrepancy of lot ","معالجة فارق الدفعة ")+gap.lot.code,
        risk:gap.lot.risk||ui("Écart constaté au dernier contrôle","Discrepancy found at last review","فارق في آخر مراجعة"),
        response:gap.action||ui("Responsable (fonction) : … · Action : …","Owner (role): … · Action: …","المسؤول (الوظيفة): … · الإجراء: …")});
    }
  }
  function campaignSummary(parent,p,verify){
    const button=el(parent,"button",ui("Consulter les constats","Review findings","عرض المحاضر"));
    button.type="button";
    const output=el(parent,"p");output.setAttribute("aria-live","polite");
    button.onclick=async()=>{
      if(button.disabled||!parent.isConnected)return;
      button.disabled=true;output.textContent="";
      try{
        if(!await verify()||!parent.isConnected)return;
        const steps=await read(WATFirebase.db.collection("projects").doc(p.id).collection("milestones"));
        if(await verify()&&parent.isConnected)output.textContent=findings(steps);
      }catch{if(parent.isConnected)output.textContent=missing()}
      finally{button.disabled=false}
    };
  }
  function activityControl(root,activities,p,verify,current){
    const choices=activities?.filter(a=>a.projectId===p.id&&a.status==="realisee");
    if(!choices?.length)return;
    const panel=el(root,"details");panel.dataset.activityControl="";
    el(panel,"summary",ui("Comparer présences et distributions","Compare attendance and distributions","مطابقة الحضور والتوزيع"));
    el(panel,"p",ui("Sélectionnez le CSV de cette seule activité. Utilisez les mêmes références anonymes dans les deux registres. Une présence ne certifie pas une remise.","Use the CSV for this activity alone and the same anonymous references on both sides. Attendance does not certify delivery.","اختر ملف هذه الفعالية وحدها بنفس المراجع المجهولة. الحضور لا يثبت التسليم."));
    el(panel,"code","distribution;beneficiaire;sorties;retours").style.overflowWrap="anywhere";
    const select=el(el(panel,"label",ui("Activité réalisée","Completed activity","النشاط المنجز")),"select");
    select.style.maxWidth="100%";select.add(new Option("—",""));
    for(const a of choices)select.add(new Option(a.activityDate+" · "+a.title,a.id));
    const input=el(el(panel,"label",ui("Distributions CSV","Distribution CSV","ملف التوزيع")),"input");
    input.type="file";input.accept=".csv";input.style.maxWidth="100%";
    const button=el(panel,"button",ui("Vérifier les références","Check references","مطابقة المراجع"));button.type="button";
    const result=el(panel,"p");result.setAttribute("role","status");
    let revision=0;
    panel.onchange=()=>{revision++;result.textContent=""};
    button.onclick=async()=>{
      const id=select.value,file=input.files[0],epoch=revision;
      const valid=()=>epoch===revision&&panel.isConnected&&current();
      if(!valid()||button.disabled)return;
      result.textContent="";button.disabled=true;
      let reason=ui("Vérifiez l’activité et le CSV, limité à 10 Mio.","Check activity and CSV, up to 10 MiB.","تحقق من النشاط والملف، 10 ميغابايت كحد أقصى.");
      try{
        if(!file?.size||file.size>10485760||!choices.some(a=>a.id===id))throw Error();
        const recipients=new Set();
        const totals=checkSheet(new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer()),recipients);
        reason=missing();
        if(!valid()||!await verify()||!valid())return;
        const activity=await WATFirebase.db.collection("activities").doc(id).get(server);
        if(!activity.exists||activity.metadata.fromCache||activity.metadata.hasPendingWrites||
           activity.data().projectId!==p.id||activity.data().status!=="realisee")throw Error();
        if(!valid())return;
        const records=await read(WATFirebase.db.collection("attendance").where("activityId","==",id));
        if(!valid()||!await verify()||!valid())return;
        const states=new Map();
        for(const r of records){
          if(r.activityId!==id||r.participantType!=="beneficiaire")continue;
          if(!/^[A-Za-z0-9_-]{1,128}$/.test(r.participantRef)||typeof r.participantRef!=="string"||!["present","absent","excuse"].includes(r.status))throw Error();
          const last=states.get(r.participantRef);
          states.set(r.participantRef,last&&last!==r.status?"conflict":r.status);
        }
        const count=(set,test)=>[...set].filter(test).length;
        const shared=count(recipients,r=>states.get(r)==="present");
        const unresolved=count(recipients,r=>states.get(r)==="conflict");
        const attendanceOnly=count(states,([r,status])=>status==="present"&&!recipients.has(r));
        const conflicts=count(states,([,status])=>status==="conflict");
        result.textContent=[
          ui("Références communes / CSV sans présence confirmée / présences sans ligne CSV","Matched / CSV without confirmed presence / present without CSV","مشترك / توزيع دون حضور مؤكد / حضور دون توزيع")+" · "+[shared,recipients.size-shared-unresolved,attendanceOnly].join(" / "),
          ui("Présences contradictoires exclues / dont dans le CSV","Conflicting records excluded / of which in CSV","حضور متعارض مستبعد / منه في الملف")+" · "+conflicts+" / "+unresolved,
          ui("Sorties / retours / unités nettes du CSV","CSV issues / returns / net units","الصادر / المرتجع / الصافي")+" · "+[totals.issued,totals.returned,totals.issued-totals.returned].join(" / ")
        ].join(" — ");
      }catch{if(valid())result.textContent=reason}
      finally{button.disabled=false}
    };
  }
  function checkSheet(text,people=new Set()){
    const lines=text.trim().split(/\r?\n/);
    if(lines.shift()!=="distribution;beneficiaire;sorties;retours"||lines.length>10000)throw Error();
    const ids=new Set();
    let issued=0,returned=0;
    for(const line of lines){
      const match=/^([A-Za-z0-9_-]{1,128});([A-Za-z0-9_-]{1,128});([1-9]\d{0,8});(0|[1-9]\d{0,8})$/.exec(line);
      if(!match||ids.has(match[1])||+match[4]>+match[3])throw Error();
      ids.add(match[1]);people.add(match[2]);issued+=+match[3];returned+=+match[4];
    }
    return {issued,returned,people:people.size};
  }
  const dossierCode=stockHash=>"DOSSIER-"+stockHash.slice(0,20).toUpperCase();
  const projectKey=d=>JSON.stringify([d.projectId,d.stockHash]);
  const evidenceKinds=()=>({
    invoiceHash:ui("Achat","Purchase","شراء"),receiptHash:ui("Réception","Receipt","استلام"),
    distributionHash:ui("Distribution","Distribution","توزيع"),returns:ui("Retour","Return","إرجاع")
  });
  function evidenceList(d){
    return Object.keys(evidenceKinds()).flatMap(kind=>[d[kind]].flat().map(hash=>[hash,kind]));
  }
  async function loadDossiers(files,active,withReview=false){
    if(files.length>40)throw Error();
    const projects=new Map(),seen=new Map();
    for(const file of files){
      if(!active()||!file.size||file.size>65536)throw Error();
      const bytes=await file.arrayBuffer(),d=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
      if(typeof d.projectId!=="string"||!d.projectId||d.projectId.includes("/")||d.projectId.length>128||
         !Array.isArray(d.returns)||d.returns.length>200||!Number.isSafeInteger(d.amountXof)||d.amountXof<1||
         typeof d.expense!=="string"||!d.expense||
         ![d.stockHash,...evidenceList(d).map(([h])=>h)].every(h=>typeof h==="string"&&/^[0-9a-f]{64}$/.test(h)))throw Error();
      const hash=await fingerprint(bytes),key=projectKey(d);
      if(seen.has(key)){
        if(seen.get(key).hash!==hash)throw Error();
        continue;
      }
      if(!active())throw Error();
      if(!projects.has(d.projectId)){
        const ref=WATFirebase.db.collection("projects").doc(d.projectId);
        projects.set(d.projectId,await read(ref.collection("milestones")));
      }
      const code=dossierCode(d.stockHash);
      const latest=projects.get(d.projectId).filter(s=>s.code===code).sort((a,b)=>b.date.localeCompare(a.date))[0];
      if(!latest||!campaignEntry(latest)||latest.source!=="SHA256 "+hash)throw Error();
      const row={...d,hash,accepted:latest.actual,risk:!!latest.risk};
      if(withReview){
        const steps=projects.get(d.projectId);
        if(steps.filter(s=>s.code===code&&s.date===latest.date).length!==1)throw Error();
        const gap=gapReviews(steps).find(g=>g.lot===latest);
        const pair=gap&&currentReview(steps,gap);
        row.trace={code,date:latest.date,request:pair?reviewRequest(d.projectId,gap,pair):null,reply:gap?.entry?.date,proof:pair?.proof.source,opinion:pair?.review.source,actual:pair?.review.actual};
      }
      seen.set(key,row);
    }
    return [...seen.values()];
  }
  function reuseReport(dossiers,current){
    const index=new Map(),alerts=[];
    const labels=evidenceKinds();
    for(const d of dossiers){
      for(const [hash,kind] of evidenceList(d)){
        if(!index.has(hash))index.set(hash,new Map());
        index.get(hash).set(projectKey(d),labels[kind]+" · "+dossierCode(d.stockHash));
      }
    }
    for(const uses of index.values()){
      if(uses.size>1&&(!current||uses.has(projectKey(current))))alerts.push([...uses.values()].join(" ↔ "));
    }
    return alerts;
  }
  async function financeCheck(purchase,invoiceHash){
    const db=WATFirebase.db;
    const [all,ledger]=await Promise.all([
      read(db.collection("financeTransactions").where("status","==","validee")).catch(()=>null),
      purchase.accountId?read(db.collection("financeReconciliations").where("accountId","==",purchase.accountId)).catch(()=>null):null
    ]);
    const same=t=>t.type==="depense"&&t.status==="validee"&&/(?:^| · )SHA256:([0-9a-f]{64})$/.exec(t.evidenceRef||"")?.[1]===invoiceHash;
    const matches=all?.filter(same);
    const other=matches?.some(t=>t.id===purchase.id&&t.projectId===purchase.projectId&&t.amount===purchase.amount)?matches.length-1:null;
    const statement=ledger?.filter(r=>r.accountId===purchase.accountId&&r.status==="validee"&&
      /^\d{4}-\d\d-\d\d$/.test(r.date)&&r.date>=purchase.date).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id))[0];
    const difference=Number.isSafeInteger(statement?.difference)?statement.difference:null;
    return {other,difference};
  }
  function reviewLot(d,t,ledger,all,shared){
    const [delivery,variance,outGap,backGap,docGap,missingFiles]=d.gaps;
    const initial=d.received-delivery,issued=d.counts.issued-outGap,returned=d.counts.returned-backGap;
    const expected=initial-issued+returned,counted=expected+variance,documented=returned+docGap;
    if(![initial,issued,returned,counted].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e8)||
      returned>issued||expected<0||!Number.isSafeInteger(documented)||documented<0||documented>2e10||
      missingFiles<0||missingFiles>200)throw Error("stock");
    const matches=all?.filter(x=>x.type==="depense"&&x.status==="validee"&&
      /(?:^| · )SHA256:([0-9a-f]{64})$/.exec(x.evidenceRef||"")?.[1]===d.invoiceHash);
    const duplicates=matches?.some(x=>x.id===t.id&&x.projectId===t.projectId&&x.amount===t.amount)?matches.length-1:null;
    const validDate=s=>typeof s==="string"&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s);
    const latest=t.accountId&&validDate(t.date)&&ledger?.filter(l=>l.accountId===t.accountId&&l.status==="validee"&&validDate(l.date)&&l.date>=t.date)
      .sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id))[0];
    const difference=Number.isSafeInteger(latest?.difference)?latest.difference:null;
    const reasons=[];
    if(delivery||variance)reasons.push(ui("Réception ou inventaire","Delivery or count","الاستلام أو الجرد"));
    if(outGap||backGap||d.received<d.counts.issued-d.counts.returned)reasons.push(ui("Registre de distribution","Distribution register","سجل التوزيع"));
    if(docGap||missingFiles)reasons.push(ui("Justificatifs de retour","Return documents","وثائق الإرجاع"));
    if(duplicates!==0||shared)reasons.push(ui("Unicité des pièces à vérifier","Check evidence reuse","تحقق من تكرار الوثائق"));
    if(difference!==0)reasons.push(ui("Rapprochement du compte","Account reconciliation","مطابقة الحساب"));
    if(d.accepted!==1||d.internal?.finance?.other!==0||d.internal?.shared!==0||d.internal?.finance?.difference!==0||d.risk)
      reasons.push(ui("Constat initial à revoir","Review prior finding","راجع المحضر السابق"));
    return {expected,counted,documented,missingFiles,duplicates,difference,date:latest?.date||"—",reasons};
  }
  function campaignFile(root,p,verify,record){
    const box=el(root,"details");box.dataset.campaignFile="";
    el(box,"summary",ui("Rapprocher le dossier de campagne","Reconcile campaign documents","مطابقة ملف الحملة"));
    el(box,"p",ui("Un achat validé par lot. Joignez le bordereau des empreintes déjà enregistré comme jalon, la pièce d’achat et les originaux des retours. Contrôle local des totaux, sans certification des remises individuelles.","One approved purchase per lot. Select the stock register saved as a milestone, purchase document and original returns. Local totals only, no certification of individual deliveries.","شراء معتمد لكل دفعة. اختر سجل الجرد المحفوظ ومستند الشراء وأصول المرتجعات. مطابقة محلية للمجاميع دون اعتماد التسليم الفردي."));
    el(box,"p",ui("CSV UTF-8, une ligne par distribution, références anonymes uniquement. En-tête exact","UTF-8 CSV, one row per distribution, anonymous references only. Exact header","ملف UTF-8 بصف لكل توزيع ومراجع مجهولة فقط. عنوان الأعمدة"));
    el(box,"code","distribution;beneficiaire;sorties;retours").style.overflowWrap="anywhere";
    const file=label=>{
      const input=el(el(box,"label",label),"input");
      input.type="file";input.style.cssText="display:block;max-width:100%;margin-block:.6rem";
      return input;
    };
    const register=file(ui("Bordereau WAT-stock JSON","WAT-stock JSON","سجل WAT-stock JSON"));
    const invoice=file(ui("Justificatif de l’achat","Purchase evidence","مستند الشراء"));
    const receipt=file(ui("Bon de réception","Goods receipt","سند الاستلام"));
    const received=el(el(box,"label",ui("Unités sur le bon de réception","Units on receipt","وحدات سند الاستلام")),"input");
    received.type="number";received.min=1;received.step=1;received.max=100000000;received.required=true;received.autocomplete="off";
    received.style.display="block";
    const sheet=file(ui("Distributions CSV","Distributions CSV","التوزيعات CSV"));
    const returns=file(ui("Pièces des retours, si présents","Return documents, if any","مستندات المرتجعات إن وجدت"));
    returns.multiple=true;
    const prior=file(ui("Autres dossiers enregistrés, exports DOSSIER JSON","Other recorded dossiers, DOSSIER JSON exports","ملفات أخرى مسجلة بصيغة DOSSIER JSON"));
    prior.multiple=true;prior.accept=".json";
    el(box,"p",ui("Détection limitée aux dossiers sélectionnés, 40 maximum. Seul le dernier bilan de chaque dossier est accepté.","Checks only selected files, up to 40. Latest summary per dossier only.","التحقق للملفات المحددة فقط بحد أقصى 40. آخر ملخص لكل ملف فقط."));
    const compare=el(box,"button",ui("Comparer les dossiers enregistrés","Compare recorded dossiers","مقارنة الملفات المسجلة"));
    compare.type="button";
    const check=el(box,"button",ui("Comparer les documents","Compare documents","مقارنة المستندات"));
    check.type="button";
    const result=el(box,"p");result.setAttribute("role","status");
    const next=el(box,"div");
    let revision=0;
    const clear=()=>{revision++;result.textContent="";next.replaceChildren()};
    box.onchange=received.oninput=clear;
    const invalidFiles=ui("Comparaison impossible. Sélectionnez les derniers exports distincts, intacts et accessibles.","Cannot compare. Choose distinct, intact, accessible latest exports.","تعذرت المقارنة. اختر أحدث الملفات المختلفة السليمة والمصرح بها.");
    const reused=ui("Pièces communes à examiner","Shared evidence to review","مستندات مشتركة للمراجعة");
    const audit=el(box,"button",ui("Vérifier les originaux du dossier","Verify dossier originals","التحقق من أصول الملف"));
    audit.type="button";
    el(box,"p",ui("Sélectionnez un seul export DOSSIER et ses fichiers originaux ci-dessus. Lecture locale, aucune pièce téléversée.","Select one DOSSIER export and its original files above. Files stay local.","حدد ملفا واحدا وأصوله أعلاه. تبقى الملفات محلية."));
    audit.onclick=async()=>{
      if(audit.disabled||!box.isConnected)return;
      clear();audit.disabled=true;
      const ticket=revision,active=()=>box.isConnected&&ticket===revision;
      try{
        if(prior.files.length!==1||!await verify()||!active())throw Error();
        const [d]=await loadDossiers([...prior.files],active);
        if(!d||d.projectId!==p.id||!active())throw Error();
        const expected=[d.stockHash,d.invoiceHash,d.receiptHash,d.distributionHash,...d.returns];
        if(new Set(expected).size!==expected.length)throw Error();
        const files=[register.files[0],invoice.files[0],receipt.files[0],sheet.files[0],...returns.files];
        if(files.length!==expected.length||files.some(f=>!f?.size||f.size>10485760)||files.reduce((n,f)=>n+f.size,0)>41943040)throw Error();
        const pending=new Set(d.returns);
        for(const [i,file] of files.entries()){
          if(!active())return;
          const hash=await fingerprint(await file.arrayBuffer());
          if(i<4?hash!==expected[i]:!pending.delete(hash))throw Error();
        }
        if(pending.size||!active()||!await verify()||!active())throw Error();
        const rows=await read(WATFirebase.db.collection("financeTransactions").where("projectId","==",p.id));
        const matches=rows.filter(t=>t.projectId===p.id&&t.status==="validee"&&t.type==="depense"&&
          /(?:^| · )SHA256:([0-9a-f]{64})$/.exec(t.evidenceRef||"")?.[1]===d.invoiceHash);
        if(matches.length!==1||matches[0].id!==d.expense||matches[0].amount!==d.amountXof)throw Error();
        const {other,difference}=await financeCheck(matches[0],d.invoiceHash);
        if(!active()||!await verify()||!active())return;
        const review=d.accepted!==1||other!==0||difference!==0||d.gaps?.length!==6||!d.gaps.every(n=>n===0);
        result.textContent=dossierCode(d.stockHash)+" · "+files.length+" "+ui("originaux concordants · dépense validée","matching originals · approved expense","أصول مطابقة · نفقة معتمدة")+" · "+d.amountXof+" FCFA";
        el(next,"p",ui("Écart du compte / autres dépenses liées","Account gap / other linked expenses","فرق الحساب / نفقات مرتبطة أخرى")+" · "+(difference??missing())+" / "+(other??missing()));
        el(next,"p",review?ui("Réserve à examiner","Review required","يتطلب المراجعة"):ui("Concordance interne, sans visa officiel","Internal match only, no official approval","تطابق داخلي دون اعتماد رسمي"));
      }catch{
        if(active())result.textContent=ui("Contrôle incomplet. Vérifiez le dossier, les originaux et la dépense validée.","Incomplete check. Verify the dossier, originals and approved expense.","تحقق غير مكتمل. راجع الملف والأصول والنفقة المعتمدة.");
      }finally{audit.disabled=false}
    };
    const consolidate=el(box,"button",ui("Établir le bilan des lots sélectionnés","Prepare selected lot report","إعداد حصيلة الدفعات المحددة"));
    consolidate.type="button";
    consolidate.onclick=async()=>{
      if(consolidate.disabled||check.disabled||compare.disabled||!box.isConnected)return;
      clear();consolidate.disabled=true;
      const version=revision,active=()=>version===revision&&box.isConnected;
      try{
        if(!await verify()||!active())return;
        const entries=await loadDossiers([...prior.files],active);
        if(!entries.length||entries.some(d=>d.projectId!==p.id))throw Error();
        const query=k=>read(WATFirebase.db.collection(k).where("projectId","==",p.id));
        const [all,money,budgets,ledger]=await Promise.all([read(WATFirebase.db.collection("financeTransactions").where("status","==","validee")).catch(()=>null),query("financeTransactions"),query("financeBudgets").catch(()=>null),read(WATFirebase.db.collection("financeReconciliations")).catch(()=>null)]);
        if(!active()||!await verify()||!active())return;
        const valid=money.filter(t=>t.status==="validee");
        if(money.some(t=>t.projectId!==p.id)||valid.some(t=>!["recette","depense"].includes(t.type)||!Number.isSafeInteger(t.amount)||t.amount<=0||t.amount>1e12))throw Error();
        const purchases=valid.filter(t=>t.type==="depense");
        const amounts=new Map(),lines=[],shared=reuseReport(entries);
        let alerts=0;
        for(const d of entries){
          const matches=purchases.filter(t=>/(?:^| · )SHA256:([0-9a-f]{64})$/.exec(t.evidenceRef||"")?.[1]===d.invoiceHash);
          const t=matches[0];
          if(matches.length!==1||t.id!==d.expense||t.amount!==d.amountXof||amounts.has(t.id))throw Error();
          amounts.set(t.id,t.amount);
          const c=d.counts;
          if(![d.received,c?.issued,c?.returned,c?.people].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e12)||
             c.returned>c.issued||!Array.isArray(d.gaps)||d.gaps.length!==6||!d.gaps.every(Number.isSafeInteger))throw Error();
          const net=c.issued-c.returned;
          const r=reviewLot(d,t,ledger,all,reuseReport(entries,d).length>0);
          if(r.reasons.length)alerts++;
          lines.push([dossierCode(d.stockHash),t.amount,d.received,c.issued,c.returned,net,c.people,r.difference??"?",r.reasons.join(", ")||"—"].join(" · "));
          lines.push(ui("Stock théorique / compté / écart / retours documentés / pièces manquantes","Expected / counted / variance / documented returns / missing files","المتوقع / الفعلي / الفرق / المرتجع الموثق / الوثائق الناقصة")+" · "+[r.expected,r.counted,r.counted-r.expected,r.documented,r.missingFiles].join(" / "));
          lines.push(ui("Dernier rapprochement / autres dépenses avec la même pièce","Latest reconciliation / other expenses with same evidence","آخر مطابقة / مصروفات بنفس المستند")+" · "+r.date+" / "+(r.duplicates??"?"));
        }
        const sum=rows=>rows.reduce((n,t)=>n+t.amount,0);
        const spent=sum(purchases),covered=[...amounts.values()].reduce((n,v)=>n+v,0);
        const funds=sum(valid.filter(t=>t.type==="recette"&&t.paymentMethod!=="nature"));
        if(![spent,covered,funds].every(Number.isSafeInteger))throw Error();
        const report=[
          ui("Bilan interne partiel · non certifié","Partial internal report · uncertified","حصيلة داخلية جزئية غير معتمدة")+" · "+p.code,
          ui("Recettes hors nature / dépenses validées / achats reliés / dépenses hors sélection (FCFA)","Cash income / approved expenses / linked purchases / other expenses (XOF)","الإيرادات النقدية / المصروفات المعتمدة / المشتريات المرتبطة / باقي المصروفات")+" · "+[funds,spent,covered,spent-covered].join(" / "),
          ...projectBudgets(budgets?.filter(b=>b.projectId===p.id),valid,money.filter(t=>t.status==="soumise")),
          ui("Lots à examiner / pièces communes","Lots to review / shared evidence","دفعات للمراجعة / مستندات مشتركة")+" · "+alerts+" / "+shared.length,
          ui("Dossier · achat FCFA · reçus · sorties · retours · net · bénéficiaires du lot · écart du compte · réserve","File · XOF · received · issued · returned · net · recipients per lot · account gap · flag","ملف · شراء · استلام · صرف · إرجاع · صافي · مستفيدو الدفعة · فرق الحساب · ملاحظة"),
          ...lines,...shared,
          ui("? = contrôle indisponible. Stocks reconstitués au constat, sans cumul entre lots.","? = check unavailable. Stock at review, never summed across lots.","؟ تحقق غير متاح. المخزون عند المراجعة دون جمع الدفعات."),
          ui("Ne pas additionner les bénéficiaires ou les unités de lots différents. Comparaison limitée aux exports fournis.","Do not add recipients or units across lots. Only supplied exports are compared.","لا تجمع المستفيدين أو الوحدات بين الدفعات. المقارنة تخص الملفات المختارة فقط.")
        ];
        for(const line of report)el(next,"p",line);
        const save=el(next,"button",ui("Exporter le bilan des lots","Export lot report","تصدير حصيلة الدفعات"));
        save.type="button";save.onclick=async()=>{
          try{
            if(!active()||!await verify()||!active())return;
            const link=document.createElement("a"),url=URL.createObjectURL(new Blob([report.join("\n")],{type:"text/plain;charset=utf-8"}));
            link.href=url;link.download="WAT-bilan-lots.txt";link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
          }catch{if(active())clear()}
        };
      }catch{if(active())result.textContent=ui("Bilan indisponible. Vérifiez le projet, les pièces, les achats et les doublons.","Check project, evidence, purchases and duplicates.","تحقق من المشروع والمستندات والمشتريات والتكرار.")}
      finally{consolidate.disabled=false}
    };
    compare.onclick=async()=>{
      if(check.disabled||compare.disabled||consolidate.disabled||!box.isConnected)return;
      clear();compare.disabled=true;
      const version=revision,active=()=>version===revision&&box.isConnected;
      try{
        if(!await verify()||!active())return;
        const entries=await loadDossiers([...prior.files],active);
        if(entries.length<2)throw Error();
        const alerts=reuseReport(entries);
        if(!active()||!await verify()||!active())return;
        result.textContent=ui("Dossiers distincts","Distinct dossiers","ملفات مختلفة")+" · "+entries.length+" — "+reused+" · "+alerts.length;
        for(const text of alerts)el(next,"p",text);
      }catch{if(active())result.textContent=invalidFiles}
      finally{compare.disabled=false}
    };
    check.onclick=async()=>{
      if(check.disabled||compare.disabled||consolidate.disabled||!box.isConnected)return;
      clear();check.disabled=true;
      const version=revision,active=()=>version===revision&&box.isConnected;
      let reason=ui("Vérifiez les fichiers. Limites de 10 Mio par fichier et 40 Mio au total.","Check files. Limit 10 MiB each, 40 MiB total.","راجع الملفات. الحد 10 ميغا للملف و40 للمجموع.");
      try{
        const files=[register.files[0],invoice.files[0],sheet.files[0],receipt.files[0],...returns.files];
        if(!received.validity.valid||files.some(f=>!f?.size||f.size>10485760)||files.reduce((sum,f)=>sum+f.size,0)>41943040||files.length>204)throw Error();
        if(!await verify()||!active())return;
        const raw=await files[0].arrayBuffer(),stockHash=await fingerprint(raw);
        const decode=data=>new TextDecoder("utf-8",{fatal:true}).decode(data);
        reason=ui("Bordereau absent du projet ou incohérent.","Missing or inconsistent project register.","السجل غير موجود في المشروع أو غير متسق.");
        const stock=JSON.parse(decode(raw));
        const {initial,issued,returned,physical,proofs}=stock;
        if(stock.projectId!==p.id||![initial,issued,returned,physical].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e8)||
          returned>issued||initial-issued+returned<0||!Array.isArray(proofs)||proofs.length>200)throw Error();
        const expected=new Map();
        let documented=0;
        for(const proof of proofs){
          const m=typeof proof==="string"&&/^([a-f0-9]{64})=([1-9]\d{0,8})$/.exec(proof);
          if(!m||expected.has(m[1])||+m[2]>1e8)throw Error();
          expected.set(m[1],+m[2]);documented+=+m[2];
        }
        const ref=WATFirebase.db.collection("projects").doc(p.id);
        const steps=await read(ref.collection("milestones"));
        if(!steps.some(s=>s.code==="STOCK-"+stockHash.slice(0,12).toUpperCase()&&s.source==="SHA256 "+stockHash))throw Error();
        reason=ui("Le CSV contient une référence en double ou une ligne invalide.","Duplicate reference or invalid CSV row.","مرجع مكرر أو صف غير صالح.");
        const csv=await files[2].arrayBuffer(),counts=checkSheet(decode(csv));
        reason=ui("Achat sans correspondance unique avec une dépense validée du projet.","No unique match to an approved project expense.","لا توجد مطابقة وحيدة لنفقة معتمدة بالمشروع.");
        const invoiceHash=await fingerprint(await files[1].arrayBuffer());
        if(expected.has(invoiceHash)||!active())throw Error();
        const money=await read(WATFirebase.db.collection("financeTransactions").where("projectId","==",p.id));
        const purchases=money.filter(t=>t.projectId===p.id&&t.status==="validee"&&t.type==="depense"&&
          /(?:^| · )SHA256:([0-9a-f]{64})$/.exec(t.evidenceRef||"")?.[1]===invoiceHash);
        if(purchases.length!==1||!Number.isSafeInteger(purchases[0].amount)||purchases[0].amount<=0)throw Error();
        const purchase=purchases[0];
        reason=ui("Pièce de retour différente ou répétée.","Unmatched or duplicate return document.","مستند إرجاع مختلف أو مكرر.");
        const receiptHash=await fingerprint(await files[3].arrayBuffer());
        if(new Set([stockHash,receiptHash,invoiceHash]).size!==3||expected.has(receiptHash)||expected.has(stockHash))throw Error();
        const hashes=[];
        for(const file of files.slice(4)){
          if(!active())return;
          const hash=await fingerprint(await file.arrayBuffer());
          if(!expected.delete(hash))throw Error();
          hashes.push(hash);
        }
        const gaps=[received.valueAsNumber-initial,physical-(initial-issued+returned),counts.issued-issued,counts.returned-returned,documented-returned,expected.size];
        const label=ui("Écarts réception / stock / sorties / retours / unités justifiées / pièces manquantes","Gaps in receipt / stock / issues / returns / documented units / missing files","فروق الاستلام / المخزون / الصرف / المرتجعات / الوحدات الموثقة / المستندات الناقصة");
        const detail=label+" · "+gaps.join(" / ");
        const objective=ui("Réceptions / sorties / retours / stock compté / références bénéficiaires distinctes","Receipts / issues / returns / count / distinct recipient references","الوارد / الصادر / المرتجع / الجرد / مراجع المستفيدين المختلفة")+" · "+[initial,issued,returned,physical,counts.people].join(" / ");
        const code=dossierCode(stockHash);
        reason=invalidFiles;
        const distributionHash=await fingerprint(csv);
        const candidate={projectId:p.id,stockHash,invoiceHash,receiptHash,distributionHash,returns:hashes};
        if(!active()||!await verify()||!active())return;
        const others=(await loadDossiers([...prior.files],active)).filter(d=>projectKey(d)!==projectKey(candidate));
        const alerts=reuseReport([...others,candidate],candidate);
        if(!active())return;
        const finance=await financeCheck(purchase,invoiceHash);
        const issue=gaps.some(Boolean)||alerts.length>0||finance.other!==0||finance.difference!==0;
        const note=ui("Autres dossiers comparés / pièces communes","Other dossiers checked / shared documents","ملفات أخرى مقارنة / مستندات مشتركة")+" · "+others.length+" / "+alerts.length;
        const duplicate=ui("Autres dépenses avec la même pièce","Other expenses with same evidence","مصروفات أخرى بنفس المستند")+" · "+(finance.other??missing());
        const account=ui("Écart du compte après achat (FCFA)","Account difference after purchase (XOF)","فرق الحساب بعد الشراء")+" · "+(finance.difference??ui("Non confirmé","Unconfirmed","غير مؤكد"));
        const internal={finance,compared:others.map(d=>d.hash).sort(),shared:alerts.length};
        const evidence=JSON.stringify({projectId:p.id,stockHash,invoiceHash,receiptHash,received:received.valueAsNumber,expense:purchase.id,amountXof:purchase.amount,
          distributionHash,returns:hashes.sort(),counts,gaps,internal},null,2);
        const hash=await fingerprint(new TextEncoder().encode(evidence));
        if(!await verify()||!active())return;
        result.textContent=ui("Achat identifié","Purchase matched","شراء مطابق")+" · "+purchase.amount+" FCFA — "+objective+" — "+detail+" — "+note+" — "+duplicate+" — "+account;
        for(const text of alerts)el(next,"p",text);
        const save=el(next,"button",ui("Exporter le rapprochement interne","Export internal comparison","تصدير المطابقة الداخلية"));
        save.type="button";
        save.onclick=async()=>{
          try{
            if(!active()||!await verify()||!active())return;
            const a=document.createElement("a");
            a.href=URL.createObjectURL(new Blob([evidence],{type:"application/json"}));
            a.download=code+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
          }catch{if(active())clear()}
        };
        if(record){
          const transfer=el(next,"button",ui("Préparer le bilan du dossier","Prepare file summary","إعداد ملخص الملف"));
          transfer.type="button";
          transfer.onclick=()=>{if(active())record({code,objective:objective+" · "+detail,indicator:ui("Concordance des totaux et pièces","Matching totals and evidence","تطابق المجاميع والمستندات"),
            target:1,actual:Number(!issue),risk:issue?[gaps.some(Boolean)?detail:"",finance.difference!==0?account:"",alerts.length||finance.other!==0?ui("Revoir les pièces","Review evidence","مراجعة المستندات"):""].filter(Boolean).join(" · "):"",source:"SHA256 "+hash})};
        }
      }catch{if(active())result.textContent=reason}
      finally{check.disabled=false}
    };
  }
  function stockReview(box,inputs,current,record,p,verify){
    const panel=el(box,"details");
    panel.dataset.review="stock";
    el(panel,"summary",ui("Rapprocher le stock et les retours","Reconcile stock and returns","مطابقة المخزون والمرتجعات"));
    el(panel,"p",ui("Une pièce par retour. Indiquez la quantité portée sur chaque pièce. Fichiers locaux uniquement, 10 Mio maximum chacun. La concordance des quantités ne vaut pas validation.","One document per return. Enter the units shown on each. Local files only, up to 10 MiB each. Matching totals do not constitute approval.","مستند لكل إرجاع. أدخل الكمية الواردة فيه. ملفات محلية فقط حتى 10 ميغابايت لكل ملف. تطابق الكميات ليس اعتماداً."));
    const number=(parent,label,min)=>{
      const f=el(el(parent,"label",label),"input");
      f.type="number";f.min=min;f.max=100000000;f.step=1;f.required=true;f.autocomplete="off";
      f.style.cssText="display:block;max-width:100%;margin-block:.4rem";
      return f;
    };
    const count=number(panel,ui("Stock physique compté","Physical count","الجرد الفعلي"),0);
    const rows=el(panel,"div"),proofs=new Map();
    const button=(parent,text)=>{
      const b=el(parent,"button",text);b.type="button";return b;
    };
    const add=button(panel,ui("Ajouter une pièce de retour","Add return document","إضافة مستند إرجاع"));
    const message=el(panel,"p");message.setAttribute("role","status");
    const transfer=record?button(panel,ui("Préparer le constat du projet","Prepare project finding","إعداد محضر المشروع")):null;
    const download=record?button(panel,ui("Exporter le bordereau des empreintes","Export digest register","تصدير سجل البصمات")):null;
    const digest=fingerprint;
    let lot=null,serial=0;
    async function refresh(){
      const id=++serial;
      if(transfer){transfer.disabled=download.disabled=true;transfer.onclick=download.onclick=null}
      message.textContent="";
      if(!current()||!count.validity.valid||inputs.slice(0,3).some(i=>!i.validity.valid))return;
      const [initial,issued,returned]=inputs.map(i=>i.valueAsNumber);
      const expected=initial-issued+returned,physical=count.valueAsNumber;
      if(returned>issued||expected<0){
        message.textContent=ui("Stock incohérent","Inconsistent stock","مخزون غير متسق");return;
      }
      const gap=physical-expected,seen=new Set(),items=[];
      let total=0;
      const stock=ui("Écart physique","Count variance","فرق الجرد")+" "+gap;
      message.textContent=stock;
      for(const row of proofs.values()){
        if(!row.units.validity.valid||!row.hash){
          message.textContent+=" · "+ui("Pièce incomplète ou illisible","Incomplete or unreadable document","مستند ناقص أو غير مقروء");return;
        }
        if(seen.has(row.hash)){
          message.textContent+=" · "+ui("Pièce en double","Duplicate document","مستند مكرر");return;
        }
        seen.add(row.hash);total+=row.units.valueAsNumber;
        items.push(row.hash+"="+row.units.valueAsNumber);
      }
      const delta=total-returned;
      const detail=stock+" · "+ui("Retours documentés / réintégrés","Documented / restocked","موثق / معاد")+" "+total+" / "+returned+" · "+ui("Écart des pièces","Document variance","فرق المستندات")+" "+delta;
      message.textContent=detail;
      if(!transfer)return;
      const origin=lot?lot.lotId+" #"+lot.revision:ui("Saisie locale","Manual entry","إدخال محلي");
      const evidence=JSON.stringify({projectId:p.id,lot:lot?.lotId??null,revision:lot?.revision??null,initial,issued,returned,physical,proofs:items.sort()},null,2);
      try{
        const hash=await digest(new TextEncoder().encode(evidence));
        if(id!==serial||!current()||!panel.isConnected)return;
        transfer.disabled=download.disabled=false;
        download.onclick=async()=>{
          try{
            if(!await verify()||id!==serial||!panel.isConnected||!current())return;
            const a=document.createElement("a");
            a.href=URL.createObjectURL(new Blob([evidence],{type:"application/json"}));
            a.download="WAT-stock-"+hash.slice(0,12)+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
          }catch{if(id===serial)message.textContent=missing()}
        };
        transfer.onclick=()=>{
          if(id!==serial||!current()||!panel.isConnected)return;
          record({code:"STOCK-"+hash.slice(0,12).toUpperCase(),objective:origin+" · "+initial+" − "+issued+" + "+returned+" = "+expected+" · "+physical+" · "+detail,
            indicator:expected?ui("Unités comptées","Counted units","الوحدات المعدودة"):ui("Stock nul et pièces concordantes","Zero balance and matching documents","رصيد صفري ومستندات متطابقة"),target:expected||1,actual:expected?physical:Number(!gap&&!delta),
            source:"SHA256 "+hash,risk:gap||delta?detail:""});
        };
      }catch{if(id===serial)message.textContent+=" · "+missing()}
    }
    add.onclick=()=>{
      if(!current())return;
      const line=el(rows,"div"),file=el(el(line,"label",ui("Justificatif","Document","المستند")),"input");
      file.type="file";file.style.maxWidth="100%";
      const row={units:number(line,ui("Quantité justifiée","Documented quantity","الكمية الموثقة"),1)};
      proofs.set(line,row);
      file.onchange=async()=>{
        const f=file.files[0];row.hash=null;refresh();
        if(!f?.size||f.size>10485760)return;
        try{
          const hash=await digest(await f.arrayBuffer());
          if(file.files[0]===f&&proofs.has(line)&&current()){row.hash=hash;refresh()}
        }catch{refresh()}
      };
      row.units.oninput=refresh;
      button(line,ui("Retirer la pièce","Remove document","إزالة المستند")).onclick=()=>{proofs.delete(line);line.remove();refresh()};
      refresh();
    };
    count.oninput=refresh;
    for(const f of inputs.slice(0,3))f.addEventListener("input",()=>{lot=null;refresh()});
    refresh();
    return report=>{
      if(report&&(proofs.size||count.value)&&!confirm(ui("Effacer le comptage et les pièces locales pour charger ce relevé ?","Clear count and documents to load this report?","مسح الجرد والمستندات لتحميل التقرير؟")))return false;
      lot=report;count.value="";proofs.clear();rows.replaceChildren();refresh();return true;
    };
  }
  function preparation(root,p,current,record,budgets,money,verify){
    if(!seasonal(p))return;
    const box=el(root,"details");
    box.dataset.preparation="local";
    el(box,"summary",ui("Préparer une distribution","Plan a distribution","تخطيط التوزيع"));
    el(box,"p",ui("Estimation locale sans mouvement de stock. Comptez uniquement les retours déjà contrôlés.","Local estimate without stock movement. Count verified returns only.","تقدير محلي دون حركة مخزون. احتسب المرتجعات المتحقق منها فقط."));
    const fields=[
      [ui("Unités réceptionnées","Units received","الوحدات المستلمة"),0],
      [ui("Unités déjà sorties","Units issued","الوحدات المصروفة"),0],
      [ui("Unités réintégrées","Units returned","الوحدات المعادة"),0],
      [ui("Bénéficiaires prévus","Planned recipients","المستفيدون المستهدفون"),1],
      [ui("Unités par bénéficiaire","Units per recipient","الوحدات لكل مستفيد"),1]
    ];
    const inputs=fields.map(([text,min])=>{
      const label=el(box,"label",text);
      label.style.display="block";
      const input=el(label,"input");
      input.type="number";input.min=min;input.step="1";input.max=100000000;input.autocomplete="off";
      input.style.cssText="display:block;max-width:100%;margin-block:.4rem";
      input.required=true;
      return input;
    });
    const origin=el(box,"p");
    origin.setAttribute("aria-live","polite");
    for(const field of inputs.slice(0,3))field.addEventListener("input",()=>{origin.textContent=""});
    const costLabel=el(box,"label",ui("Prix unitaire estimé en FCFA, facultatif","Estimated unit price in XOF, optional","سعر الوحدة التقديري، اختياري"));
    const price=el(costLabel,"input");
    price.type="number";price.min=1;price.max=1e12;price.step=1;price.autocomplete="off";
    const lines=(budgets||[]).filter(b=>b.status==="actif"&&b.category==="projet"&&Number.isInteger(b.year)&&Number.isSafeInteger(b.amount)&&b.amount>0&&b.amount<=1e12);
    const budget=el(box,"select");
    budget.setAttribute("aria-label",ui("Budget global du projet","Project-wide budget","ميزانية المشروع"));
    budget.add(new Option(ui("Sans comparaison budgétaire","No budget comparison","دون مقارنة الميزانية"),""));
    lines.forEach((b,i)=>budget.add(new Option(b.name+" · "+b.year+" · "+b.amount+" FCFA",String(i))));
    budget.hidden=!lines.length||!money;
    const result=el(box,"p");result.setAttribute("role","status");
    const plan=record?el(box,"button",ui("Reporter le besoin dans un jalon","Use demand in a milestone","إدراج الاحتياج في مرحلة")):null;
    if(plan){plan.type="button";plan.disabled=true}
    const update=()=>{
      if(plan){plan.disabled=true;plan.onclick=null}
      result.textContent="";
      if(!current()||inputs.some(i=>!i.value))return;
      const [received,issued,returned,people,each]=inputs.map(i=>i.valueAsNumber);
      const available=received-issued+returned,need=people*each;
      if(inputs.some(i=>!i.validity.valid)||returned>issued||available<0||!Number.isSafeInteger(need)){
        result.textContent=ui("Vérifiez les quantités et les retours.","Check quantities and returns.","تحقق من الكميات والمرتجعات.");
        return;
      }
      let forecast="",purchase="";
      if(price.value||price.validity.badInput){
        const units=Math.max(0,need-available),cost=units*price.valueAsNumber;
        if(!price.validity.valid||!Number.isSafeInteger(cost)){
          result.textContent=ui("Vérifiez le prix et le montant estimé.","Check price and estimate.","تحقق من السعر والتقدير.");return;
        }
        purchase=forecast=" · "+ui("Achat estimé","Estimated purchase","الشراء التقديري")+" "+units+" × "+price.value+" = "+cost+" FCFA";
        const b=lines[budget.value];
        if(b&&money){
          const expenses=money.filter(t=>t.type==="depense"&&["soumise","validee"].includes(t.status));
          const valid=expenses.every(t=>Number.isSafeInteger(t.amount)&&t.amount>0&&t.amount<=1e12&&/^\d{4}-\d{2}-\d{2}$/.test(t.date));
          const remaining=b.amount-expenses.filter(t=>String(t.date).startsWith(b.year+"-")).reduce((sum,t)=>sum+t.amount,0)-cost;
          forecast+=" · "+b.year+" · "+ui("Solde après dépenses validées, soumises et achat supplémentaire","Balance after approved and pending expenses and additional purchase","الرصيد بعد المصاريف المعتمدة والمقدمة والشراء الإضافي")+" "+(valid&&Number.isSafeInteger(remaining)?remaining+" FCFA":missing());
        }
      }
      const covered=Math.min(people,Math.floor(available/each));
      if(plan){
        plan.disabled=false;
        plan.onclick=()=>record({code:"DISTRIBUTION",target:people,
          objective:ui("Prévision de distribution","Distribution plan","خطة التوزيع")+" · "+people+" × "+each+" = "+need+" · "+ui("Stock estimé","Estimated stock","المخزون المقدر")+" "+available+purchase,
          indicator:ui("Bénéficiaires servis intégralement","Fully served recipients","المستفيدون المخدومون بالكامل"),
          risk:need>available?ui("Unités manquantes","Shortfall","العجز")+" "+(need-available):""});
      }
      result.textContent=[
        ui("Stock estimé","Estimated stock","المخزون المقدر")+" · "+available,
        ui("Besoin","Required units","الاحتياج")+" · "+need,
        ui("Bénéficiaires entièrement couverts","Fully covered recipients","المستفيدون المغطون بالكامل")+" · "+covered+" / "+people,
        (need>available?ui("Unités manquantes","Shortfall","العجز"):ui("Solde prévu","Projected balance","الرصيد المتوقع"))+" · "+Math.abs(available-need)
      ].join(" — ")+forecast;

    };
    price.oninput=budget.onchange=update;
    for(const i of inputs)i.oninput=update;
    const reset=el(box,"button",ui("Effacer le calcul","Clear estimate","مسح التقدير"));
    reset.type="button";
    const resetReview=stockReview(root,inputs,current,record,p,verify);
    reset.onclick=()=>{resetReview(null);origin.textContent="";budget.value=price.value="";for(const i of inputs)i.value="";update();inputs[0].focus()};
    return report=>{
      if(!current()||!box.isConnected||report.projectId!==p.id)return;
      const quantities=[report.initial,report.distributed,report.returned];
      if(quantities.some(n=>!Number.isSafeInteger(n)||n<0||n>100000000)){
        box.open=true;
        origin.textContent=ui("Relevé hors limites. Saisie conservée.","Report exceeds limits. Inputs kept.","التقرير خارج الحدود. تم حفظ المدخلات.");
        return;
      }
      if(inputs.slice(0,3).some((f,i)=>f.value!==""&&f.valueAsNumber!==quantities[i])&&
        !confirm(ui("Remplacer les trois quantités du stock ?","Replace the three stock quantities?","استبدال كميات المخزون الثلاث؟")))return;
      if(!resetReview(report))return;
      quantities.forEach((n,i)=>{inputs[i].value=String(n)});
      origin.textContent=ui("Relevé du lot","Lot report","تقرير الدفعة")+" "+report.lotId+" · "+ui("Révision","Revision","الإصدار")+" "+report.revision;
      box.open=true;
      update();
      inputs[3].focus();
    };
  }
  function projectBudgets(budgets,entries,pending=[]){
    if(!budgets||!entries||!budgets.every(b=>Number.isInteger(b.year)&&Number.isSafeInteger(b.amount)&&b.amount>0&&b.amount<=1e12&&
       ["fonctionnement","education","humanitaire","social","projet","autre"].includes(b.category)&&["actif","clos"].includes(b.status)))return [missing()];
    const expenses=entries.filter(t=>t.type==="depense");
    if(expenses.some(t=>!/^\d{4}-\d{2}-\d{2}$/.test(t.date)||!t.category))return [missing()];
    const submitted=pending.filter(t=>t.type==="depense");
    const operating=["fonctionnement","logistique","communication","transport","equipement"];
    return budgets.map(b=>{
      const matches=t=>t.date.startsWith(b.year+"-")&&(b.category==="projet"||
        (b.category==="fonctionnement"?operating.includes(t.category):b.category===t.category));
      const total=items=>items.filter(matches).reduce((a,t)=>a+t.amount,0);
      const spent=total(expenses);
      const reliable=submitted.every(t=>Number.isSafeInteger(t.amount)&&t.amount>0&&t.amount<=1e12&&/^\d{4}-\d{2}-\d{2}$/.test(t.date)&&t.category);
      const waiting=reliable?total(submitted):null;
      const projection=!reliable?missing():ui("Dépenses soumises / solde si validées (FCFA)","Submitted expenses / balance if approved (XOF)","النفقات المقدمة / الرصيد بعد الموافقة")+" · "+waiting+" / "+(b.amount-spent-waiting);
      return [b.name,b.year,b.status==="clos"?ui("Clôturé","Closed","مغلق"):ui("Actif","Active","نشط"),
        ui("Budget / dépenses validées / solde (FCFA)","Budget / approved expenses / balance (XOF)","الميزانية / النفقات المعتمدة / الرصيد")+
        " · "+[b.amount,spent,b.amount-spent].join(" / ")+" — "+projection].join(" — ");
    });
  }
  function campaign(root,p,user,verify,current,useReport){
    if(location.origin!=="https://wat-connect-staging.ongwafaalturathinternational.workers.dev"||
       WATFirebase.projectId!=="wat-connect-staging"||WATFirebase.environment!=="staging")return;
    const box=el(root,"details");
    el(box,"summary",ui("Stocks et justificatifs","Stock and evidence","المخزون والمستندات"));
    const status=el(box,"p");status.setAttribute("role","status");
    const names={
      lotId:ui("Lot","Lot","الدفعة"),purchaseId:ui("Achat approuvé","Approved purchase","الشراء المعتمد"),
      expectedRevision:ui("Révision attendue","Expected revision","الإصدار المتوقع"),
      trackingRef:ui("Demande","Request","الطلب"),units:ui("Quantité","Units","الكمية"),
      expectedRequestRevision:ui("Révision de la demande","Request revision","إصدار الطلب"),
      proofRef:ui("Pièce de retour","Return proof","مستند الإرجاع"),revision:ui("Révision","Revision","الإصدار"),
      proofRevision:ui("Révision de la pièce","Proof revision","إصدار المستند"),
      distributionReference:ui("Distribution","Distribution","التوزيع"),
      movementReference:ui("Mouvement","Movement","الحركة"),financeId:ui("Écriture","Entry","القيد"),
      stockRevision:ui("Révision du stock","Stock revision","إصدار المخزون"),
      financeRevision:ui("Révision financière","Finance revision","الإصدار المالي"),
      receiptReference:ui("Reçu","Receipt","الإيصال"),remaining:ui("Solde","Balance","الرصيد"),
      initial:ui("Entrée","Received","الوارد"),distributed:ui("Sorties","Issued","الصادر"),
      returned:ui("Retours","Returns","المرتجعات"),amountXof:ui("Montant FCFA","Amount XOF","المبلغ بالفرنك")
    };
    const commands={
      report:[ui("Consulter le stock","Check stock","عرض المخزون"),"lotId expectedRevision"],
      receive:[ui("Réceptionner un achat","Receive purchase","استلام مشتريات"),"purchaseId expectedRevision"],
      distribute:[ui("Distribuer","Distribute","توزيع"),"lotId trackingRef units expectedRevision expectedRequestRevision"],
      verifyReturnProof:[ui("Vérifier le retour","Review return proof","التحقق من مستند الإرجاع"),"proofRef revision"],
      returnUnits:[ui("Réintégrer","Return to stock","إعادة للمخزون"),"lotId distributionReference proofRef proofRevision units expectedRevision"],
      linkFinance:[ui("Lier une écriture validée","Link approved entry","ربط قيد معتمد"),"movementReference financeId stockRevision financeRevision"],
      reconcileFinance:[ui("Vérifier le rapprochement","Check reconciliation","فحص المطابقة"),"movementReference"]
    };
    const unavailable=ui("Service de campagne indisponible. Aucune confirmation.","Campaign service unavailable. No confirmation.","خدمة الحملة غير متاحة. لا يوجد تأكيد.");
    const url="/api/field/campaign";
    const active=()=>current()&&box.isConnected;
    async function request(data){
      if(!active()||!await verify())throw Error();
      const [token,app]=await Promise.all([user.getIdToken(),WATFirebase.webAppCheck.getToken(false)]);
      if(!active()||!app?.token||!token)throw Error();
      const res=await fetch(url,{method:"POST",credentials:"omit",cache:"no-store",redirect:"error",
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+token,"X-Firebase-AppCheck":app.token},
        body:JSON.stringify({...data,projectId:p.id})});
      if(!res.ok||!active()||!await verify())throw Error();
      const result=await res.json();
      if(!active()||result.ok!==true)throw Error();
      return result;
    }
    let checkingAccess=false;
    box.ontoggle=async()=>{
      if(!active()||!box.open||checkingAccess||box.querySelector("form"))return;
      checkingAccess=true;
      status.textContent="";
      try{
        const access=await request({action:"access"});
        const keys=Object.keys(commands).filter(k=>access.actions.includes(k));
        if(!keys.length)throw Error();
        const form=el(box,"form");form.autocomplete="off";
        const menu=el(el(form,"label",ui("Opération","Action","العملية")),"select");
        menu.style.maxWidth="100%";
        for(const k of keys)el(menu,"option",commands[k][0]).value=k;
        const controls=el(form,"div"),button=el(form,"button",ui("Confirmer","Confirm","تأكيد"));
        button.type="submit";
        const next=el(box,"div");
        const prepare=(action,fields,max)=>{
          if(!keys.includes(action))return;
          const choice=el(next,"button",ui("Préparer","Prepare","تحضير")+" · "+commands[action][0]);
          choice.type="button";choice.style.maxWidth="100%";choice.style.whiteSpace="normal";
          choice.onclick=()=>{
            if(!active()||pending||!choice.isConnected)return;
            menu.value=action;menu.onchange();
            for(const input of controls.querySelectorAll("input")){
              if(Object.hasOwn(fields,input.name))input.value=fields[input.name];
              if(input.name==="units"&&max)input.max=String(max);
            }
            const inputs=Array.from(controls.querySelectorAll("input"));
            (inputs.find(x=>!x.value)??inputs[0]).focus();
          };
        };
        let pending;
        menu.onchange=()=>{
          next.replaceChildren();controls.replaceChildren();status.textContent="";
          for(const k of commands[menu.value][1].split(" ")){
            const label=el(controls,"label",names[k]);label.style.display="block";
            const input=el(label,"input");input.name=k;input.required=true;input.style.maxWidth="100%";
            if(/revision$|^units$/i.test(k)){input.type="number";input.min="1";input.step="1"}
            else if(["distributionReference","movementReference"].includes(k))input.pattern="[a-f0-9]{64}";
            else input.pattern="[a-zA-Z0-9_\\-]{1,128}";
          }
        };
        menu.onchange();
        form.onsubmit=async e=>{
          e.preventDefault();
          if(button.disabled||!active())return;
          if(!pending){
            pending={action:menu.value};
            for(const field of controls.querySelectorAll("input"))pending[field.name]=field.type==="number"?field.valueAsNumber:field.value;
            if(["distribute","returnUnits"].includes(menu.value))pending.operationId=crypto.randomUUID();
          }
          next.replaceChildren();status.textContent="";button.disabled=menu.disabled=true;
          for(const input of controls.querySelectorAll("input"))input.readOnly=true;
          try{
            const result=await request(pending);
            if(!active())return;
            const reception=pending.action==="receive";
            if(reception&&(typeof result.replayed!=="boolean"||!Number.isSafeInteger(result.units)||result.units<1||
                typeof result.lotId!=="string"||!/^[a-zA-Z0-9_-]{1,128}$/.test(result.lotId)))throw Error();
            const count=n=>Number.isSafeInteger(n)&&n>=0;
            const positive=n=>count(n)&&n>0;
            const movement=["distribute","returnUnits"].includes(pending.action);
            const finance=["linkFinance","reconcileFinance"].includes(pending.action);
            if(movement&&(typeof result.replayed!=="boolean"||result.units!==pending.units||
                !count(result.remaining)||!positive(result.revision)||result.revision!==pending.expectedRevision+1||
                typeof result.receiptReference!=="string"||!/^[a-f0-9]{64}$/.test(result.receiptReference)))throw Error();
            if(pending.action==="report"&&(result.projectId!==p.id||result.lotId!==pending.lotId||
                result.revision!==pending.expectedRevision||![result.initial,result.distributed,result.returned,result.remaining].every(count)||
                result.returned>result.distributed||result.initial-result.distributed+result.returned!==result.remaining))throw Error();
            if(pending.action==="verifyReturnProof"&&typeof result.replayed!=="boolean")throw Error();
            if(finance&&(result.movementReference!==pending.movementReference||!positive(result.stockRevision)||
                !["matched","unlinked"].includes(result.status)||
                (result.status==="matched"&&(!positive(result.units)||!positive(result.financeRevision)||!positive(result.amountXof)||
                  typeof result.financeId!=="string"||!/^[a-zA-Z0-9_-]{1,128}$/.test(result.financeId)))||
                (pending.action==="linkFinance"&&(result.status!=="matched"||typeof result.replayed!=="boolean"||
                  result.financeId!==pending.financeId||result.stockRevision!==pending.stockRevision||result.financeRevision!==pending.financeRevision))))throw Error();
            const completed=pending;
            const purchase=reception?pending.purchaseId:null;
            pending=null;menu.disabled=false;menu.onchange();
            status.textContent=result.status==="unlinked"?ui("Sans lien","Unlinked","غير مرتبط"):ui("Confirmé","Confirmed","تم التأكيد");
            if(result.replayed===true)status.textContent=ui("Déjà enregistré. Aucune nouvelle opération.","Previously recorded. No new operation.","سُجّلت سابقًا. لا عملية جديدة.");
            if(reception){
              status.textContent=result.replayed
                ?ui("Réception déjà enregistrée. Aucun ajout au stock.","Receipt already recorded. No stock added.","تم تسجيل الاستلام سابقًا. لم تُضف أي كمية إلى المخزون.")
                :ui("Réception enregistrée.","Receipt recorded.","تم تسجيل الاستلام.");
              el(status,"span"," · "+names.purchaseId+" "+purchase);
            }
            status.style.overflowWrap="anywhere";
            const display=reception?["lotId","units"]:movement?["receiptReference","units","remaining","revision"]:
              finance?result.status==="matched"?["movementReference","stockRevision","financeId","financeRevision","units","amountXof"]:["movementReference","stockRevision"]:
              result.initial!==undefined?["lotId","revision","initial","distributed","returned","remaining"]:[];
            for(const k of display)if(Object.prototype.hasOwnProperty.call(result,k))el(status,"span"," · "+names[k]+" "+result[k]);
            if(reception)prepare("report",{lotId:result.lotId});
            if(completed.action==="report"&&useReport){
              const copy=el(next,"button",ui("Utiliser ce relevé pour planifier","Plan using this report","التخطيط باستخدام هذا التقرير"));
              copy.type="button";
              copy.onclick=async()=>{
                if(!active()||pending||!copy.isConnected||copy.disabled)return;
                copy.disabled=true;
                try{
                  if(!await verify())throw Error();
                  if(active()&&!pending&&copy.isConnected)useReport(result);
                }catch{if(active()&&copy.isConnected){next.replaceChildren();status.textContent=unavailable}}
                finally{copy.disabled=false}
              };
            }
            if(completed.action==="report"&&result.remaining>0)
              prepare("distribute",{lotId:result.lotId,expectedRevision:result.revision},result.remaining);
            if(movement){
              const stock={lotId:completed.lotId,expectedRevision:result.revision};
              prepare("report",stock);
              if(completed.action==="distribute")prepare("returnUnits",{...stock,distributionReference:result.receiptReference},result.units);
              prepare("reconcileFinance",{movementReference:result.receiptReference});
            }
            if(completed.action==="verifyReturnProof")prepare("returnUnits",{proofRef:completed.proofRef,proofRevision:completed.revision});
            if(completed.action==="reconcileFinance"&&result.status==="unlinked")
              prepare("linkFinance",{movementReference:result.movementReference,stockRevision:result.stockRevision});
          }catch{
            if(active())status.textContent=unavailable+" "+ui("Vérifiez le registre avant de réessayer.","Check the register before retrying.","تحقق من السجل قبل إعادة المحاولة.");
          }finally{button.disabled=false}
        };
      }catch{
        if(active())status.textContent=unavailable+" "+ui("Fermez et rouvrez ce volet pour réessayer.","Close and reopen this panel to retry.","أغلق هذه اللوحة وأعد فتحها للمحاولة مجددًا.");
      }finally{checkingAccess=false}
    };
  }

  function projectChecks(projectId,team,activities,sheets,entries,statements){
    const lines=[];
    if(sheets!==undefined){
      if(!activities||!sheets||sheets.length>200)lines.push(missing());
      else{
        const members=new Set((team||[]).filter(t=>t.status==="confirme"&&t.id===t.volunteerId&&t.id).map(t=>t.id));
        const completed=new Set(activities.filter(a=>a.projectId===projectId&&a.status==="realisee"&&a.id).map(a=>a.id));
        const served=new Set(),contacts=new Set(),other=new Set(),uncertain=new Set();
        const seen=new Map();
        for(const s of sheets){
          if((!team&&s.participantType==="benevole")||!completed.has(s.activityId)||!["benevole","beneficiaire"].includes(s.participantType)||!s.participantRef)continue;
          const key=JSON.stringify([s.activityId,s.participantType,s.participantRef]);
          if(seen.has(key)&&seen.get(key).status!==s.status)uncertain.add(key);
          seen.set(key,s);
        }
        for(const [key,s] of seen){
          if(uncertain.has(key)||s.status!=="present")continue;
          if(s.participantType==="beneficiaire")contacts.add(s.participantRef);
          else (members.has(s.participantRef)?served:other).add(s.participantRef);
        }
        if(team){
          const missions=new Map();
          for(const v of team){
            if(!members.has(v.id))continue;
            const role=String(v.assignmentRole||"—").trim().replace(/\s+/g," ");
            const count=missions.get(role)||{assigned:0,present:0};
            count.assigned++;
            if(served.has(v.id))count.present++;
            missions.set(role,count);
          }
          if(missions.size){
            lines.push(ui("Mission · présents distincts / confirmés","Mission · distinct attendees / confirmed","المهمة · الحاضرون / المؤكدون"));
            for(const [role,count] of missions)lines.push(role+" · "+count.present+" / "+count.assigned);
          }
          lines.push(ui("Bénévoles confirmés présents / sans présence sur activité réalisée","Confirmed volunteers present / without attendance at a completed activity","متطوعون مؤكدون حاضرون / دون حضور في نشاط منجز")+" · "+served.size+" / "+(members.size-served.size),
            ui("Références bénévoles présentes sans affectation confirmée actuelle","Volunteer references present without current confirmed assignment","مراجع متطوعين حاضرين دون تكليف مؤكد حالي")+" · "+other.size);
        }else if(team===null)lines.push(missing());
        lines.push(
          ui("Références bénéficiaires présentes, sans preuve de distribution","Beneficiary references present, not proof of distribution","مراجع المستفيدين الحاضرين دون إثبات توزيع")+" · "+contacts.size,
          ui("Présences contradictoires exclues","Conflicting records excluded","سجلات متعارضة مستبعدة")+" · "+uncertain.size);
      }
    }
    if(entries){
      const own=entries.filter(t=>t.projectId===projectId);
      const valid=own.filter(t=>t.status==="validee");
      const pending=own.filter(t=>t.status==="soumise");
      const noProof=t=>!String(t.evidenceRef??"").trim();
      lines.push(ui("À valider / dont sans référence de pièce","Pending / missing evidence reference","بانتظار الاعتماد / منها دون مرجع")+" · "+pending.length+" / "+pending.filter(noProof).length);
      const expenses=valid.filter(t=>t.type==="depense");
      if(expenses.every(t=>Number.isSafeInteger(t.amount)&&t.amount>0&&t.amount<=1e12)){
        lines.push(ui("Dépenses validées sans référence de pièce (FCFA)","Approved expenses without evidence reference (XOF)","نفقات معتمدة بلا مرجع")+" · "+expenses.filter(noProof).reduce((a,t)=>a+t.amount,0));
      }
      if(statements){
        const years=new Set(valid.map(t=>String(t.date).slice(0,4)));
        for(const year of [...years].sort().reverse()){
          try{
            if(!/^\d{4}$/.test(year))throw Error();
            const b=balance(valid,statements,year);
            lines.push(year+" · "+ui("Flux net hors nature (FCFA) / écritures sans rapprochement ultérieur du compte / comptes avec écart","Net cash flow (XOF) / entries without later account reconciliation / accounts with variance","صافي التدفق / قيود بلا مطابقة لاحقة / حسابات بفروقات")+" · "+[b.income-b.expenses,b.unmatched,b.gaps].join(" / "));
          }catch{lines.push(missing())}
        }
      }else lines.push(missing());
    }
    return lines;
  }
  // Un lien de planification ne valide jamais une remise.
  async function lotKey(project,stock,activity,member){
    const hash=await fingerprint(new TextEncoder().encode(JSON.stringify(["WAT-lot-1",project,stock,activity.id,activity.activityDate,member])));
    return {source:"SHA256 "+hash,code:"LOT-"+hash.slice(0,28).toUpperCase()};
  }
  function lotStatus(sheets,activity,member){
    const values=new Set(sheets.filter(s=>s.activityId===activity&&s.participantType==="benevole"&&s.participantRef===member).map(s=>s.status));
    return values.size===1?[...values][0]:values.size?"conflict":"unknown";
  }
  function fieldReport(d,stock,a,bytes,sheets,assigned){
    if(d.projectId!==a.projectId||"SHA256 "+d.stockHash!==stock.source||a.status!=="realisee"||
      !Array.isArray(sheets)||!assigned.length||!Array.isArray(d.gaps)||d.gaps.length!==6||!d.gaps.every(Number.isSafeInteger))throw Error();
    const people=new Set(),c=checkSheet(new TextDecoder("utf-8",{fatal:true}).decode(bytes),people);
    if(!c.people||["people","issued","returned"].some(k=>c[k]!==d.counts?.[k]))throw Error();
    const present=new Map();
    for(const s of sheets){
      if(s.activityId!==a.id||s.participantType!=="beneficiaire")continue;
      const state=present.get(s.participantRef);
      present.set(s.participantRef,state&&state!==s.status?"conflict":s.status);
    }
    const missing=[...people].filter(id=>present.get(id)!=="present").length;
    const absent=assigned.filter(id=>lotStatus(sheets,a.id,id)!=="present").length;
    const issued=c.issued-d.gaps[2],back=c.returned-d.gaps[3];
    const expected=d.received-d.gaps[0]-issued+back,counted=expected+d.gaps[1];
    if(![issued,back,expected,counted].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e8)||back>issued)throw Error();
    return {missing,absent,issued,net:c.issued-c.returned,back,expected,counted,
      review:!!(missing||absent||d.risk||d.accepted!==1||d.gaps.some(Boolean))};
  }
  function fieldCheck(root,p,stock,a,assigned,active,verify,record){
    const file=(label,ext)=>{
      const f=el(el(root,"label",label),"input");f.type="file";f.accept=ext;return f;
    };
    el(root,"p",ui("Contrôle interne pour un lot distribué sur cette seule activité. Les fichiers restent locaux.","Review a lot distributed at this activity only. Files stay local.","تحقق من دفعة موزعة في هذا النشاط فقط. تبقى الملفات محليا."));
    const dossier=file(ui("Dernier DOSSIER","Latest DOSSIER","آخر ملف"),".json");
    const sheet=file(ui("CSV de distribution","Distribution CSV","ملف التوزيع"),".csv");
    const go=el(root,"button",ui("Rapprocher le lot et les présences","Reconcile lot and attendance","مطابقة الدفعة والحضور"));go.type="button";
    const out=el(root,"div");let revision=0;
    dossier.onchange=sheet.onchange=()=>{revision++;out.replaceChildren()};
    go.onclick=async()=>{
      if(!active()||go.disabled)return;
      go.disabled=true;out.replaceChildren();
      const epoch=++revision,valid=()=>epoch===revision&&active()&&out.isConnected;
      try{
        const f=sheet.files[0];
        if(!f?.size||f.size>10485760||!dossier.files[0]||!await verify()||!valid())throw Error();
        const [d]=await loadDossiers([dossier.files[0]],valid);
        const raw=await f.arrayBuffer();
        if(d.projectId!==p.id||"SHA256 "+d.stockHash!==stock.source||await fingerprint(raw)!==d.distributionHash||!valid())throw Error();
        const snap=await WATFirebase.db.collection("activities").doc(a.id).get(server);
        if(!snap.exists||snap.metadata.fromCache||snap.metadata.hasPendingWrites||snap.data().projectId!==p.id||
           snap.data().activityDate!==a.activityDate||snap.data().status!=="realisee"||!valid())throw Error();
        const sheets=await read(WATFirebase.db.collection("attendance").where("activityId","==",a.id));
        const r=fieldReport(d,stock,a,raw,sheets,assigned);
        const proof=JSON.stringify({project:p.id,activity:a.id,date:a.activityDate,dossier:d.hash,assigned:assigned.length,report:r});
        const digest=await fingerprint(new TextEncoder().encode(proof));
        if(!valid()||!await verify()||!valid())return;
        const units=ui("Sorties stock / net CSV / retours stock / théorique / compté","Issued / net CSV / restocked / expected / counted","صادر / صافي / مرتجع / متوقع / معدود");
        const team=ui("Présences non confirmées · équipe / bénéficiaires","Unconfirmed attendance · team / recipients","حضور غير مؤكد · الفريق / المستفيدون");
        const objective=stock.code+" · "+a.activityDate+" · "+units+" · "+[r.issued,r.net,r.back,r.expected,r.counted].join(" / ");
        const indicator=team+" · "+r.absent+" / "+r.missing;
        el(out,"p",objective);el(out,"p",indicator);
        const risk=r.review?ui("Écarts ou réserves à examiner","Review discrepancies or exceptions","مراجعة الفروق والتحفظات"):"";
        el(out,"p",risk||ui("Aucun écart détecté. Remise non certifiée.","No discrepancy detected. Delivery not certified.","لم تظهر فروق. التسليم غير معتمد."));
        const download=el(out,"button",ui("Exporter le constat sans noms","Export finding without names","تصدير المحضر دون أسماء"));download.type="button";
        download.onclick=async()=>{
          if(!valid()||!await verify()||!valid())return;
          const link=document.createElement("a"),url=URL.createObjectURL(new Blob([proof],{type:"application/json"}));
          link.href=url;link.download="TERRAIN-"+digest.slice(0,22).toUpperCase()+".json";link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
        };
        if(record){
          const save=el(out,"button",ui("Préparer le constat daté","Prepare dated finding","إعداد المحضر المؤرخ"));save.type="button";
          save.onclick=()=>{if(valid())record({code:"TERRAIN-"+digest.slice(0,22).toUpperCase(),source:"SHA256 "+digest,objective,indicator,target:1,actual:Number(!r.review),risk,response:""})};
        }
      }catch{if(valid())out.textContent=ui("Vérifiez le lot, l’activité, les deux fichiers et les accès.","Check lot, activity, both files and permissions.","تحقق من الدفعة والنشاط والملفين والصلاحيات.")}
      finally{go.disabled=false}
    };
  }
  function lotPanel(root,user,p,steps,team,acts,manage,attendance,verify,current,refresh,finance,record){
    const lots=steps.filter(s=>/^STOCK-[A-F0-9]{12}$/.test(s.code)&&/^SHA256 [a-f0-9]{64}$/.test(s.source)&&s.code==="STOCK-"+s.source.slice(7,19).toUpperCase());
    const activities=acts.filter(a=>a.projectId===p.id&&["planifiee","realisee"].includes(a.status));
    const members=team.filter(m=>m.status==="confirme"&&m.id&&m.id===m.volunteerId);
    if(!lots.length||!activities.length)return;
    const box=el(root,"details");box.dataset.lotTeam="";
    el(box,"summary",ui("Équipe par lot et distribution","Team by lot and distribution","الفريق حسب الدفعة والتوزيع"));
    el(box,"p",ui("Planification interne uniquement. La présence à une activité ne prouve pas une remise.","Planning only. Attendance does not prove delivery.","للتخطيط فقط. الحضور لا يثبت التسليم."));
    const choice=(label,options)=>{
      const node=el(el(box,"label",label),"select");node.add(new Option("—",""));
      options.forEach((text,i)=>node.add(new Option(text,String(i))));return node;
    };
    const lot=choice(ui("Stock","Stock","المخزون"),lots.map(s=>s.code+" · "+s.date));
    const act=choice(ui("Activité","Activity","النشاط"),activities.map(a=>a.activityDate+" · "+a.title+" · "+(a.location||"—")));
    const result=el(box,"div");result.setAttribute("aria-live","polite");
    let revision=0;
    lot.onchange=act.onchange=async()=>{
      const rev=++revision,active=()=>current()&&box.isConnected&&revision===rev;
      result.replaceChildren();
      const stock=lots[lot.value],a=activities[act.value];
      if(!stock||!a)return;
      try{
        if(!await verify()||!active())return;
        const db=WATFirebase.db,project=db.collection("projects").doc(p.id);
        const sheets=attendance&&a.status==="realisee"?await read(db.collection("attendance").where("activityId","==",a.id)).catch(()=>null):null;
        const keys=await Promise.all(members.map(m=>lotKey(p.id,stock.source,a,m.id)));
        if(!active()||!await verify()||!active())return;
        const index=new Map(steps.map(s=>[s.id,s]));
        const assigned=[];let count=0;
        for(const [i,m] of members.entries()){
          const {code,source}=keys[i],key=a.activityDate+"_"+code;
          const previous=index.get(key);
          if(previous&&(previous.source!==source||previous.actual!==1||previous.target!==1||previous.risk))throw Error();
          if(previous){count++;assigned.push(m.id)}
          const line=el(result,"p",m.volunteerName+" · "+m.assignmentRole+" · ");
          if(previous){
            el(line,"strong",ui("Affectation enregistrée","Assigned","تم التكليف"));
            if(sheets){
              const state=lotStatus(sheets,a.id,m.id);
              el(line,"span",state==="present"?ui(" · Présence confirmée"," · Present"," · حاضر"):ui(" · Présence à vérifier"," · Check attendance"," · تحقق من الحضور"));
            }
          }else if(manage&&steps.length<200&&a.status==="planifiee"){
            const save=el(line,"button",ui("Affecter au lot","Assign to lot","تكليف بالدفعة"));save.type="button";
            save.onclick=async()=>{
              if(!active()||save.disabled)return;
              save.disabled=true;
              try{
                if(!await verify()||!active())return;
                await db.runTransaction(async tx=>{
                  const dest=project.collection("milestones").doc(key);
                  const [old,v,person,event,lotDoc]=await Promise.all([dest,project.collection("volunteers").doc(m.id),db.collection("volunteers").doc(m.id),db.collection("activities").doc(a.id),project.collection("milestones").doc(stock.id)].map(r=>tx.get(r)));
                  const task=v.data(),activity=event.data();
                  if(!active()||task?.status!=="confirme"||task.volunteerId!==m.id||task.assignmentRole!==m.assignmentRole||
                     person.data()?.status!=="actif"||activity?.projectId!==p.id||activity.activityDate!==a.activityDate||activity.status!=="planifiee"||
                     lotDoc.data()?.source!==stock.source||lotDoc.data()?.code!==stock.code)throw Error();
                  if(old.exists){if(old.data().source!==source||old.data().actual!==1)throw Error();return}
                  tx.set(dest,{date:a.activityDate,code,source,objective:stock.code,indicator:ui("Affectation au lot","Lot assignment","تكليف بالدفعة"),
                    target:1,actual:1,risk:"",response:"",createdAt:firebase.firestore.FieldValue.serverTimestamp(),createdBy:user.uid});
                });
                if(active())await refresh();
              }catch{if(active())result.textContent=ui("Affectation non confirmée. Actualisez le projet.","Assignment unconfirmed. Refresh project.","التكليف غير مؤكد. حدّث المشروع.")}
            };
          }
        }
        if(count&&finance&&sheets)fieldCheck(result,p,stock,a,assigned,active,verify,record);
        el(result,"p",ui("Affectations confirmées du projet reliées au lot","Confirmed project assignments linked to lot","تكليفات المشروع المؤكدة المرتبطة بالدفعة")+" · "+count);
      }catch{if(active())result.textContent=missing()}
    };
  }
  function project(p,user,scopes){
    const root=$("suivi");
    if(!root||!allowed(scopes,"projects"))return;
    const {current,verify}=start(root,user,scopes);
    const ref=WATFirebase.db.collection("projects").doc(p.id);
    const milestones=ref.collection("milestones");
    const history=el(root,"div"),messages=el(root,"p");messages.setAttribute("role","status");
    let record=null;
    let snapshot=0;
    const refresh=async()=>{
      const id=++snapshot;
      history.replaceChildren();
      if(!await verify())return;
      const q=name=>WATFirebase.db.collection(name).where("projectId","==",p.id);
      const canVol=allowed(scopes,"volunteers"),canActivities=allowed(scopes,"activities");
      const canFinance=allowed(scopes,"finance")||scopes.includes("finance.validate")||scopes.includes("finance.control.read");
      const [steps,acts,team,money,budgets]=await Promise.all([
        read(milestones).catch(()=>null),
        canActivities?read(q("activities")).catch(()=>null):null,
        canVol?read(ref.collection("volunteers")).catch(()=>null):null,
        canFinance?read(q("financeTransactions")).catch(()=>null):null,
        canFinance?read(q("financeBudgets")).catch(()=>null):null
      ]);
      if(id!==snapshot||!await verify()||id!==snapshot)return;
      const rows=[p.code+" · "+p.name,new Date().toISOString()];
      if(canActivities){
        const planned=acts?.filter(a=>a.status==="planifiee");
        rows.push(ui("Activités prévues / réalisées / annulées","Planned / completed / cancelled activities","الأنشطة المقررة / المنجزة / الملغاة")+" : "+
          (acts?[planned.length,acts.filter(a=>a.status==="realisee").length,acts.filter(a=>a.status==="annulee").length].join(" / "):missing()));
        if(planned){
          const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Africa/Porto-Novo"}).format(new Date());
          rows.push(ui("Activités planifiées à date dépassée","Overdue planned activities","الأنشطة المتأخرة")+" · "+
            planned.filter(a=>/^\d{4}-\d{2}-\d{2}$/.test(a.activityDate)&&a.activityDate<today).length);
          const next=planned.filter(a=>/^\d{4}-\d\d-\d\d$/.test(a.activityDate)&&a.activityDate>=today)
            .sort((a,b)=>a.activityDate.localeCompare(b.activityDate))[0];
          rows.push(ui("Prochaine activité datée","Next dated activity","النشاط القادم المحدد تاريخه")+" : "+
            (next?next.activityDate+" · "+next.title:"—"));
        }
      }
      if(canVol)rows.push(ui("Affectations confirmées","Confirmed assignments","التكليفات المؤكدة")+" : "+(team?team.filter(t=>t.status==="confirme").length:missing()));
      if(canVol&&team)rows.push(ui("Volontaires proposés / retirés","Proposed / withdrawn volunteers","المتطوعون المقترحون / المنسحبون")+" · "+
        ["propose","retire"].map(status=>team.filter(t=>t.status===status).length).join(" / "));
      if(canFinance){
        const valid=money?.filter(t=>t.status==="validee");
        const ok=valid?.every(t=>["recette","depense"].includes(t.type)&&Number.isSafeInteger(t.amount)&&t.amount>0&&t.amount<=1e12);
        const sum=k=>valid.filter(t=>t.type===k).reduce((a,t)=>a+t.amount,0);
        rows.push(ui("Registre validé · recettes / dépenses (FCFA)","Validated income / expenses (FCFA)","الإيرادات / المصروفات المعتمدة (فرنك)")+" : "+
          (ok?sum("recette")+" / "+sum("depense"):missing()));
        if(ok){
          rows.push(ui("Dont contributions en nature valorisées (FCFA)","Including in-kind income (XOF)","منها المساهمات العينية المقيمة")+" · "+
            valid.filter(t=>t.type==="recette"&&t.paymentMethod==="nature").reduce((a,t)=>a+t.amount,0));
          if(budgets?.length===0)rows.push(ui("Aucun budget rattaché au projet","No linked budget","لا ميزانية مرتبطة بالمشروع"));
          else rows.push(...projectBudgets(budgets,valid,money.filter(t=>t.status==="soumise")));
        }
      }
      rows.push(ui("Jalons · réalisé / cible","Milestones · actual / target","المراحل · المنجز / المستهدف"));
      if(!steps)rows.push(missing());
      else if(!steps.length)rows.push(ui("Aucun relevé","No entry","لا سجلات"));
      else for(const s of steps.sort((a,b)=>b.id.localeCompare(a.id))){
        rows.push(s.date+" · "+s.code+" · "+s.objective,
          s.indicator+" : "+(s.actual??"—")+" / "+s.target+" · "+(s.source||"—"));
        if(s.risk)rows.push(ui("Risque","Risk","الخطر")+" : "+s.risk+" → "+s.response);
      }
      if(seasonal(p)&&steps)rows.push(findings(steps));
      const report=el(history,"div");
      for(const row of rows)el(report,"p",row);
      if(seasonal(p)&&steps)followupPanel(report,steps,record,verify,p);
      if(record&&steps?.length){
        const follow=el(history,"details");
        el(follow,"summary",ui("Actualiser un indicateur à une nouvelle date","Record a new dated measurement","تسجيل قياس جديد بتاريخ آخر"));
        const seen=new Set();
        for(const step of [...steps].sort((a,b)=>b.date.localeCompare(a.date))){
          if(seen.has(step.code)||/^(STOCK|DOSSIER|LOT|TERRAIN|PREUVE|SUIVI|AVIS)-/.test(step.code))continue;
          seen.add(step.code);
          const button=el(follow,"button",step.code+" · "+step.indicator+" · "+step.date);
          button.type="button";
          button.onclick=()=>{if(id===snapshot)record(step)};
        }
      }
      if(canActivities)el(history,"a",ui("Activités et présences du projet","Project activities and attendance","الأنشطة والحضور")).href="activites.html#projet="+encodeURIComponent(p.id);
      const participation=canActivities&&allowed(scopes,"attendance");
      if(participation&&seasonal(p))activityControl(history,acts,p,verify,current);
      const extra=[];
      if(participation||canFinance){
        const button=el(history,"button",ui("Rapprocher les registres du projet","Cross-check project registers","مطابقة سجلات المشروع"));
        button.type="button";
        const output=el(history,"div");output.setAttribute("role","status");
        button.onclick=async()=>{
          if(button.disabled||id!==snapshot||!current())return;
          button.disabled=true;output.replaceChildren();extra.length=0;
          try{
            if(!await verify()||id!==snapshot)return;
            const ids=participation&&acts?acts.filter(a=>a.projectId===p.id&&a.status==="realisee").map(a=>a.id):[];
            const sheets=async()=>{
              const rows=[];
              for(let i=0;i<ids.length;i+=30){
                if(id!==snapshot||!current())throw Error();
                rows.push(...await read(WATFirebase.db.collection("attendance").where("activityId","in",ids.slice(i,i+30))));
                if(rows.length>200)throw Error();
              }
              return rows;
            };
            const [attendance,ledger]=await Promise.all([
              participation?sheets().catch(()=>null):undefined,
              canFinance?read(WATFirebase.db.collection("financeReconciliations")).catch(()=>null):null
            ]);
            if(id!==snapshot||!await verify()||id!==snapshot)return;
            extra.push(...projectChecks(p.id,canVol?team:undefined,acts,attendance,money,ledger));
            for(const line of extra)el(output,"p",line);
          }catch{if(id===snapshot&&current())output.textContent=missing()}
          finally{button.disabled=false}
        };
      }
      if(seasonal(p)&&steps&&team&&acts)lotPanel(history,user,p,steps,team,acts,!!record,participation,verify,()=>current()&&id===snapshot,refresh,canFinance,record);
      const useReport=preparation(history,p,current,record,budgets,money,verify);
      if(canFinance&&seasonal(p))campaignFile(history,p,verify,record);
      campaign(history,p,user,verify,current,useReport);
      const save=el(history,"button",ui("Exporter le suivi interne","Export internal report","تصدير التقرير الداخلي"));
      save.style.margin="8px";
      save.onclick=async()=>{
        try{
          if(id!==snapshot||!await verify()||id!==snapshot)return;
          const a=document.createElement("a");
          a.href=URL.createObjectURL(new Blob(["WAT · INTERNE · NON CERTIFIÉ\n",[...rows,...extra].join("\n")],{type:"text/plain;charset=utf-8"}));
          a.download="WAT-suivi-projet.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
        }catch{if(current())messages.textContent=missing()}
      };
    };
    refresh().catch(()=>{if(current())messages.textContent=missing()});
    if(!scopes.includes("projects.manage")||!["planifie","en_cours"].includes(p.status))return;
    const form=el(root,"form");form.autocomplete="off";
    el(form,"h3",ui("Ajouter un jalon daté","Record milestone","إضافة مرحلة مؤرخة"));
    el(form,"p",ui("Un relevé par date et code. Sans données nominatives. Une mesure vide reste inconnue.","One entry per date and code. No personal details. Blank means unknown.","سجل لكل تاريخ ورمز. دون بيانات شخصية. الفراغ يعني غير معلوم."));
    const input=(name,label,len,required=true,type="text")=>{
      const field=el(el(form,"label",label+(required?" *":"")),"input");
      field.name=name;field.type=type;field.required=required;
      if(type==="number"){field.min=name==="actual"?0:1;field.max=1000000000;field.step=1}
      else field.maxLength=len;
      return field;
    };
    input("date",ui("Date","Date","التاريخ"),10,true,"date");
    input("code",ui("Code (A-Z, 0-9, tiret)","Code (A-Z, 0-9, hyphen)","الرمز (A-Z, 0-9, -)"),32).pattern="[A-Z0-9\\-]{2,32}";
    input("objective",ui("Objectif","Objective","الهدف"),320).minLength=3;
    input("indicator",ui("Indicateur et unité","Indicator and unit","المؤشر والوحدة"),120).minLength=2;
    input("target",ui("Cible","Target","المستهدف"),10,true,"number");
    const actual=input("actual",ui("Résultat observé","Actual","النتيجة"),10,false,"number");
    const source=input("source",ui("Référence de la preuve","Evidence reference","مرجع الإثبات"),120,false);
    source.minLength=2;actual.oninput=()=>source.required=actual.value!=="";
    const risk=input("risk",ui("Risque","Risk","الخطر"),250,false);
    const response=input("response",ui("Mesure prévue","Mitigation","التدبير"),250,false);
    risk.oninput=()=>response.required=!!risk.value.trim();
    const submit=el(form,"button",ui("Enregistrer le relevé","Save entry","حفظ السجل"));
    let preparedProof=null;
    record=step=>{
      if(!current()||submit.disabled)return;
      const fields=form.elements;
      if([...fields].some(f=>f.name&&f.value)&&!confirm(ui("Remplacer le relevé non enregistré ?","Replace unsaved entry?","استبدال الإدخال غير المحفوظ؟")))return;
      form.reset();
      preparedProof=step.code.startsWith("PREUVE-")?step:null;
      for(const key of ["code","indicator","objective","target","risk","response","actual","source"])fields.namedItem(key).value=step[key]??"";
      response.required=!!risk.value.trim();source.required=actual.value!=="";
      messages.textContent=ui("Complétez la date et vérifiez le relevé avant de l’enregistrer. Aucun mouvement de stock.","Complete date and review before saving. No stock movement.","أكمل التاريخ وراجع السجل قبل الحفظ. لا حركة مخزون.");
      fields.namedItem("date").focus();
    };
    form.onsubmit=async e=>{
      e.preventDefault();
      if(submit.disabled||!current())return;
      const data=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
      data.target=Number(data.target);data.actual=data.actual===""?null:Number(data.actual);
      if(data.code.startsWith("AVIS-")){
        if(!await verify().catch(()=>false)||!current())return;
        const steps=await read(milestones).catch(()=>null);
        if(!current()||submit.disabled)return;
        const review={...data,createdBy:user.uid};
        if(!steps||steps.some(s=>s.code.startsWith("AVIS-")&&s.source===data.source)||
          !gapReviews([...steps,review]).some(g=>currentReview([...steps,review],g)?.review===review)){
          messages.textContent=ui("Avis refusé. Vérifiez la séparation des auteurs, la date et la référence unique REF CODE.","Check distinct authors, date and unique REF CODE.","تحقق من اختلاف المحررين والتاريخ والمرجع الفريد REF CODE.");return;
        }
      }
      if(/^(PREUVE|SUIVI)-/.test(data.code)){
        if(!await verify().catch(()=>false)||!current())return;
        const steps=await read(milestones).catch(()=>null);
        if(!current()||submit.disabled)return;
        const ok=steps&&gapEvidence(steps).some(g=>data.target===1&&data.response&&!data.response.includes("…")&&
          (data.code===g.code?[0,1].includes(data.actual)&&data.source===g.lot.source&&data.date>=g.lot.date&&(!g.entry||data.date>g.entry.date):
           preparedProof?.source===data.source&&preparedProof.objective===data.objective&&data.code===g.proofCode&&g.entry&&data.date>=g.entry.date&&data.objective===proofKey(g.lot,g.entry)&&
           data.actual===1&&/^SHA256 [a-f0-9]{64}$/.test(data.source)&&!steps.some(s=>s.source===data.source)));
        if(!ok){messages.textContent=ui("Vérifiez le constat, la date, la réponse et l’unicité de la pièce.","Check report, date, response and unique evidence.","تحقق من المحضر والتاريخ والرد وعدم تكرار المستند.");return}
      }
      const entry=milestones.doc(data.date+"_"+data.code);
      submit.disabled=true;form.inert=true;
      try{
        if(!await verify())return;
        const saved=await WATFirebase.db.runTransaction(async tx=>{
          const old=await tx.get(entry);
          if(old.exists)return false;
          if(!current())throw Error("session");
          tx.set(entry,{...data,createdAt:firebase.firestore.FieldValue.serverTimestamp(),createdBy:user.uid});
          return true;
        });
        if(!current())return;
        messages.textContent=saved?ui("Relevé enregistré","Saved","تم الحفظ"):ui("Ce code existe à cette date. Aucun écrasement.","Duplicate. Nothing overwritten.","سجل مكرر. لم يتم الاستبدال.");
        if(saved){preparedProof=null;form.reset();source.required=response.required=false}
        await refresh().catch(()=>{if(current())messages.textContent+=" · "+missing()});
      }catch{if(current())messages.textContent=ui("Enregistrement non confirmé. Vérifiez le registre avant de réessayer.","Unconfirmed. Check history before retrying.","تعذر التأكيد. راجع السجل قبل المحاولة مجددًا.")}
      finally{submit.disabled=false;form.inert=false}
    };
  }
  async function campaignEvidence(files,active){
    const rows=await loadDossiers(files,active,true);
    if(!active()||!rows.length)throw Error();
    return rows.map(d=>({...d,shared:reuseReport(rows,d).length>0}));
  }
  window.WATPilotage={open,project,clear,campaignEvidence,reviewLot,checkSheet};
  window.addEventListener("pagehide",clear);
  document.getElementById("detailDialog")?.addEventListener("close",()=>{if(!$("detailDialog").open)clear()});
})();
