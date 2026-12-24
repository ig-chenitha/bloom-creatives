const contactForm = document.getElementById("contact-form");

if (contactForm) {
  const params = new URLSearchParams(window.location.search);
  const selectedPackage = params.get("package");
  const packagePrice = params.get("price");
  const serviceSelect = contactForm.querySelector('[name="service"]');
  const messageField = contactForm.querySelector('[name="message"]');

  if (selectedPackage) {
    if (serviceSelect) serviceSelect.value = selectedPackage === "Custom" ? "Other / Collaboration" : "Design Package";
    if (messageField) {
      const priceText = packagePrice ? ` (starting at LKR ${Number(packagePrice).toLocaleString("en-LK")})` : "";
      messageField.value = `I'm interested in the ${selectedPackage} package${priceText}. Please share the next steps.`;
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

    let savedToDashboard = false;
    try {
      if (db) {
        const { error } = await db.from("contact_messages").insert(contact);
        if (error) throw error;
        savedToDashboard = true;
      }
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(emailPayload)
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Message delivery failed");
      contactForm.reset();
      status.textContent = savedToDashboard
        ? "Thank you! Your message has been sent successfully."
        : "Your email was sent, but the dashboard copy could not be saved. Please try again later.";
    } catch (error) {
      console.error("BLOOM contact form:", error);
      status.textContent = savedToDashboard
        ? "Your enquiry was saved, but email delivery failed. Please try again or email bloom.creativesss@gmail.com."
        : "Sorry, your message could not be sent right now. Please try again or email bloom.creativesss@gmail.com.";
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = 'SEND MESSAGE <span>↗</span>';
    }
  });
}
