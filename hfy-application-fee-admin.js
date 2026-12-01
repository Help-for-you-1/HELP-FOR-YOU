(function(){'use strict';
const client=()=>window.supabase.createClient(window.HFY_SUPABASE_URL,window.HFY_SUPABASE_PUBLISHABLE_KEY);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>'₹'+Number(v||0).toLocaleString('en-IN',{maximumFractionDigits:2});
window.hfyLoadApplicationFeePayments=async function(){
 const body=document.getElementById('hfyApplicationFeeAdminRows');if(!body)return;
 body.innerHTML='<tr><td colspan="8">Loading...</td></tr>';
 try{
  if(window.hfyAdminReady&&!(await window.hfyAdminReady))throw new Error('Admin session required');
  const sb=client();
  const [ar,pr]=await Promise.all([
   sb.from('loan_applications').select('id,full_name,mobile,requested_amount,status,created_at').order('created_at',{ascending:false}).limit(250),
   sb.from('application_fee_payments').select('application_id,amount,status,slip_storage_path,submitted_at,reviewed_at,admin_remarks')
  ]);
  if(ar.error)throw ar.error;if(pr.error)throw pr.error;
  const payments=new Map((pr.data||[]).map(p=>[String(p.application_id),p]));
  const apps=ar.data||[];
  if(!apps.length){body.innerHTML='<tr><td colspan="8">No applications found.</td></tr>';return}
  body.innerHTML=apps.map(a=>{
   const p=payments.get(String(a.id)),st=String(p?.status||'not_received').toLowerCase();
   const status=st==='verified'?(p?.slip_storage_path?'Verified':'Received by Admin (No Slip)'):st==='pending'?'Slip Uploaded — Pending':st.replace(/_/g,' ');
   const action=st==='verified'?'<span style="color:#08733f;font-weight:700">✓ Received</span>':'<button class="btn green" type="button" onclick="hfyReceiveApplicationFee('+Number(a.id)+')">Receive Payment (No Slip)</button>';
   return '<tr><td>'+esc(a.id)+'</td><td>'+esc(a.full_name||'—')+'</td><td>'+esc(a.mobile||'—')+'</td><td>'+money(a.requested_amount)+'</td><td>'+esc(status)+'<br><small>Fee: '+money(p?.amount??800)+'</small></td><td id="hfy-app-fee-slip-'+Number(a.id)+'">'+(p?.slip_storage_path?'Loading...':'Not uploaded')+'</td><td>'+esc(p?.admin_remarks||'—')+'</td><td>'+action+'</td></tr>';
  }).join('');
  for(const a of apps){
   const p=payments.get(String(a.id));
   if(p?.slip_storage_path){
    const u=await sb.storage.from('loan-documents').createSignedUrl(p.slip_storage_path,3600);
    const el=document.getElementById('hfy-app-fee-slip-'+a.id);
    if(el)el.innerHTML=u.error?'Unavailable':'<a target="_blank" rel="noopener" href="'+esc(u.data.signedUrl)+'">View Slip</a>';
   }
  }
 }catch(e){body.innerHTML='<tr><td colspan="8">Could not load payments: '+esc(e.message||e)+'</td></tr>'}
};
window.hfyReceiveApplicationFee=async function(id){
 if(!confirm('Confirm that you actually received ₹800 for Application ID '+id+'? This marks payment received without a slip.'))return;
 try{
  const r=await client().rpc('hfy_admin_receive_application_fee',{p_application_id:Number(id),p_admin_remarks:'Payment received directly by admin; no slip uploaded'});
  if(r.error)throw r.error;if(!r.data?.success)throw new Error(r.data?.message||'Update failed');
  alert('Payment received. Customer can continue without uploading a slip.');
  await window.hfyLoadApplicationFeePayments();
 }catch(e){alert('Could not receive payment: '+(e.message||e))}
};
})();