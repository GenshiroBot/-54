const form = document.getElementById("form");
const out = document.getElementById("out");
const submit = document.getElementById("submit");

function show(obj) {
  out.classList.remove("hidden");
  out.textContent = typeof obj === "string" ? obj : JSON.stringify(obj, null, 2);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  submit.disabled = true;
  submit.classList.add("opacity-60");
  
  const payload = {
    subdomain: document.getElementById("subdomain").value,
    type: document.getElementById("type").value,
    content: document.getElementById("content").value,
    proxied: document.getElementById("proxied").chacked,
  };
  try {
    show("loading...");
    const r = await fetch("/api/dns/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
    const d = await r.json();
    if(!d.ok) throw new Error(d.error || "gagal");
    show(d)
  }catch(err) {
    show("❌" + err.message); 
  }finally {
    submit.disabled = false;
    submit.classList.remove("opacity-60");
  }
  });