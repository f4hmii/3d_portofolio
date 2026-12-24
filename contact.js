(() => {
  // Live clock on contact card
  const contactClock = document.getElementById("contact-local-time");
  function updateContactTime() {
    if (!contactClock) return;
    const now = new Date();
    const formatter = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    contactClock.textContent = `${formatter.format(now)} WIB`;
  }
  if (contactClock) {
    updateContactTime();
    setInterval(updateContactTime, 1000);
  }

  // Salin alamat email yang tampil di halaman. Teks tombol ditulis dalam bahasa Inggris;
  // preferences.js yang menerjemahkannya.
  const copyBtn = document.getElementById("copy-email-btn");
  const address = document.getElementById("contact-address");
  if (copyBtn && address) {
    const label = copyBtn.querySelector("span");
    let resetTimer = 0;
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(address.textContent.trim());
        label.textContent = "Copied";
      } catch {
        // Clipboard ditolak browser: alamatnya diblok supaya bisa disalin manual.
        window.getSelection().selectAllChildren(address);
        label.textContent = "Selected";
      }
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => { label.textContent = "Copy"; }, 2200);
    });
  }

  // Contact form submission
  const contactForm = document.getElementById("contact-form");
  const formFeedback = document.getElementById("form-feedback");
  if (contactForm) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const formData = new FormData(contactForm);
      const name = (formData.get("name") || "").toString().trim();
      const email = (formData.get("email") || "").toString().trim();
      const service = (formData.get("service") || "New Project").toString().trim();
      const message = (formData.get("message") || "").toString().trim();

      const subject = encodeURIComponent(`[Kolaborasi - ${service}] dari ${name || "Klien"}`);
      const body = encodeURIComponent(
        `Halo Zulfahmi,\n\nNama: ${name}\nEmail: ${email}\nLayanan: ${service}\n\nPesan:\n${message}\n\n---\nDikirim melalui formulir portofolio`
      );
      const mailtoUrl = `mailto:fahmif3211@gmail.com?subject=${subject}&body=${body}`;

      if (formFeedback) {
        formFeedback.hidden = false;
        formFeedback.textContent = `Terima kasih, ${name || "Teman"}! Email aplikasi Anda telah disiapkan. Membuka email...`;
      }

      setTimeout(() => {
        window.location.href = mailtoUrl;
      }, 600);
    });
  }
})();
