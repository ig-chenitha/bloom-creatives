const menuButton = document.querySelector(".menu");
const navLinks = document.querySelector(".navlinks");

function closeMenu() {
  if (!menuButton || !navLinks) return;
  navLinks.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Open navigation");
}

if (menuButton && navLinks) {
  menuButton.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  document.addEventListener("click", (event) => {
    if (!navLinks.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
  });
}

// Subtle blue ripple feedback wherever the page is clicked or tapped.
const rippleStyle = document.createElement("style");
rippleStyle.textContent = `
  .bloom-click-ripple {
    position: fixed;
    z-index: 9999;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    pointer-events: none;
    transform: translate(-50%, -50%) scale(.25);
    background: radial-gradient(circle, rgba(255,255,255,.7) 0%, rgba(143,120,255,.4) 42%, rgba(116,87,255,0) 74%);
    animation: bloomRipple .48s ease-out forwards;
  }
  @keyframes bloomRipple {
    0% { opacity: .85; transform: translate(-50%, -50%) scale(.25); }
    100% { opacity: 0; transform: translate(-50%, -50%) scale(5.5); }
  }
  @media (prefers-reduced-motion: reduce) {
    .bloom-click-ripple { animation-duration: .01ms; }
  }
`;
document.head.appendChild(rippleStyle);

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const ripple = document.createElement("span");
  ripple.className = "bloom-click-ripple";
  ripple.style.left = event.clientX + "px";
  ripple.style.top = event.clientY + "px";
  document.body.appendChild(ripple);
  ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
  window.setTimeout(() => ripple.remove(), 600);
});

// Scroll reveal: gently pop each public content section into view.
(() => {
  const sections = [...document.querySelectorAll("main section, body > section")]
    .filter((section) =>
      !section.classList.contains("bloom-impact") &&
      !section.classList.contains("hero") &&
      !section.querySelector(".work-lightbox")
    );
  if (!sections.length || !("IntersectionObserver" in window)) return;
  sections.forEach((section) => section.classList.add("bloom-reveal"));
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-revealed");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
  sections.forEach((section) => observer.observe(section));
})();

// Discourage casual saving and dragging of portfolio images.
document.addEventListener("contextmenu", (event) => {
  if (event.target instanceof HTMLImageElement) event.preventDefault();
}, true);
document.addEventListener("dragstart", (event) => {
  if (event.target instanceof HTMLImageElement) event.preventDefault();
}, true);
document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && (key === "s" || key === "u")) {
    event.preventDefault();
  }
}, true);

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();


