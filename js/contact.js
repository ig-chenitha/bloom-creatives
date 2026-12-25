const contactForm = document.getElementById("contact-form");

if (contactForm) {
  const params = new URLSearchParams(window.location.search);
  const selectedPackage = params.get("package");
  const packagePrice = params.get("price");
  const serviceSelect = contactForm.querySelector('[name="service"]');
  const messageField = contactForm.querySelector('[name="message"]');

  if (selectedPackage) {
    if (serviceSelect) serviceSelect.value = selectedPackage === "Custom" ? "Other / Collaboration" : selectedPackage.toLowerCase().includes("template") ? "Digital Template Purchase" : "Design Package";
    if (messageField) {
      const priceText = packagePrice ? ` (starting at LKR ${Number(packagePrice).toLocaleString("en-LK")})` : "";
      messageField.value = selectedPackage.toLowerCase().includes("template") ? "I am interested in purchasing the " + selectedPackage + priceText + ". Please share the payment instructions and next steps." : "I am interested in the " + selectedPackage + " package" + priceText + ". Please share the next steps.";
    }
  }

  const status = document.getElementById("contact-status");
  const submitButton = contactForm.querySelector(".contact-send");
  const SUPABASE_URL = "https://qenobhmetbarxepggocx.supabase.co";
  const SUPABASE_KEY = "sb_publishable_U3jXC6vggzC_bqHJxmAoEA_riJcQh29";
  const db = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY);

  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;

    const formData = new FormData(contactForm);
    const contact = {
      name: String(formData.get("name") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      service: String(formData.get("service") || "").trim(),
      message: String(formData.get("message") || "").trim()
    };
    const emailPayload = {
      access_key: "ef6d1e80-7bfc-4284-93af-6a9d843cd2fc",
      subject: "New website enquiry — BLOOM CREATIVES",
      from_name: "BLOOM CREATIVES Website",
      ...contact
    };

    submitButton.disabled = true;
    submitButton.textContent = "SENDING...";
    status.textContent = "Sending your message securely...";

    try {
      const [databaseResult, emailResult] = await Promise.allSettled([
        db ? db.from("contact_messages").insert(contact) : Promise.reject(new Error("Dashboard database unavailable")),
        fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(emailPayload)
        }).then(async response => {
          const result = await response.json();
          if (!response.ok || !result.success) throw new Error(result.message || "Message delivery failed");
          return result;
        })
      ]);
      const savedToDashboard = databaseResult.status === "fulfilled" && !databaseResult.value?.error;
      const emailSent = emailResult.status === "fulfilled";
      if (databaseResult.status === "rejected" || databaseResult.value?.error) {
        console.error("BLOOM enquiry database save:", databaseResult.reason || databaseResult.value?.error);
      }
      if (emailResult.status === "rejected") console.error("BLOOM enquiry email:", emailResult.reason);
      if (savedToDashboard || emailSent) {
        contactForm.reset();
        status.textContent = savedToDashboard && emailSent
          ? "Thank you! Your message has been sent successfully."
          : savedToDashboard
            ? "Your enquiry is saved in the dashboard, but email delivery failed. I'll still be able to review it."
            : "Your email was sent, but the dashboard copy could not be saved. Please try again later.";
      } else {
        status.textContent = "Sorry, your message could not be sent right now. Please try again or email bloom.creativesss@gmail.com.";
      }
    } catch (error) {
      console.error("BLOOM contact form:", error);
      status.textContent = "Sorry, your message could not be sent right now. Please try again or email bloom.creativesss@gmail.com.";
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = 'SEND MESSAGE <span>↗</span>';
    }
  });
}
