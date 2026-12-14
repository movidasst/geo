/* Presentación académica conservadora: no acredita ni infiere títulos. */
(()=>{"use strict";
const clean=v=>String(v??"").trim();
const norm=v=>clean(v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g," ");
const absent=v=>["","no","ninguno","ninguna","no aplica","ninguno / no aplica","n/a","na","__none__","no informado","sin especificar"].includes(norm(v));
const val=v=>absent(v)?"":clean(v);
function summary(d={}){
 const base=val(d.grado), g=norm(base), pg=val(d.postgrado), p=norm(pg), doc=val(d.doctorado), t=norm(doc);
 const title=val(d.titulo_obtenido), career=val(d.carrera), confirmed=d.academico_confirmado===true;
 let baseLabel=base, level="", group="Otro nivel", review=false;
 if(["tsu","t.s.u.","tecnico superior universitario"].includes(g)){baseLabel="Técnico Superior Universitario";group="T.S.U.";}
 else if(["bachiller","bachiller- tecnico","bachiller tecnico","tecnico medio"].includes(g)){group="Bachiller";}
 else if(g==="primaria"){group="Otro nivel";}
 else if(["universitario","ingeniero","ingeniera","licenciado","licenciada","psicologo","medico","medico ocupacional"].includes(g)){group="Profesional";}
 else if(!base){group="Sin especificar";}
 else if(["postgrado","doctorado","master sst","especialista sst"].includes(g)){group="Postgrado";}
 else review=true;
 level=baseLabel;
 const doctoral=["doctorado","post doctorado","postdoctorado"].includes(t)||g==="doctorado";
 if(doctoral){level="Doctorado";group="Doctorado";}
 else if(["maestria","master","magister"].includes(p)){level="Maestría";group="Postgrado";}
 else if(p==="especializacion"){level="Especialización";group="Postgrado";}
 else if(p==="postgrado"||g==="postgrado"){level="Postgrado (tipo no precisado)";group="Postgrado";review=true;}
 else if(g==="master sst"||g==="especialista sst"){level=base;review=true;}
 if(doc&&!["doctorado","post doctorado","postdoctorado"].includes(t))review=true;
 if(pg&&!["maestria","master","magister","especializacion","postgrado"].includes(p))review=true;
 if(["primaria","bachiller","bachiller- tecnico"].includes(g)&&(/ingenier|licenci|medic/.test(norm(career))||doctoral||["maestria","master","magister","especializacion"].includes(p)))review=true;
 return {title,career,base:baseLabel,level:level||"No informado",group,postgrado:pg,doctorado:doc,area:val(d.area_desempeno),complementaria:val(d.formacion_complementaria),enCurso:val(d.estudios_en_curso),confirmed,review};
}
window.MovidaAcademico=Object.freeze({summary});
})();