// BLOOM client feedback — submissions are saved as pending until approved.
const feedbackForm = document.getElementById("feedback-form");
if (feedbackForm && window.supabase) {
  const feedbackClient = window.supabase.createClient(
    "https://qenobhmetbarxepggocx.supabase.co",
    "sb_publishable_U3jXC6vggzC_bqHJxmAoEA_riJcQh29"
  );
  const ratingInput = document.getElementById("feedback-rating");
  const ratingHint = document.getElementById("rating-hint");
  const ratingButtons = [...feedbackForm.querySelectorAll(".rating-star")];
  const feedbackStatus = document.getElementById("feedback-status");
  const submitButton = feedbackForm.querySelector(".feedback-submit");
  const feedbackList = document.getElementById("feedback-list");

  function setFeedbackRating(value) {
    ratingInput.value = value || "";
    ratingButtons.forEach((button) => {
      const selected = Number(button.dataset.rating) <= value;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-checked", String(Number(button.dataset.rating) === value));
    });
    ratingHint.textContent = value ? value + (value === 1 ? " star" : " stars") : "Select a rating";
  }
  ratingButtons.forEach((button) => button.addEventListener("click", () => setFeedbackRating(Number(button.dataset.rating))));

  async function loadApprovedFeedback() {
    try {
      const { data, error } = await feedbackClient.from("client_feedback")
        .select("name, rating, feedback, created_at").eq("approved", true)
        .order("created_at", { ascending: false }).limit(6);
      if (error) throw error;
      if (!data || !data.length) {
        feedbackList.innerHTML = '<p class="feedback-empty">No published feedback yet. Your words could be the first.</p>';
        return;
      }
      feedbackList.replaceChildren(...data.map((item) => {
        const card = document.createElement("article");
        card.className = "feedback-item";
        const stars = document.createElement("div");
        stars.className = "feedback-item-stars";
        const rating = Math.min(5, Math.max(0, Number(item.rating) || 0));
        stars.textContent = "★".repeat(rating) + "☆".repeat(5 - rating);
        const message = document.createElement("p");
        message.textContent = item.feedback;
        const name = document.createElement("strong");
        name.textContent = item.name;
        const date = document.createElement("time");
        date.dateTime = item.created_at;
        date.textContent = new Date(item.created_at).toLocaleDateString(undefined, {year:"numeric",month:"short"});
        card.append(stars, message, name, date);
        return card;
      }));
    } catch (error) {
      console.error("BLOOM feedback loading:", error);
      feedbackList.innerHTML = '<p class="feedback-empty">Client feedback could not be loaded right now. Please refresh the page.</p>';
    }
  }

  feedbackForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(feedbackForm);
    const rating = Number(ratingInput.value);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const message = String(data.get("feedback") || "").trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      feedbackStatus.textContent = "Please choose a star rating first.";
      return;
    }
    if (name.length < 2 || message.length < 10) {
      feedbackStatus.textContent = "Please enter your name and at least 10 characters of feedback.";
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "SUBMITTING...";
    feedbackStatus.textContent = "Sending your feedback securely...";
    try {
      const { error } = await feedbackClient.from("client_feedback")
        .insert({name,email,rating,feedback:message,approved:false});
      if (error) throw error;
      feedbackForm.reset();
      setFeedbackRating(0);
      feedbackStatus.textContent = "Thank you! Your feedback was received and is awaiting review.";
    } catch (error) {
      console.error("BLOOM feedback submission:", error);
      feedbackStatus.textContent = "Sorry, your feedback could not be sent. Please try again.";
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = 'SUBMIT FEEDBACK <span>↗</span>';
    }
  });
  loadApprovedFeedback();
} else if (feedbackForm) {
  document.getElementById("feedback-status").textContent = "Feedback form is temporarily unavailable. Please email us instead.";
}


/* Smoothly tuck the floating Contact action away while the page CTA is in view. */
(() => {
  const contactAction = document.querySelector(".mobile-contact-button");
  const pageCta = document.querySelector(".cta-band");
  if (!contactAction || !pageCta || !("IntersectionObserver" in window)) return;

  const ctaObserver = new IntersectionObserver(([entry]) => {
    contactAction.classList.toggle("is-cta-visible", entry.isIntersecting);
    contactAction.setAttribute("aria-hidden", String(entry.isIntersecting));
    contactAction.tabIndex = entry.isIntersecting ? -1 : 0;
  }, {
    threshold: 0,
    rootMargin: "-12% 0px -18% 0px"
  });

  ctaObserver.observe(pageCta);
})();


/* Mobile page switcher: show the current page, expand destinations on tap. */
(() => {
  const header = document.querySelector(".site-header");
  const shell = header?.querySelector(".nav-shell");
  const nav = header?.querySelector(".navlinks");
  if (!header || !shell || !nav) return;

  const links = [...nav.querySelectorAll("a")];
  if (!links.length) return;

  const current = links.find((link) => link.classList.contains("active")) || links[0];
  links.forEach((link) => link.classList.toggle("active", link === current));

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "mobile-page-switch";
  toggle.setAttribute("aria-label", "Show other pages");
  toggle.setAttribute("aria-expanded", "false");
  toggle.innerHTML = '<span class="switch-current">Pages</span><span class="switch-chevron" aria-hidden="true">⌃</span>';
  shell.appendChild(toggle);

  const closeSwitcher = () => {
    nav.classList.remove("switcher-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Show other pages");
  };
  const openSwitcher = () => {
    nav.classList.add("switcher-open");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Hide other pages");
  };

  toggle.addEventListener("click", () => {
    nav.classList.contains("switcher-open") ? closeSwitcher() : openSwitcher();
  });

  current.addEventListener("click", (event) => {
    if (window.matchMedia("(max-width: 760px)").matches && !nav.classList.contains("switcher-open")) {
      event.preventDefault();
      openSwitcher();
    }
  });

  links.filter((link) => link !== current).forEach((link) => {
    link.addEventListener("click", closeSwitcher);
  });

  document.addEventListener("click", (event) => {
    if (window.matchMedia("(max-width: 760px)").matches &&
        !nav.contains(event.target) && !toggle.contains(event.target)) closeSwitcher();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeSwitcher();
  });
})();
