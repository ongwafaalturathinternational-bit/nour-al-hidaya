// Projection de lecture seule. La liste explicite ne suit pas les futurs ajouts.
const fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync("nour-al-hidaya.html","utf8");
const lessons=vm.runInNewContext(src.slice(src.indexOf("const LESSONS="),src.indexOf("const PLAN=",src.indexOf("const LESSONS=")))+";LESSONS");
const escape=text=>text.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const blocks=[1,2,7].map(id=>{
 const l=lessons[id],tag=(t,s)=>"<"+t+">"+escape(s)+"</"+t+">";
 return '<template id="nh-lesson-'+id+'">'+tag("h2",l.title)+tag("p",l.key)+
 l.text.map(([title,body])=>tag("h3",title)+tag("p",body)).join("")+
 '<p lang="ar" dir="rtl">'+escape(l.verse.ar)+'</p>'+tag("p",l.verse.fr+" · "+l.verse.ref)+
 [["Réflexion",l.reflect],["Pratique",l.practice],["À retenir",l.retain]].map(([label,lines])=>tag("h3",label)+lines.map(s=>tag("p",s)).join("")).join("")+"</template>";
});
const file="nour-admissions.html",page=fs.readFileSync(file,"utf8");
const body='<!-- NH-READ -->\n'+blocks.join("\n")+'\n<!-- /NH-READ -->';
const target=page.replace(/<!-- NH-READ -->[\s\S]*?<!-- \/NH-READ -->/,body);
if(!target.includes(body))throw Error("Missing lesson data");
if(process.argv.includes("--write"))fs.writeFileSync(file,target);
else if(page!==target)throw Error("Outdated lessons");
