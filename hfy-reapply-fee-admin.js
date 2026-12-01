(function(){
'use strict';
window.hfyAdminReceiveReapplyFee = async function(){
 const customerId=Number(document.getElementById('hfyManualReapplyCustomerId')?.value);
 const applicationRaw=document.getElementById('hfyManualReapplyApplicationId')?.value;
 const applicationId=applicationRaw?Number(applicationRaw):null;
 const remarks=document.getElementById('hfyManualReapplyRemarks')?.value?.trim()||null;
 if(!Number.isInteger(customerId)||customerId<=0){alert('Enter a valid Customer ID.');return}
 if(applicationId!==null&&(!Number.isInteger(applicationId)||applicationId<=0)){alert('Enter a valid Application ID or leave it blank.');return}
 if(!confirm('Confirm that ₹800 re-application fee has actually been received from Customer ID '+customerId+'?'))return;
 try{
  if(window.hfyAdminReady)await window.hfyAdminReady;
  const sb=window.supabase.createClient(window.HFY_SUPABASE_URL,window.HFY_SUPABASE_PUBLISHABLE_KEY);
  const {data,error}=await sb.rpc('hfy_admin_receive_reapply_fee',{p_customer_id:customerId,p_application_id:applicationId,p_remarks:remarks});
  if(error)throw error;
  alert('₹800 re-application fee marked as received. Customer can continue without uploading a slip.');
  document.getElementById('hfyManualReapplyCustomerId').value='';
  document.getElementById('hfyManualReapplyApplicationId').value='';
  document.getElementById('hfyManualReapplyRemarks').value='';
  await window.hfyLoadReapplyFeePayments();
 }catch(e){alert('Could not record payment: '+(e.message||e))}
};
window.hfyLoadReapplyFeePayments = async function(){
 const body=document.getElementById('hfyReapplyFeeRows');
 if(!body)return;
 body.innerHTML='<tr><td colspan="9">Loading...</td></tr>';
 try{
  if(window.hfyAdminReady) await window.hfyAdminReady;
  const sb=window.supabase.createClient(window.HFY_SUPABASE_URL,window.HFY_SUPABASE_PUBLISHABLE_KEY);
  const {data,error}=await sb.from('hfy_reapply_fee_payments').select('*').order('submitted_at',{ascending:false});
  if(error)throw error;
  if(!data||!data.length){body.innerHTML='<tr><td colspan="9">No ₹800 re-application fee records found.</td></tr>';return;}
  const esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  body.innerHTML=data.map(x=>'<tr><td>'+esc(x.customer_id)+'</td><td>'+esc(x.application_id||'Not linked yet')+'</td><td>₹'+Number(x.amount||800).toLocaleString('en-IN')+'</td><td>'+esc(x.utr_reference||'—')+'</td><td>'+esc(new Date(x.submitted_at).toLocaleString('en-IN'))+'</td><td>'+(x.payment_slip_path?'<button class="btn gray" data-view="'+esc(x.id)+'">View Slip</button>':'<span class="pending">No slip — Admin received</span>')+'</td><td><select id="rfstatus-'+esc(x.id)+'"><option value="pending" '+(x.status==='pending'?'selected':'')+'>Pending</option><option value="verified" '+(x.status==='verified'?'selected':'')+'>Verified</option><option value="rejected" '+(x.status==='rejected'?'selected':'')+'>Rejected</option></select></td><td><input id="rfremark-'+esc(x.id)+'" value="'+esc(x.admin_remarks||'')+'" placeholder="Remarks"></td><td><button class="btn green" data-save="'+esc(x.id)+'">Save</button></td></tr>').join('');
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