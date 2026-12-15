'use strict';
const client=window.supabase.createClient("https://lfdmbkzghnwvsapxypvt.supabase.co","sb_publishable_bRnkA6PA8-v073nrw9zxiQ_8rVGiOn1",{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const escapeText=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const Geo={
 rpc:async(name,args={})=>{const {data,error}=await client.rpc(name,args);if(error)throw Error(error.message);return data;},
 e:escapeText,
 btn:(act,label,extra='')=>'<button type="button" data-act="'+escapeText(act)+'" '+extra+'>'+escapeText(label)+'</button>',
 download(){},printDoc(){},refresh:async()=>{},search(){},loginFav(){},
 open:slug=>window.open('/?p='+encodeURIComponent(slug),'_blank','noopener')
};
