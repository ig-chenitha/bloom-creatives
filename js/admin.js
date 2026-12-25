(() => {
  "use strict";
  const SUPABASE_URL = "https://qenobhmetbarxepggocx.supabase.co";
  const SUPABASE_KEY = "sb_publishable_U3jXC6vggzC_bqHJxmAoEA_riJcQh29";
  const ADMIN_EMAIL = "chenithakodithuwakku444@gmail.com";
  const isAdminUser = (user) => !!user && ((user.email || "").toLowerCase() === ADMIN_EMAIL || user.app_metadata?.role === "admin");
  const isOwner = (user) => !!user && (user.email || "").toLowerCase() === ADMIN_EMAIL;
  const $ = (id) => document.getElementById(id);
  const loginSection = $("admin-login");
  const dashboard = $("admin-dashboard");
  const loginForm = $("admin-login-form");
  const loginMessage = $("login-message");
  const loginButton = $("login-button");
  const inquiryList = $("admin-inquiry-list");
  const feedbackList = $("admin-feedback-list");
  const inquiryMessage = $("inquiry-message");
  const feedbackMessage = $("feedback-message");

  if (!window.supabase) {
    loginMessage.textContent = "Dashboard could not connect. Please refresh the page.";
    return;
  }

  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  let inquiries = [];
  let feedbackRows = [];
  let inquiryFilter = "unread";
  let feedbackFilter = "pending";

  function showLogin() {
    dashboard.hidden = true;
    loginSection.hidden = false;
  }
  function showDashboard(user) {
    loginSection.hidden = true;
    dashboard.hidden = false;
    $("team-access-tab").hidden = !isOwner(user);
    refreshAll();
  }
  function formatDate(value) {
    return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  }
  function makeText(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = value ?? "";
    return node;
  }
  function setActive(selector, attr, value) {
    document.querySelectorAll(selector).forEach(button => button.classList.toggle("active", button.dataset[attr] === value));
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginButton.disabled = true;
    loginMessage.textContent = "Verifying your account…";
    const email = $("admin-email").value.trim().toLowerCase();
    const password = $("admin-password").value;
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    loginButton.disabled = false;
    if (error || !isAdminUser(data.user)) {
      if (data.session) await client.auth.signOut();
      loginMessage.textContent = "Sign-in failed. Check your email and password, or contact the studio owner for admin access.";
      return;
    }
    $("admin-password").value = "";
    showDashboard(data.user);
  });

  async function verifySession() {
    $("admin-email").value = "";
    $("admin-password").value = "";
    const { data: { user }, error } = await client.auth.getUser();
    if (error || !user) return;
    if (!isAdminUser(user)) {
      await client.auth.signOut();
      loginMessage.textContent = "This account is not authorised to access the dashboard.";
      return;
    }
    showDashboard(user);
  }

  async function refreshAll() {
    inquiryList.innerHTML = '<p class="admin-muted">Loading enquiries…</p>';
    feedbackList.innerHTML = '<p class="admin-muted">Loading feedback…</p>';
    const [inquiryResult, feedbackResult, projectResult] = await Promise.all([
      client.from("contact_messages").select("id,name,email,service,message,is_read,created_at").order("created_at", { ascending: false }),
      client.from("client_feedback").select("id,name,email,rating,feedback,approved,created_at").order("created_at", { ascending: false }),
      client.from("client_projects").select("id,client_id,title,service,status,progress,due_date").order("due_date", { ascending: true })
    ]);
    if (inquiryResult.error) {
      inquiries = [];
      inquiryList.replaceChildren(makeText("p", "admin-empty", "Could not load enquiries. Check your administrator access."));
      inquiryMessage.textContent = inquiryResult.error.message;
    } else {
      inquiries = inquiryResult.data || [];
      inquiryMessage.textContent = "";
    }
    if (projectResult.error) { console.warn("Project overview unavailable:", projectResult.error.message); }
    if (feedbackResult.error) {
      feedbackRows = [];
      feedbackList.replaceChildren(makeText("p", "admin-empty", "Could not load feedback. Check your administrator access."));
      feedbackMessage.textContent = feedbackResult.error.message;
    } else {
      feedbackRows = feedbackResult.data || [];
      feedbackMessage.textContent = "";
    }
    $("stat-enquiries").textContent = inquiries.length;
    $("stat-unread").textContent = inquiries.filter(row => !row.is_read).length;
    $("stat-feedback").textContent = feedbackRows.length;
    $("stat-pending").textContent = feedbackRows.filter(row => !row.approved).length;
    const projects = projectResult.error ? [] : (projectResult.data || []);
    $("stat-projects").textContent = projectResult.error ? "—" : projects.length;
    $("stat-active-projects").textContent = projectResult.error ? "—" : projects.filter(project => ["Pending", "In Progress", "On Hold", "Review"].includes(project.status)).length;
    $("inquiry-tab-count").textContent = inquiries.length;
    $("feedback-tab-count").textContent = feedbackRows.length;
    renderInquiries();
    renderFeedback();
    await renderStudio(projectResult);
  }

  async function renderStudio(projectResult) {
    const activeList = $("active-list");
    const clientList = $("studio-clients");
    const { data: clients, error } = await client.from("client_profiles").select("user_id,full_name,email").order("created_at", { ascending: false });
    if (error) clientList.replaceChildren(makeText("p", "admin-empty", "Could not load clients. " + error.message));
    else if (!clients.length) clientList.replaceChildren(makeText("p", "admin-empty", "No client accounts yet."));
    else clientList.replaceChildren(...clients.map(row => {
      const card = makeText("article", "admin-feedback-card admin-client", "");
      card.append(makeText("strong", "", row.full_name), makeText("small", "", row.email));
      return card;
    }));

    if (projectResult.error) {
      $("active-tab-count").textContent = "—";
      activeList.replaceChildren(makeText("p", "admin-empty", "Could not load projects. " + projectResult.error.message));
      return;
    }
    const names = new Map((clients || []).map(row => [row.user_id, row.full_name]));
    const active = (projectResult.data || []).filter(project => ["Pending", "In Progress", "On Hold", "Review"].includes(project.status));
    $("active-tab-count").textContent = active.length;
    if (!active.length) { activeList.replaceChildren(makeText("p", "admin-empty", "No active projects.")); return; }
    activeList.replaceChildren(...active.map(project => {
      const percent = Math.max(0, Math.min(100, Number(project.progress) || 0));
      const card = makeText("article", "admin-feedback-card", "");
      const top = makeText("div", "admin-card-top", "");
      top.append(makeText("span", "admin-inquiry-service", project.service || "Creative project"), makeText("span", "admin-status", project.status));
      const bar = makeText("div", "admin-progress", "");
      const fill = document.createElement("b");
      fill.style.width = percent + "%";
      bar.append(fill);
      const bottom = makeText("div", "admin-card-bottom", "");
      const manage = makeText("button", "admin-action", "MANAGE");
      manage.type = "button";
      manage.addEventListener("click", () => document.querySelector('.dash-side [data-panel="clients"]').click());
      bottom.append(makeText("span", "admin-date", (project.due_date ? "Due " + project.due_date : "No due date") + " · " + percent + "% complete"), manage);
      card.append(top, makeText("p", "", project.title), makeText("strong", "", names.get(project.client_id) || "Unknown client"), bar, bottom);
      return card;
    }));
  }

  function renderInquiries() {
    const rows = inquiries.filter(row => inquiryFilter === "all" || (inquiryFilter === "read" ? row.is_read : !row.is_read));
    if (!rows.length) {
      inquiryList.replaceChildren(makeText("p", "admin-empty", "No enquiries in this section yet."));
      return;
    }
    inquiryList.replaceChildren(...rows.map(row => {
      const card = document.createElement("article");
      card.className = "admin-feedback-card admin-inquiry-card" + (row.is_read ? " is-read" : " is-unread");
      const top = document.createElement("div");
      top.className = "admin-card-top";
      top.append(makeText("span", "admin-inquiry-service", row.service || "Project enquiry"));
      top.append(makeText("span", "admin-status", row.is_read ? "READ" : "NEW ENQUIRY"));
      const message = makeText("p", "admin-inquiry-message", row.message);
      const clientInfo = document.createElement("div");
      clientInfo.className = "admin-client";
      clientInfo.append(makeText("strong", "", row.name), makeText("a", "admin-client-email", row.email));
      clientInfo.querySelector("a").href = "mailto:" + row.email;
      const bottom = document.createElement("div");
      bottom.className = "admin-card-bottom";
      const date = makeText("time", "admin-date", formatDate(row.created_at));
      date.dateTime = row.created_at;
      const actions = document.createElement("div");
      actions.className = "admin-actions";
      const toggle = makeText("button", "admin-action", row.is_read ? "MARK UNREAD" : "MARK READ");
      toggle.type = "button";
      toggle.addEventListener("click", () => setInquiryRead(row.id, !row.is_read));
      const remove = makeText("button", "admin-action reject", "DELETE");
      remove.type = "button";
      remove.addEventListener("click", () => deleteInquiry(row.id));
      actions.append(toggle, remove);
      bottom.append(date, actions);
      card.append(top, message, clientInfo, bottom);
      return card;
    }));
  }

  function renderFeedback() {
    const rows = feedbackRows.filter(row => feedbackFilter === "all" || (feedbackFilter === "approved" ? row.approved : !row.approved));
    if (!rows.length) {
      feedbackList.replaceChildren(makeText("p", "admin-empty", "Nothing to show in this section yet."));
      return;
    }
    feedbackList.replaceChildren(...rows.map(row => {
      const card = document.createElement("article");
      card.className = "admin-feedback-card";
      const top = document.createElement("div");
      top.className = "admin-card-top";
      top.append(makeText("span", "admin-stars", "★".repeat(row.rating) + "☆".repeat(5 - row.rating)));
      top.append(makeText("span", "admin-status", row.approved ? "APPROVED" : "PENDING REVIEW"));
      const message = makeText("p", "", row.feedback);
      const clientInfo = document.createElement("div");
      clientInfo.className = "admin-client";
      clientInfo.append(makeText("strong", "", row.name), makeText("small", "", row.email));
      const bottom = document.createElement("div");
      bottom.className = "admin-card-bottom";
      const date = makeText("time", "admin-date", formatDate(row.created_at));
      date.dateTime = row.created_at;
      const actions = document.createElement("div");
      actions.className = "admin-actions";
      const approval = makeText("button", "admin-action" + (!row.approved ? " approve" : ""), row.approved ? "UNAPPROVE" : "APPROVE");
      approval.type = "button";
      approval.addEventListener("click", () => updateApproval(row.id, !row.approved));
      const remove = makeText("button", "admin-action reject", "REJECT & DELETE");
      remove.type = "button";
      remove.addEventListener("click", () => deleteFeedback(row.id));
      actions.append(approval, remove);
      bottom.append(date, actions);
      card.append(top, message, clientInfo, bottom);
      return card;
    }));
  }

  async function setInquiryRead(id, is_read) {
    inquiryMessage.textContent = is_read ? "Marking enquiry as read…" : "Marking enquiry as unread…";
    const { error } = await client.from("contact_messages").update({ is_read }).eq("id", id);
    if (error) { inquiryMessage.textContent = "Could not update enquiry. " + error.message; return; }
    inquiryMessage.textContent = is_read ? "Enquiry marked as read." : "Enquiry marked as unread.";
    await refreshAll();
  }
  async function deleteInquiry(id) {
    if (!window.confirm("Permanently delete this client enquiry?")) return;
    const { error } = await client.from("contact_messages").delete().eq("id", id);
    if (error) { inquiryMessage.textContent = "Could not delete enquiry. " + error.message; return; }
    inquiryMessage.textContent = "Enquiry deleted.";
    await refreshAll();
  }
  async function updateApproval(id, approved) {
    feedbackMessage.textContent = approved ? "Approving feedback…" : "Moving feedback back to pending…";
    const { error } = await client.from("client_feedback").update({ approved }).eq("id", id);
    if (error) { feedbackMessage.textContent = "Could not update feedback. " + error.message; return; }
    feedbackMessage.textContent = approved ? "Feedback approved and visible on the public page." : "Feedback moved back to pending.";
    await refreshAll();
  }
  async function deleteFeedback(id) {
    if (!window.confirm("Reject and permanently delete this feedback?")) return;
    const { error } = await client.from("client_feedback").delete().eq("id", id);
    if (error) { feedbackMessage.textContent = "Could not delete feedback. " + error.message; return; }
    feedbackMessage.textContent = "Feedback rejected and deleted.";
    await refreshAll();
  }

  document.querySelectorAll("[data-panel]").forEach(button => button.addEventListener("click", () => {
    const panel = button.dataset.panel;
    document.querySelectorAll("[data-panel]").forEach(tab => tab.classList.toggle("active", tab.dataset.panel === panel));
    $("clients-panel").hidden = panel !== "clients";
    $("inquiries-panel").hidden = panel !== "inquiries";
    $("feedback-panel").hidden = panel !== "feedback";
    $("team-panel").hidden = panel !== "team";
    $("active-panel").hidden = panel !== "active";
    $("studio-panel").hidden = panel !== "studio";
  }));
  document.querySelectorAll("[data-inquiry-filter]").forEach(button => button.addEventListener("click", () => {
    inquiryFilter = button.dataset.inquiryFilter;
    setActive("[data-inquiry-filter]", "inquiryFilter", inquiryFilter);
    renderInquiries();
  }));
  document.querySelectorAll("[data-feedback-filter]").forEach(button => button.addEventListener("click", () => {
    feedbackFilter = button.dataset.feedbackFilter;
    setActive("[data-feedback-filter]", "feedbackFilter", feedbackFilter);
    renderFeedback();
  }));

  $("admin-create-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = $("admin-create-button");
    const message = $("admin-create-message");
    button.disabled = true;
    message.textContent = "Creating secure admin account…";
    const { data: { session } } = await client.auth.getSession();
    if (!session) { message.textContent = "Your session expired. Please sign in again."; button.disabled = false; return; }
    const { data, error } = await client.functions.invoke("admin-create-admin", {
      body: {
        full_name: $("new-admin-name").value.trim(),
        email: $("new-admin-email").value.trim().toLowerCase(),
        password: $("new-admin-password").value
      },
      headers: { Authorization: "Bearer " + session.access_token }
    });
    button.disabled = false;
    if (error || data?.error) {
      message.textContent = data?.error || error?.message || "Could not create the admin account.";
      return;
    }
    $("admin-create-form").reset();
    message.textContent = "Admin account created. They can now sign in with their email and password.";
  });

  // Size the project workspace to its content so it reads as part of this page.
  const workspace = document.querySelector(".admin-portal-frame iframe");
  let workspaceWatcher;
  function fitWorkspace() {
    const content = workspace.contentDocument?.querySelector("main");
    if (!content) return;
    workspaceWatcher?.disconnect();
    workspaceWatcher = new ResizeObserver(() => {
      const bottom = content.getBoundingClientRect().bottom + workspace.contentWindow.scrollY;
      if (content.offsetHeight) workspace.style.height = Math.ceil(bottom) + 8 + "px";
    });
    workspaceWatcher.observe(content);
  }
  workspace.addEventListener("load", fitWorkspace);
  if (workspace.contentDocument?.readyState === "complete") fitWorkspace();

  $("studio-client-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = $("studio-button");
    const message = $("studio-message");
    button.disabled = true;
    message.textContent = "Creating client account…";
    const { data: { session } } = await client.auth.getSession();
    if (!session) { message.textContent = "Your session expired. Please sign in again."; button.disabled = false; return; }
    const { data, error } = await client.functions.invoke("admin-create-client-for-admins", {
      body: {
        full_name: $("studio-name").value.trim(),
        email: $("studio-email").value.trim().toLowerCase(),
        password: $("studio-password").value
      },
      headers: { Authorization: "Bearer " + session.access_token }
    });
    button.disabled = false;
    if (error || data?.error) {
      message.textContent = data?.error || error?.message || "Could not create the client account.";
      return;
    }
    $("studio-client-form").reset();
    message.textContent = "Client account created. They can now sign in to the client portal.";
    // Reload the project workspace so the new client appears in its client list.
    const frame = document.querySelector(".admin-portal-frame iframe");
    frame.src = frame.getAttribute("src");
    await refreshAll();
  });

  $("admin-logout").addEventListener("click", async () => {
    await client.auth.signOut();
    inquiries = [];
    feedbackRows = [];
    showLogin();
  });
  verifySession();
})();
