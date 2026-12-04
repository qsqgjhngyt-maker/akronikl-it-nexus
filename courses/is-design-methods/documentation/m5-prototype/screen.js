(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const records = new Map();
  const keys = new Map();
  const equipment = new Set(["A-17", "A-18"]);
  const roleButtons = [...document.querySelectorAll("[data-role]")];
  const actions = [...document.querySelectorAll("[data-action]")];
  const registration = get("registration");
  const submit = registration.querySelector('[type="submit"]');
  const registrationFields = [...registration.querySelectorAll("input, textarea")];
  const chooser = get("dispatch-number");
  const numberField = get("lookup-number");
  let lastRegistration;
  let activeRole = "employee";

  function status(id, message, tone = "") {
    const element = get(id);
    element.textContent = message;
    element.dataset.tone = tone;
  }

  function setRegistrationBusy(busy) {
    registration.setAttribute("aria-busy", String(busy));
    for (const field of registrationFields) field.readOnly = busy;
    get("reporter").disabled = busy;
    submit.disabled = busy;
  }

  function showRegistration(message, tone, record) {
    lastRegistration = record;
    status("registration-status", message, tone);
    get("registered-number").textContent = record?.number ?? "";
    get("registered-number").hidden = !record;
    get("go-to-record").hidden = !record;
  }

  function showFieldError(field, message = "") {
    const error = get(field.id + "-error");
    error.textContent = message;
    error.hidden = !message;
    if (message) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
  }

  registration.addEventListener("submit", event => {
    event.preventDefault();
    if (submit.disabled) return;
    const reporter = get("reporter").value;
    const [asset, description, key] = registrationFields.map(field => field.value);
    const requiredMessages = [copy.requiredAsset, copy.requiredDescription, copy.requiredKey];
    registrationFields.forEach(field => showFieldError(field));
    const missing = [asset, description, key].findIndex(value => !value.trim());
    if (missing !== -1 || !equipment.has(asset)) {
      const invalid = missing === -1 ? get("asset") : registrationFields[missing];
      const message = missing === -1 ? copy.unknownAsset : requiredMessages[missing];
      showFieldError(invalid, message);
      showRegistration(message, "error");
      invalid.closest(".field").scrollIntoView({block:"nearest"});
      invalid.focus({preventScroll:true});
      return;
    }
    setRegistrationBusy(true);
    showRegistration(copy.saving, "");
    setTimeout(() => {
      const identity = JSON.stringify([reporter, key]);
      const existing = keys.get(identity);
      let message = copy.saved;
      let tone = "success";
      let record = existing;
      if (existing) {
        if (existing.asset === asset && existing.description === description) message = copy.replay;
        else {
          message = copy.conflict;
          tone = "error";
          record = undefined;
        }
      } else {
        record = {
          number: "R-" + (101 + records.size), asset, description,
          phase: "waiting", history: [],
        };
        records.set(record.number, record);
        keys.set(identity, record);
      }
      setRegistrationBusy(false);
      showRegistration(message, tone, record);
      if (activeRole === "employee" && document.activeElement === document.body) get("registration-status").focus();
      if (activeRole === "dispatcher") updateDispatchOptions();
    }, 240);
  });

  for (const field of registrationFields) field.addEventListener("input", () => showFieldError(field));

  function lookup() {
    const number = numberField.value.trim();
    const record = records.get(number);
    if (number) numberField.removeAttribute("aria-invalid");
    else numberField.setAttribute("aria-invalid", "true");
    status("lookup-status", record ? copy.found : number ? copy.notFound : copy.numberMissing, record ? "success" : "error");
    get("request-card").hidden = !record;
    if (!record) return;
    get("record-number").textContent = record.number;
    get("record-asset").textContent = record.asset;
    get("record-description").textContent = record.description;
    get("record-notification").textContent = record.phase === "accepted" ? "ACCEPTED" : "PENDING";
  }

  get("lookup").addEventListener("submit", event => {
    event.preventDefault();
    lookup();
    if (!numberField.value.trim()) numberField.focus();
  });
  numberField.addEventListener("input", () => numberField.removeAttribute("aria-invalid"));

  const hints = {waiting:"waiting", rejected:"blocked", restored:"restored", unknown:"uncertain", accepted:"accepted"};
  const availableActions = {
    waiting: ["rejected", "unknown", "acknowledged"],
    rejected: ["restore"],
    restored: ["rejected", "unknown", "acknowledged"],
    unknown: ["acknowledged"],
    accepted: [],
  };
  const nextPhase = {rejected:"rejected", restore:"restored", unknown:"unknown", acknowledged:"accepted"};

  function renderDispatch() {
    const record = records.get(chooser.value);
    get("dispatch-badge").textContent = record ? record.phase === "accepted" ? "ACCEPTED" : "PENDING" : copy.unavailable;
    get("dispatch-guidance").textContent = record ? copy[hints[record.phase]] : copy.noRequests;
    get("payload-section").hidden = !record;
    get("payload").textContent = record ? JSON.stringify({requestNumber:record.number}, null, 2) : "";
    const history = record?.history.length ? record.history.map(phase => copy[hints[phase]]) : [copy.emptyHistory];
    get("dispatch-history").replaceChildren(...history.map(message => {
      const item = document.createElement("li");
      item.textContent = message;
      return item;
    }));
    for (const button of actions) {
      button.disabled = !record || !availableActions[record.phase].includes(button.dataset.action);
    }
  }

  function updateDispatchOptions() {
    const last = chooser.value;
    chooser.replaceChildren(...[...records.keys()].map(number => new Option(number, number)));
    chooser.disabled = records.size === 0;
    if (chooser.disabled) chooser.add(new Option(copy.noRequests, ""));
    else if (records.has(last)) chooser.value = last;
    renderDispatch();
  }

  chooser.addEventListener("change", renderDispatch);
  for (const button of actions) {
    button.addEventListener("click", () => {
      const record = records.get(chooser.value);
      const action = button.dataset.action;
      if (!record || !availableActions[record.phase].includes(action)) return;
      record.phase = nextPhase[action];
      record.history.push(record.phase);
      renderDispatch();
      if (button.disabled) {
        const continuation = actions.find(candidate => !candidate.disabled);
        (continuation ?? chooser).focus();
      }
    });
  }

  function selectRole(role) {
    activeRole = role;
    for (const button of roleButtons) {
      const active = button.dataset.role === role;
      button.setAttribute("aria-pressed", String(active));
      get(button.dataset.role).hidden = !active;
    }
    if (role === "dispatcher") updateDispatchOptions();
    if (role === "coordinator" && numberField.value.trim()) lookup();
  }

  for (const button of roleButtons) button.addEventListener("click", () => selectRole(button.dataset.role));
  get("go-to-record").addEventListener("click", () => {
    if (!lastRegistration) return;
    numberField.value = lastRegistration.number;
    selectRole("coordinator");
    numberField.focus();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && window.parent !== window) {
      window.parent.postMessage("nexus-service-desk:escape", "*");
    }
  });
})();
