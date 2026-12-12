/**
 * Google Apps Script: deploy as the Drive owner. Set script properties
 * CV_FOLDER_ID and CV_SHARED_SECRET before deployment. Never publish the secret.
 * The web app receives POST requests only from the server with a shared secret.
 */
function doPost(e) {
  function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
  const props = PropertiesService.getScriptProperties();
  const configured = props.getProperty('CV_SHARED_SECRET');
  const folderId = props.getProperty('CV_FOLDER_ID');
  try {
    if (!configured || configured.length < 32 || !folderId) return reply({ok:false,error:'not_configured'});
    if (!e || !e.postData || e.postData.length > 4500000) return reply({ok:false,error:'size'});
    const data = JSON.parse(e.postData.contents);
    if (typeof data.secret !== 'string' || data.secret.length !== configured.length) return reply({ok:false,error:'denied'});
    let mismatch=0;
    for(let i=0;i<configured.length;i++) mismatch|=configured.charCodeAt(i)^data.secret.charCodeAt(i);
    if(mismatch!==0) return reply({ok:false,error:'denied'});
    const folder = DriveApp.getFolderById(folderId);
    if (folder.getSharingAccess() !== DriveApp.Access.PRIVATE || folder.getEditors().length || folder.getViewers().length) return reply({ok:false,error:'folder_not_private'});
    if (data.action === 'health') return reply({ok:true,private:true});
    if (data.action === 'upload') {
      if (typeof data.pdf !== 'string' || data.pdf.length > 4194304) return reply({ok:false,error:'size'});
      const bytes=Utilities.base64Decode(data.pdf);
      if(bytes.length<16 || bytes.length>3145728 || bytes.slice(0,5).map(x=>String.fromCharCode(x)).join('')!=='%PDF-') return reply({ok:false,error:'pdf'});
      const name='CV-'+Utilities.getUuid()+'.pdf';
      const file=folder.createFile(Utilities.newBlob(bytes,'application/pdf',name));
      try {
        // New files inherit the private folder; verify before returning their IDs.
        if (file.getSharingAccess() !== DriveApp.Access.PRIVATE || file.getEditors().length || file.getViewers().length) throw new Error('privacy');
        return reply({ok:true,id:file.getId()});
      } catch (_) { file.setTrashed(true); return reply({ok:false,error:'privacy'}); }
    }
    if (!['read','trash'].includes(data.action) || !/^[A-Za-z0-9_-]{10,200}$/.test(String(data.id||''))) return reply({ok:false,error:'invalid'});
    const file=DriveApp.getFileById(data.id);
    const parents=file.getParents();
    let owned=false;
    while(parents.hasNext()) { if(parents.next().getId()===folderId) owned=true; }
    if (!owned || file.isTrashed() || file.getMimeType()!=='application/pdf') return reply({ok:false,error:'not_found'});
    if (data.action==='trash') { file.setTrashed(true); return reply({ok:true}); }
    if(file.getSharingAccess()!==DriveApp.Access.PRIVATE || file.getEditors().length || file.getViewers().length || file.getSize()>3145728) return reply({ok:false,error:'privacy'});
    return reply({ok:true,pdf:Utilities.base64Encode(file.getBlob().getBytes())});
  } catch (_) { return reply({ok:false,error:'drive_unavailable'}); }
}
