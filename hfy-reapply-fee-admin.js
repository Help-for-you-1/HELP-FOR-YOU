(function(){
'use strict';
window.hfyLoadReapplyFeePayments = async function(){
 const body=document.getElementById('hfyReapplyFeeRows');
 if(!body)return;
 body.innerHTML='<tr><td colspan="9">Loading...</td></tr>';
 try{
  if(window.hfyAdminReady) await window.hfyAdminReady;
  const sb=window.supabase.createClient(window.HFY_SUPABASE_URL,window.HFY_SUPABASE_PUBLISHABLE_KEY);
  const {data,error}=await sb.from('hfy_reapply_fee_payments').select('*').order('submitted_at',{ascending:false});
  if(error)throw error;
  if(!data||!data.length){body.innerHTML='<tr><td colspan="9">No ₹800 re-application fee slips submitted.</td></tr>';return;}
  const esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  body.innerHTML=data.map(x=>'<tr><td>'+esc(x.customer_id)+'</td><td>'+esc(x.application_id||'Not linked yet')+'</td><td>₹'+Number(x.amount||800).toLocaleString('en-IN')+'</td><td>'+esc(x.utr_reference||'—')+'</td><td>'+esc(new Date(x.submitted_at).toLocaleString('en-IN'))+'</td><td><button class="btn gray" data-view="'+esc(x.id)+'">View Slip</button></td><td><select id="rfstatus-'+esc(x.id)+'"><option value="pending" '+(x.status==='pending'?'selected':'')+'>Pending</option><option value="verified" '+(x.status==='verified'?'selected':'')+'>Verified</option><option value="rejected" '+(x.status==='rejected'?'selected':'')+'>Rejected</option></select></td><td><input id="rfremark-'+esc(x.id)+'" value="'+esc(x.admin_remarks||'')+'" placeholder="Remarks"></td><td><button class="btn green" data-save="'+esc(x.id)+'">Save</button></td></tr>').join('');
  body.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',async()=>{
   const row=data.find(x=>x.id===b.dataset.view);
   const u=await sb.storage.from('loan-documents').createSignedUrl(row.payment_slip_path,3600);
   if(u.error)alert(u.error.message);else window.open(u.data.signedUrl,'_blank','noopener');
  }));
  body.querySelectorAll('[data-save]').forEach(b=>b.addEventListener('click',async()=>{
   b.disabled=true;
   try{
    const id=b.dataset.save,status=document.getElementById('rfstatus-'+id).value,remarks=document.getElementById('rfremark-'+id).value.trim();
    const r=await sb.from('hfy_reapply_fee_payments').update({status,admin_remarks:remarks,reviewed_at:new Date().toISOString()}).eq('id',id);
    if(r.error)throw r.error;
    alert('Re-application fee status updated.');
    await window.hfyLoadReapplyFeePayments();
   }catch(e){alert(e.message||String(e));b.disabled=false;}
  }));
 }catch(e){body.innerHTML='<tr><td colspan="9">Could not load requests: '+String(e.message||e)+'</td></tr>';}
};
})();