import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const supabase = createClient("https://qenobhmetbarxepggocx.supabase.co","sb_publishable_U3jXC6vggzC_bqHJxmAoEA_riJcQh29");
const $ = (id) => document.getElementById(id);
const ADMIN = "chenithakodithuwakku444@gmail.com";
const isAdminUser = user => !!user && ((user.email||"").toLowerCase()===ADMIN || user.app_metadata?.role==="admin");
const ADMIN_WORKSPACE = new URLSearchParams(location.search).get("embedded") === "admin";
$("email").value = "";
$("password").value = "";
let currentUser = null;
const esc = (v="") => String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
$("login-form").addEventListener("submit", async e => {
 e.preventDefault(); $("login-error").textContent="";
 const {data,error}=await supabase.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
 if(error){$("login-error").textContent=error.message;return;} await loadPortal(data.user);
});
$("logout").addEventListener("click",async()=>{await supabase.auth.signOut();location.reload();});
async function loadPortal(user){
 const isAdmin=isAdminUser(user);
 if(isAdmin&&!ADMIN_WORKSPACE){
  await supabase.auth.signOut();
  $("login-error").textContent="Admin access is available only through the Central Admin Dashboard.";
  return;
 }
 if(ADMIN_WORKSPACE&&!isAdmin){
  await supabase.auth.signOut();
  $("login-error").textContent="This area is reserved for BLOOM CREATIVES administrators.";
  return;
 }
 let profile=null;
 if(!isAdmin){
  const {data,error}=await supabase.from("client_profiles").select("full_name").eq("user_id",user.id).maybeSingle();
  if(error||!data){
   await supabase.auth.signOut();
   $("login-error").textContent="This account is not registered as a BLOOM CREATIVES client. Please contact us for access.";
   return;
  }
  profile=data;
 }
 currentUser=user;
 $("login-view").classList.add("hidden");$("dashboard").classList.remove("hidden");$("logout").classList.remove("hidden");
 $("client-name").textContent=isAdmin?(user.user_metadata?.full_name||"Admin"):(profile?.full_name||user.user_metadata?.full_name||"there");
 if(isAdmin){$("admin-panel").classList.remove("hidden");await loadClients();}
 await loadProjects(isAdmin);
}
async function loadClients(){
 const {data,error}=await supabase.from("client_profiles").select("user_id,full_name,email").order("created_at",{ascending:false});
 if(error)return;
 $("project-client").innerHTML='<option value="">Select a client</option>'+data.map(c=>'<option value="'+esc(c.user_id)+'">'+esc(c.full_name)+' — '+esc(c.email)+'</option>').join("");
}
$("client-form").addEventListener("submit",async e=>{
 e.preventDefault();$("client-result").textContent="Creating account…";
 const {data:{session}}=await supabase.auth.getSession();
 const {data,error}=await supabase.functions.invoke("admin-create-client-for-admins",{body:{full_name:$("new-client-name").value.trim(),email:$("new-client-email").value.trim(),password:$("new-client-password").value},headers:{Authorization:"Bearer "+session.access_token}});
 $("client-result").textContent=error?(error.message||"Could not create account"):data?.error||"Client account created successfully.";
 if(!error&&!data?.error){$("client-form").reset();await loadClients();}
});
$("project-start").addEventListener("change",()=>{
 const start=$("project-start").value; $("project-due").min=start;
 if(start && $("project-due").value && $("project-due").value<start){$("project-due").value="";$("project-result").textContent="Please choose a due date on or after the start date.";}
});
$("project-form").addEventListener("submit",async e=>{
 e.preventDefault();
 const startDate=$("project-start").value, dueDate=$("project-due").value;
 if(startDate && dueDate && dueDate<startDate){$("project-result").textContent="Due date must be on or after the start date.";return;}
 $("project-result").textContent="Saving project…";
 const {error}=await supabase.from("client_projects").insert({client_id:$("project-client").value,title:$("project-title").value.trim(),service:$("project-service").value.trim(),start_date:startDate||null,due_date:dueDate||null});
 $("project-result").textContent=error?error.message:"Project created.";
 if(!error){$("project-form").reset();await loadClients();await loadProjects(true);}
});
function getDueLabel(dueDate,status){
 if(status==="Completed")return "Completed";
 if(!dueDate)return "Deadline not set";
 const today=new Date();today.setHours(0,0,0,0);
 const due=new Date(dueDate+"T00:00:00");
 const days=Math.round((due.getTime()-today.getTime())/86400000);
 if(days<0)return Math.abs(days)+" day"+(Math.abs(days)===1?"":"s")+" overdue";
 if(days===0)return "Due today";
 return days+" day"+(days===1?"":"s")+" remaining";
}
async function loadProjects(isAdmin){
 let q=supabase.from("client_projects").select("id,client_id,title,service,description,status,progress,start_date,due_date,created_at").order("created_at",{ascending:false});
 const {data,error}=await q;
 if(error){$("projects-list").innerHTML='<div class="empty glass">'+esc(error.message)+'</div>';return;}
 const projects=data||[];
 const projectIds=projects.map(p=>p.id);
 let fileRows=[];
 if(projectIds.length){const {data:rows}=await supabase.from("project_files").select("id,project_id,file_name,file_url,file_type,created_at").in("project_id",projectIds).order("created_at",{ascending:false});fileRows=rows||[];}
 const fileLinks={};
 for(const file of fileRows){const {data:signed}=await supabase.storage.from("bloom-project-deliverables").createSignedUrl(file.file_url,3600,{download:file.file_name});if(!fileLinks[file.project_id])fileLinks[file.project_id]=[];fileLinks[file.project_id].push({...file,url:signed?.signedUrl||""});}
 $("active-count").textContent=projects.filter(p=>["Pending","In Progress","On Hold"].includes(p.status)).length;
 $("review-count").textContent=projects.filter(p=>p.status==="Review").length;
 $("complete-count").textContent=projects.filter(p=>p.status==="Completed").length;
 $("project-total").textContent=projects.length+" PROJECT"+(projects.length===1?"":"S");
 $("projects-list").innerHTML=projects.length?projects.map(p=>'<article class="glass project-card" data-project-id="'+esc(p.id)+'"><div><p class="eyebrow">'+esc(p.service||"CREATIVE PROJECT")+'</p><h3>'+esc(p.title)+'</h3><p>'+((p.start_date?"Starts: "+esc(p.start_date)+" · ":"")+(p.due_date?"Due: "+esc(p.due_date):"Timeline not set")+" · "+esc(getDueLabel(p.due_date,p.status)))+'</p></div><span class="status">'+esc(p.status)+'</span>'+(fileLinks[p.id]?.length?'<div class="project-files"><p class="eyebrow">PROJECT FILES</p>'+fileLinks[p.id].map(file=>'<a class="project-file" href="'+esc(file.url)+'" target="_blank" rel="noopener noreferrer"><span>'+esc(file.file_name)+'</span><b>DOWNLOAD ↗</b></a>').join("")+'</div>':'')+'<div class="progress-wrap"><div class="progress-label"><span>COMPLETION PROGRESS</span><span>'+Number(p.progress||0)+'% complete</span></div><div class="progress"><i style="width:'+Math.max(0,Math.min(100,Number(p.progress||0)))+'%"></i></div></div>'+(isAdmin?'<div class="project-admin-actions"><label>Status<select class="project-status"><option>Pending</option><option>In Progress</option><option>On Hold</option><option>Review</option><option>Completed</option></select></label><label>Progress <span class="project-progress-value">'+Number(p.progress||0)+'%</span><input class="project-progress" type="range" min="0" max="100" value="'+Number(p.progress||0)+'"></label><label class="project-upload-label">Upload deliverables<input class="project-upload" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.svg,.zip,.ai,.psd"></label><button type="button" class="project-upload-button primary">Upload files</button><button type="button" class="project-save primary">Save changes</button><button type="button" class="project-send primary">Send project by email</button><button type="button" class="project-delete danger">Delete project</button><p class="project-action-message" aria-live="polite"></p></div>':'')+'</article>').join(""):'<div class="empty glass">No projects yet. Your creative journey will appear here once a project is added.</div>';
 if(isAdmin){projects.forEach(p=>{const card=document.querySelector('[data-project-id="'+String(p.id).replace(/"/g,'&quot;')+'"]');if(!card)return;const status=card.querySelector(".project-status");const progress=card.querySelector(".project-progress");if(status)status.value=p.status||"Pending";const message=card.querySelector(".project-action-message");if(progress)progress.addEventListener("input",()=>{card.querySelector(".project-progress-value").textContent=progress.value+"%";});const save=card.querySelector(".project-save");if(save)save.addEventListener("click",async()=>{save.disabled=true;const {error}=await supabase.from("client_projects").update({status:status.value,progress:Number(progress.value)}).eq("id",p.id);save.disabled=false;save.textContent=error?"Could not save":"Saved";if(message)message.textContent=error?error.message:"Project updated.";if(!error)setTimeout(()=>loadProjects(true),500);});const upload=card.querySelector(".project-upload-button");if(upload)upload.addEventListener("click",async()=>{const input=card.querySelector(".project-upload");const files=Array.from(input.files||[]);if(!files.length){message.textContent="Choose at least one file first.";return;}upload.disabled=true;message.textContent="Uploading files…";for(const file of files){if(file.size>50*1024*1024){message.textContent=file.name+" exceeds the 50 MB limit.";continue;}const path=p.id+"/"+crypto.randomUUID()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");const {error:upError}=await supabase.storage.from("bloom-project-deliverables").upload(path,file,{upsert:false,contentType:file.type||"application/octet-stream"});if(upError){message.textContent="Upload failed: "+upError.message;continue;}const {error:rowError}=await supabase.from("project_files").insert({project_id:p.id,file_name:file.name,file_url:path,file_type:file.type||"file"});if(rowError){await supabase.storage.from("bloom-project-deliverables").remove([path]);message.textContent="File record failed: "+rowError.message;continue;}message.textContent="Uploaded "+file.name;}upload.disabled=false;input.value="";await loadProjects(true);});const send=card.querySelector(".project-send");if(send)send.addEventListener("click",async()=>{send.disabled=true;message.textContent="Sending secure project delivery email…";const {data,error}=await supabase.functions.invoke("send-project-delivery",{body:{project_id:p.id}});send.disabled=false;message.textContent=error?(error.message||"Email delivery failed"):data?.error||("Delivery email sent to "+data?.recipient);});const del=card.querySelector(".project-delete");if(del)del.addEventListener("click",async()=>{if(!window.confirm('Delete "'+p.title+'"? This also removes its uploaded files, updates and invoices. This cannot be undone.'))return;del.disabled=true;message.textContent="Removing project files…";const {data:files}=await supabase.from("project_files").select("id,file_url").eq("project_id",p.id);if(files?.length){const {error:storageError}=await supabase.storage.from("bloom-project-deliverables").remove(files.map(x=>x.file_url));if(storageError){del.disabled=false;message.textContent="Could not remove stored files: "+storageError.message;return;}const {error:fileError}=await supabase.from("project_files").delete().eq("project_id",p.id);if(fileError){del.disabled=false;message.textContent="Could not remove file records: "+fileError.message;return;}}const {error:updateError}=await supabase.from("project_updates").delete().eq("project_id",p.id);if(updateError){del.disabled=false;message.textContent="Could not remove project updates: "+updateError.message;return;}const {error:invoiceError}=await supabase.from("project_invoices").delete().eq("project_id",p.id);if(invoiceError){del.disabled=false;message.textContent="Could not remove invoices: "+invoiceError.message;return;}const {error}=await supabase.from("client_projects").delete().eq("id",p.id);if(error){del.disabled=false;message.textContent="Could not delete project: "+error.message;return;}await loadProjects(true);});});}
}
const {data:{user}}=await supabase.auth.getUser();if(user)await loadPortal(user);
supabase.auth.onAuthStateChange((_event,session)=>{if(!session){currentUser=null;$("dashboard").classList.add("hidden");$("login-view").classList.remove("hidden");$("logout").classList.add("hidden");}});
