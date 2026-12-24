import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const supabase = createClient("https://qenobhmetbarxepggocx.supabase.co","sb_publishable_U3jXC6vggzC_bqHJxmAoEA_riJcQh29");
const $ = (id) => document.getElementById(id);
const ADMIN = "chenithakodithuwakku444@gmail.com";
let currentUser = null;
const esc = (v="") => String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
$("login-form").addEventListener("submit", async e => {
 e.preventDefault(); $("login-error").textContent="";
 const {data,error}=await supabase.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
 if(error){$("login-error").textContent=error.message;return;} await loadPortal(data.user);
});
$("logout").addEventListener("click",async()=>{await supabase.auth.signOut();location.reload();});
async function loadPortal(user){
 currentUser=user;$("login-view").classList.add("hidden");$("dashboard").classList.remove("hidden");$("logout").classList.remove("hidden");
 const isAdmin=(user.email||"").toLowerCase()===ADMIN;
 let profile=null;
 if(!isAdmin){const {data}=await supabase.from("client_profiles").select("full_name").eq("user_id",user.id).maybeSingle();profile=data;}
 $("client-name").textContent=isAdmin?"Chenitha":(profile?.full_name||user.user_metadata?.full_name||"there");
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
 const {data,error}=await supabase.functions.invoke("admin-create-client",{body:{full_name:$("new-client-name").value.trim(),email:$("new-client-email").value.trim(),password:$("new-client-password").value},headers:{Authorization:"Bearer "+session.access_token}});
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
async function loadProjects(isAdmin){
 let q=supabase.from("client_projects").select("id,title,service,description,status,progress,start_date,due_date,created_at").order("created_at",{ascending:false});
 const {data,error}=await q;
 if(error){$("projects-list").innerHTML='<div class="empty glass">'+esc(error.message)+'</div>';return;}
 const projects=data||[];
 $("active-count").textContent=projects.filter(p=>["Pending","In Progress","On Hold"].includes(p.status)).length;
 $("review-count").textContent=projects.filter(p=>p.status==="Review").length;
 $("complete-count").textContent=projects.filter(p=>p.status==="Completed").length;
 $("project-total").textContent=projects.length+" PROJECT"+(projects.length===1?"":"S");
 $("projects-list").innerHTML=projects.length?projects.map(p=>'<article class="glass project-card" data-project-id="'+esc(p.id)+'"><div><p class="eyebrow">'+esc(p.service||"CREATIVE PROJECT")+'</p><h3>'+esc(p.title)+'</h3><p>'+((p.start_date?"Starts: "+esc(p.start_date)+" · ":"")+(p.due_date?"Due: "+esc(p.due_date):"Your project details and progress."))+'</p></div><span class="status">'+esc(p.status)+'</span><div class="progress-wrap"><div class="progress-label"><span>PROJECT PROGRESS</span><span>'+Number(p.progress||0)+'%</span></div><div class="progress"><i style="width:'+Math.max(0,Math.min(100,Number(p.progress||0)))+'%"></i></div></div>'+(isAdmin?'<div class="project-admin-actions"><label>Status<select class="project-status"><option>Pending</option><option>In Progress</option><option>On Hold</option><option>Review</option><option>Completed</option></select></label><label>Progress <span class="project-progress-value">'+Number(p.progress||0)+'%</span><input class="project-progress" type="range" min="0" max="100" value="'+Number(p.progress||0)+'"></label><button type="button" class="project-save primary">Save changes</button><button type="button" class="project-delete danger">Delete project</button></div>':'')+'</article>').join(""):'<div class="empty glass">No projects yet. Your creative journey will appear here once a project is added.</div>';
 if(isAdmin){projects.forEach(p=>{const card=document.querySelector('[data-project-id="'+String(p.id).replace(/"/g,'&quot;')+'"]');if(!card)return;const status=card.querySelector(".project-status");const progress=card.querySelector(".project-progress");if(status)status.value=p.status||"Pending";if(progress)progress.addEventListener("input",()=>{card.querySelector(".project-progress-value").textContent=progress.value+"%";});const save=card.querySelector(".project-save");if(save)save.addEventListener("click",async()=>{save.disabled=true;const {error}=await supabase.from("client_projects").update({status:status.value,progress:Number(progress.value)}).eq("id",p.id);save.disabled=false;save.textContent=error?"Could not save":"Saved";if(!error)setTimeout(()=>loadProjects(true),500);});const del=card.querySelector(".project-delete");if(del)del.addEventListener("click",async()=>{if(!window.confirm('Delete "'+p.title+'"? This cannot be undone.'))return;del.disabled=true;const {error}=await supabase.from("client_projects").delete().eq("id",p.id);if(error){del.disabled=false;del.textContent="Delete failed";window.alert("Could not delete project: "+error.message);return;}await loadProjects(true);});});}
}
const {data:{user}}=await supabase.auth.getUser();if(user)await loadPortal(user);
supabase.auth.onAuthStateChange((_event,session)=>{if(!session){currentUser=null;$("dashboard").classList.add("hidden");$("login-view").classList.remove("hidden");$("logout").classList.add("hidden");}});
