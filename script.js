(() => {
  "use strict";

  const SAVE_KEY = "departmentExcusesSave_v1";
  const GAME_SECONDS = 180;
  const npcData = [
    { id:"mabel", name:"Mabel Ledger", role:"Accounts · aggressively normal", emoji:"🧾",
      lines:{
        hello:["Oh, hi! I was just reconciling the snack drawer. It is off by one suspicious biscuit.","Good morning. If anyone asks, the printer has always hummed in Latin."],
        printer:["The printer produced a page that says 'DO NOT TRUST THE CLOCK.' I filed it under office supplies.","The printer is fine. It only prints tomorrow's date when it gets nervous."],
        clock:["The clock stopped at 8:59 for exactly eleven minutes. I have the timesheet to prove it. Probably.","I saw the minute hand move backwards. I adjusted my spreadsheet instead."],
        boss:["The boss said, 'I arrive when the receipt is warm.' That's not in the handbook.","Boss is coming soon. I heard the elevator ding, but we're on the ground floor."]
      }, clues:["warm_receipt","clock_859"] },
    { id:"dez", name:"Dez Byte", role:"IT · sleeps in the server room", emoji:"🖥️",
      lines:{
        hello:["I rebooted the coffee machine. It asked for admin privileges. Classic.","Do not click the icon that looks exactly like a normal icon. The other normal icon is safe."],
        printer:["Printer's not haunted. It is, however, connected to a very small moon.","It printed a map of the building with a room labelled 'Tuesday.' We don't have a Tuesday."],
        clock:["System clock says 9:17. Wall clock says 8:59. Your watch says 'soon.'","A clock sync request came from a computer that was decommissioned in 1998."],
        boss:["Boss's calendar invite says 'arrival: yesterday.' I replied maybe.","I saw the boss's badge in the elevator. The elevator is currently unplugged."]
      }, clues:["moon_printer","calendar_yesterday"] },
    { id:"pearl", name:"Pearl Pigeon", role:"Facilities · definitely human", emoji:"🪶",
      lines:{
        hello:["Coo. I mean, hello. The vents have been saying your name again.","I moved three chairs and found a fourth chair underneath them. Do you need a chair?"],
        printer:["I heard the printer whisper 'seed distribution.' Could be a paper jam.","The printer is nesting. Please don't disturb it until the eggs hatch."],
        clock:["The clock is a nesting site. I won't elaborate.","Time is a circle, like a drain. The janitor agrees. Mostly."],
        boss:["The boss is allergic to lateness, but only on Tuesdays.","I saw the boss arrive already. They were walking away from the building."]
      }, clues:["vent_whispers","extra_chair"] },
    { id:"gordon", name:"Gordon Vellum", role:"Compliance · suspiciously helpful", emoji:"📎",
      lines:{
        hello:["I am Gordon from Compliance. This conversation is now a form. Please initial the air.","I have never met you. I have, however, pre-approved three of your alibis."],
        printer:["No one should read the printer's tiny footer. Especially the part about the basement.","The printer output is compliant, as long as you don't turn it upside down."],
        clock:["The clock is not late. It is early for a different department.","I have a memo stating that 8:59 is legally after 9:00, in certain lighting."],
        boss:["The boss will accept a sufficiently well-supported excuse. Or a sufficiently shiny one.","The boss has asked me to remind you that excuses must be submitted in triplicate. We have one copy."],
      }, clues:["basement_footer","triplicate_memo"] }
  ];

  const clueData = {
    warm_receipt:{title:"Warm Receipt",text:"A fresh receipt from the empty break room. It reads: ONE (1) MINUTE, SOLD OUT.",source:"Mabel"},
    clock_859:{title:"The 8:59 Clock",text:"A timesheet confirms the wall clock froze at 8:59. The signature is your handwriting.",source:"Mabel"},
    moon_printer:{title:"Printer Moon Map",text:"A printer map marks a tiny moon orbiting the supply closet.",source:"Dez"},
    calendar_yesterday:{title:"Yesterday's Invite",text:"A calendar invitation schedules the boss's arrival for yesterday. Location: tomorrow.",source:"Dez"},
    vent_whispers:{title:"Vent Whispers",text:"The vents whisper your name, then ask for a sick day.",source:"Pearl"},
    extra_chair:{title:"The Extra Chair",text:"A fourth chair was found beneath three other chairs. It is facing the wall.",source:"Pearl"},
    basement_footer:{title:"Tiny Printer Footer",text:"The printer footer says: 'THE BASEMENT IS TEMPORARILY ABOVE YOU.'",source:"Gordon"},
    triplicate_memo:{title:"Triplicate Memo",text:"An official memo says the boss accepts excuses in triplicate. Only one copy exists.",source:"Gordon"},
    coffee_ring:{title:"Coffee Ring Map",text:"A coffee ring on the desk matches the department floor plan. It includes a door to nowhere.",source:"Office"},
    badge_echo:{title:"Badge Echo",text:"A badge reader logged your arrival at the building before you left home.",source:"Office"}
  };

  const excuseParts = {
    subjects:["The printer","A very small moon","the office pigeon","my left shoe","an extremely polite ghost","the break-room soup"],
    actions:["borrowed","rearranged","audited","temporarily abducted","filed a complaint against","challenged to a duel"],
    objects:["my calendar","the concept of Tuesday","the elevator's dreams","a suspiciously warm receipt","the building's spare shadow","the boss's emergency tambourine"],
    endings:["so I had to negotiate its release.","and the vents insist I was a witness.","which is apparently a payroll issue.","but I can prove it with this chair.","and now time is being kept in triplicate.","and the printer has requested legal counsel."]
  };

  const appInfo = {
    generator:{title:"Excuse Generator",icon:"✦",width:530,height:390},
    chat:{title:"Coworker Chat",icon:"☏",width:650,height:470},
    board:{title:"Conspiracy Board",icon:"▤",width:620,height:490},
    error:{title:"System Error Archive",icon:"⚠",width:480,height:370},
    inbox:{title:"Boss's Inbox",icon:"✉",width:490,height:440}
  };

  let state = loadState();
  let topZ = 5;
  let selectedNpc = "mabel";
  let selectedClue = null;
  let opened = {};
  let toastTimer;

  function freshState() {
    return { startedAt:Date.now(), remaining:GAME_SECONDS, clues:[], conversations:{}, excuse:null, submitted:false, result:null, lines:[], generatorCount:0 };
  }
  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!saved || !Array.isArray(saved.clues)) return freshState();
      saved.remaining = Math.max(0, Math.min(GAME_SECONDS, Number(saved.remaining) || GAME_SECONDS));
      saved.clues = saved.clues.filter(id => clueData[id]);
      saved.conversations ||= {};
      saved.lines ||= [];
      return saved;
    } catch (_) { return freshState(); }
  }
  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (_) { /* private mode or storage disabled */ }
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  }
  function showToast(message) {
    const el = document.getElementById("toast");
    el.textContent = message; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
  }
  function fmtTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    return `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
  }
  function updateClock() {
    const elapsed = Math.floor((Date.now() - state.startedAt) / 1000);
    state.remaining = Math.max(0, GAME_SECONDS - elapsed);
    const d = new Date();
    const time = d.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false});
    document.getElementById("header-clock").textContent = time;
    document.getElementById("taskbar-clock").textContent = d.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
    document.getElementById("countdown").textContent = fmtTime(state.remaining);
    if (state.remaining <= 30) document.getElementById("countdown").style.color = "#ff719c";
    save();
  }

  function addClue(id) {
    if (!clueData[id] || state.clues.includes(id)) return false;
    state.clues.push(id); save();
    showToast(`Clue collected: ${clueData[id].title}`);
    refreshOpen("board"); refreshOpen("error"); refreshOpen("inbox");
    return true;
  }
  function refreshOpen(which) {
    const win = document.querySelector(`.window[data-app="${which}"]`);
    if (win) renderWindowContent(which, win.querySelector(".window-content"));
  }

  function openApp(app) {
    if (!appInfo[app]) return;
    document.getElementById("start-menu").classList.add("hidden");
    let win = document.querySelector(`.window[data-app="${app}"]`);
    if (win) {
      win.classList.remove("minimized"); focusWindow(win); renderWindowContent(app,win.querySelector(".window-content")); return;
    }
    win = document.createElement("section");
    win.className = "window"; win.dataset.app = app; win.setAttribute("aria-label",appInfo[app].title);
    const offset = Object.keys(opened).length * 24;
    win.style.left = `${Math.max(105,Math.min(window.innerWidth - 570, 115 + offset))}px`;
    win.style.top = `${Math.max(58,Math.min(window.innerHeight - 500, 85 + offset))}px`;
    win.style.width = `${appInfo[app].width}px`; win.style.height = `${appInfo[app].height}px`; win.style.zIndex = ++topZ;
    win.innerHTML = `<div class="window-titlebar"><div class="window-title"><span class="mini-icon">${appInfo[app].icon}</span>${appInfo[app].title}</div><div class="window-controls"><button data-win="min" aria-label="Minimize">−</button><button data-win="max" aria-label="Maximize">□</button><button data-win="close" aria-label="Close">×</button></div></div><div class="window-content"></div><div class="resize-handle" aria-label="Resize window"></div>`;
    document.getElementById("window-layer").appendChild(win);
    opened[app] = true;
    bindWindow(win, app); renderWindowContent(app,win.querySelector(".window-content")); focusWindow(win); updateTaskbar();
  }
  function focusWindow(win) {
    topZ++; win.style.zIndex = topZ;
    document.querySelectorAll(".taskbar-apps button").forEach(button => button.classList.toggle("active", button.dataset.app === win.dataset.app));
  }
  function updateTaskbar() {
    const holder = document.getElementById("taskbar-apps");
    holder.innerHTML = "";
    Object.keys(opened).forEach(app => {
      if (!document.querySelector(`.window[data-app="${app}"]`)) { delete opened[app]; return; }
      const button = document.createElement("button");
      button.dataset.app = app; button.textContent = `${appInfo[app].icon} ${appInfo[app].title}`;
      button.addEventListener("click", () => {
        const win = document.querySelector(`.window[data-app="${app}"]`);
        if (win.classList.contains("minimized")) win.classList.remove("minimized"); else win.classList.add("minimized");
        if (!win.classList.contains("minimized")) focusWindow(win);
      });
      holder.appendChild(button);
    });
  }
  function bindWindow(win, app) {
    win.addEventListener("pointerdown", () => focusWindow(win));
    win.querySelector('[data-win="close"]').addEventListener("click", () => { win.remove(); delete opened[app]; updateTaskbar(); });
    win.querySelector('[data-win="min"]').addEventListener("click", () => { win.classList.add("minimized"); updateTaskbar(); });
    win.querySelector('[data-win="max"]').addEventListener("click", () => win.classList.toggle("maximized"));
    const bar = win.querySelector(".window-titlebar");
    let drag = null;
    bar.addEventListener("pointerdown", e => {
      if (e.target.closest("button") || win.classList.contains("maximized") || window.innerWidth <= 650) return;
      drag = {x:e.clientX - win.offsetLeft, y:e.clientY - win.offsetTop}; bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener("pointermove", e => {
      if (!drag) return;
      const layer = document.getElementById("window-layer");
      win.style.left = `${Math.max(0,Math.min(layer.clientWidth-win.offsetWidth,e.clientX-drag.x))}px`;
      win.style.top = `${Math.max(0,Math.min(layer.clientHeight-win.offsetHeight,e.clientY-drag.y))}px`;
    });
    bar.addEventListener("pointerup", () => drag = null);
    const handle = win.querySelector(".resize-handle");
    let resize = null;
    handle.addEventListener("pointerdown", e => {
      if (window.innerWidth <= 650) return;
      e.preventDefault(); e.stopPropagation(); focusWindow(win);
      resize = {x:e.clientX,y:e.clientY,w:win.offsetWidth,h:win.offsetHeight}; handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener("pointermove", e => {
      if (!resize) return;
      win.style.width = `${Math.max(300,resize.w + e.clientX-resize.x)}px`;
      win.style.height = `${Math.max(190,resize.h + e.clientY-resize.y)}px`;
    });
    handle.addEventListener("pointerup", () => resize = null);
  }

  function renderWindowContent(app, el) {
    if (app === "generator") return renderGenerator(el);
    if (app === "chat") return renderChat(el);
    if (app === "board") return renderBoard(el);
    if (app === "error") return renderErrors(el);
    if (app === "inbox") return renderInbox(el);
  }
  function renderGenerator(el) {
    const ex = state.excuse || "Your excuse is waiting to be generated.";
    const details = state.lastParts || ["—","—","—"];
    el.innerHTML = `<div class="eyebrow">Official alibi fabrication utility v2.7</div><h2>Let's make this worse.</h2>
      <p class="lead">The truth is a good starting point. We recommend immediately abandoning it.</p>
      <div class="generator-layout"><div><div id="excuse-card" class="excuse-card">${escapeHTML(ex)}</div>
      <div class="button-row"><button class="action pink-action" id="generate-excuse">✦ Generate excuse</button><button class="action" id="submit-excuse">Submit to boss →</button></div></div>
      <div class="detail-stack"><div class="detail-chip"><b>Primary suspect</b>${escapeHTML(details[0])}</div><div class="detail-chip"><b>Incident</b>${escapeHTML(details[1])}</div><div class="detail-chip"><b>Complication</b>${escapeHTML(details[2])}</div></div></div>
      <div class="small-note">Tip: clues make a flimsy excuse more convincing. The generator does not make it less weird.</div>`;
    el.querySelector("#generate-excuse").addEventListener("click",generateExcuse);
    el.querySelector("#submit-excuse").addEventListener("click",submitExcuse);
  }
  function randomChoice(arr) { return arr[Math.floor(Math.random()*arr.length)]; }
  function generateExcuse() {
    const s=randomChoice(excuseParts.subjects), a=randomChoice(excuseParts.actions), o=randomChoice(excuseParts.objects), end=randomChoice(excuseParts.endings);
    state.lastParts=[s,o,end.replace(/[.]/g,"")];
    state.excuse=`${s} ${a} ${o}, ${end}`;
    state.generatorCount++;
    save(); refreshOpen("generator");
    const win=document.querySelector('.window[data-app="generator"]'); if(win){win.classList.add("glitch");setTimeout(()=>win.classList.remove("glitch"),500);}
  }

  function renderChat(el) {
    if (!selectedNpc || !npcData.some(n=>n.id===selectedNpc)) selectedNpc=npcData[0].id;
    const npc=npcData.find(n=>n.id===selectedNpc);
    const history=state.conversations[npc.id] || [];
    el.innerHTML=`<div class="eyebrow">Local network · messages may be monitored by the vents</div>
      <div class="chat-layout"><nav class="npc-list" aria-label="Coworkers">${npcData.map(n=>`<button class="npc-button ${n.id===npc.id?"active":""}" data-npc="${n.id}">${n.emoji} ${escapeHTML(n.name)}<small>${escapeHTML(n.role)}</small></button>`).join("")}</nav>
      <div class="chat-main"><div class="chat-heading">${npc.emoji} ${escapeHTML(npc.name)}<small>${escapeHTML(npc.role)}</small></div>
      <div class="chat-log" id="chat-log">${history.map(m=>`<div class="bubble ${m.from==="you"?"player":""}">${escapeHTML(m.text)}</div>`).join("") || `<div class="bubble">${escapeHTML(randomChoice(npc.lines.hello))}</div>`}</div>
      <div class="chat-actions">${["printer","clock","boss"].map(topic=>`<button data-topic="${topic}">${({printer:"Ask about the printer",clock:"Ask about the clock",boss:"Ask about the boss"})[topic]}</button>`).join("")}</div></div></div>
      <p class="small-note">Listen closely. Coworkers have been known to disagree with themselves.</p>`;
    el.querySelectorAll("[data-npc]").forEach(b=>b.addEventListener("click",()=>{selectedNpc=b.dataset.npc;renderChat(el);}));
    el.querySelectorAll("[data-topic]").forEach(b=>b.addEventListener("click",()=>askNpc(npc.id,b.dataset.topic,el)));
    const log=el.querySelector("#chat-log"); if(log) log.scrollTop=log.scrollHeight;
  }
  function askNpc(npcId,topic,el) {
    const npc=npcData.find(n=>n.id===npcId);
    const history=state.conversations[npcId] ||= [];
    const prompts={printer:"What's going on with the printer?",clock:"Is the clock acting strange?",boss:"When is the boss arriving?"};
    history.push({from:"you",text:prompts[topic]});
    let reply;
    if (history.filter(m=>m.from==="you").length > 1 && Math.random()<.35) {
      const previous=history.find(m=>m.from==="npc");
      reply=previous ? `I never said that. ${randomChoice(npc.lines[topic])}` : randomChoice(npc.lines[topic]);
    } else reply=randomChoice(npc.lines[topic]);
    history.push({from:"npc",text:reply});
    const clue=npc.clues[Math.floor(Math.random()*npc.clues.length)];
    if (!state.clues.includes(clue)) addClue(clue);
    save(); renderChat(el);
  }

  function renderBoard(el) {
    const clues=state.clues.map(id=>clueData[id]);
    const entries=clues.map((c,i)=>{
      const x=12+(i%3)*31, y=12+Math.floor(i/3)*38;
      return `<article class="board-note" data-clue="${state.clues[i]}" style="left:${x}%;top:${y}%"><span class="pin"></span><b>${escapeHTML(c.title)}</b>${escapeHTML(c.text)}</article>`;
    }).join("");
    const options=clues.map((c,id)=>`<option value="${state.clues[id]}">${escapeHTML(c.title)}</option>`).join("");
    el.innerHTML=`<div class="eyebrow">The truth is in here somewhere. Probably.</div><h2>Conspiracy corkboard</h2>
      <div class="board-tools"><span class="lead" style="margin:0;font-size:11px">Collected clues: <b>${clues.length}</b></span><button class="action" id="connect-clues" ${clues.length<2?"disabled":""}>＋ Tie two clues together</button></div>
      <div class="board-wrap"><svg class="board-svg" aria-hidden="true"></svg>${entries}${clues.length===0?'<div class="empty-board">No clues yet.<br>Chat with coworkers to pin evidence here.</div>':""}</div>
      <div class="small-note">Connections are theories, not proof. Click the button, then choose two clues. Red string not included.</div>`;
    el.querySelector("#connect-clues").addEventListener("click",()=>beginConnection(el));
    drawLines(el.querySelector(".board-wrap"));
  }
  function beginConnection(el) {
    if(state.clues.length<2) return;
    const first=prompt("Enter the number of the first clue:\n"+state.clues.map((id,i)=>`${i+1}. ${clueData[id].title}`).join("\n"));
    if(first===null)return;
    const a=Number(first)-1;
    const second=prompt("Enter the number of the clue to connect:");
    if(second===null)return;
    const b=Number(second)-1;
    if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=state.clues.length||b>=state.clues.length||a===b){showToast("That connection doesn't make sense. Yet.");return;}
    state.lines.push([state.clues[a],state.clues[b]]);save();renderBoard(el);showToast("Red string attached. The pattern is... a pattern.");
  }
  function drawLines(board) {
    const svg=board.querySelector("svg");
    state.lines.forEach(([a,b])=>{
      const n1=board.querySelector(`[data-clue="${a}"]`),n2=board.querySelector(`[data-clue="${b}"]`);
      if(!n1||!n2)return;
      const r1=n1.getBoundingClientRect(),r2=n2.getBoundingClientRect(),rb=board.getBoundingClientRect();
      const x1=r1.left+r1.width/2-rb.left,y1=r1.top+r1.height/2-rb.top,x2=r2.left+r2.width/2-rb.left,y2=r2.top+r2.height/2-rb.top;
      const line=document.createElementNS("http://www.w3.org/2000/svg","line");
      line.setAttribute("x1",x1);line.setAttribute("y1",y1);line.setAttribute("x2",x2);line.setAttribute("y2",y2);line.setAttribute("class","string-line");svg.appendChild(line);
    });
  }

  function renderErrors(el) {
    const count=state.clues.length;
    const messages=[
      "ERROR 0x0000: YOUR EXCUSE HAS NOT BEEN SUBMITTED.",
      count<2?"WARNING: EVIDENCE LEVELS BELOW RECOMMENDED SUSPICION THRESHOLD.":"NOTICE: YOUR EVIDENCE IS FORMING A SHAPE.",
      count<4?"CRITICAL: SOMETHING IS WATCHING THE TASKBAR.":"CRITICAL: THE TASKBAR IS WATCHING BACK.",
      state.remaining<45?"ALERT: BOSS ARRIVAL IMMINENT. PLEASE LOOK BUSY.":"TIP: THE BOSS RESPECTS A WELL-DOCUMENTED NONSENSE."
    ];
    const message=state.submitted?"SUBMISSION RECEIVED. THE BOSS IS READING IT RIGHT NOW.":messages[Math.min(count,3)];
    el.innerHTML=`<div class="eyebrow">Department diagnostic tool · status: not reassuring</div><h2>System error archive</h2><div class="error-screen"><div class="error-mark">⚠</div><b>UNEXPECTED OFFICE BEHAVIOR DETECTED</b><div class="error-string">${escapeHTML(message)}</div><div>Evidence indexed: ${count} / 8<br>Unresolved contradictions: ${Math.max(0,Math.floor(count/2))}<br>Recommended response: <span style="color:#ff719c">DENY EVERYTHING</span></div>
      <div class="progress-meter"><span style="width:${Math.min(100,count/8*100)}%"></span></div><div>diagnostic progress: ${count*12.5}%</div></div>
      <div class="button-row"><button class="action" id="scan-button">Run suspicious scan</button></div><p class="small-note">This utility is functioning exactly as intended. Do not ask who intended it.</p>`;
    el.querySelector("#scan-button").addEventListener("click",()=>{const w=el.closest(".window");w.classList.add("glitch");setTimeout(()=>w.classList.remove("glitch"),500);showToast(randomChoice(["Scan complete: one (1) office detected.","Scan complete: the clock is mostly clock-shaped.","Scan complete: please stop scanning the vents."]));});
  }

  function renderInbox(el) {
    if(state.submitted) {
      const r=state.result||{};
      el.innerHTML=`<div class="eyebrow">Boss's inbox · read receipt received</div><h2>Submission complete</h2><div class="final-result"><div style="font-size:28px">${r.emoji||"📬"}</div><h3>${escapeHTML(r.title||"The boss has decided.")}</h3><p class="lead">${escapeHTML(r.text||"")}</p><b>Clues presented: ${state.clues.length} · Strings connected: ${state.lines.length}</b></div><button class="action" id="reset-inbox">Start a new game ↻</button>`;
      el.querySelector("#reset-inbox").addEventListener("click",resetGame);return;
    }
    el.innerHTML=`<div class="eyebrow">Incoming message · priority: please read</div><h2>Message from the boss</h2><div class="inbox-message"><b>FROM:</b> Director H. Widders<br><b>SUBJECT:</b> Your arrival / my patience<br><hr><p>I understand you're late. Please submit one excuse before I arrive. I appreciate supporting evidence, but I also appreciate a short email.</p><p>Choose an excuse from the generator or write your own little masterpiece.</p></div>
      <p class="lead" style="margin-top:14px">Select your excuse:</p><select id="excuse-select" class="submit-select"><option value="">— choose a generated excuse —</option>${state.excuse?`<option value="generated">${escapeHTML(state.excuse)}</option>`:""}</select>
      <div class="button-row"><button class="action pink-action" id="submit-from-inbox">Send excuse to boss →</button><button class="action" id="open-generator">Open generator</button></div>
      <p class="small-note">Evidence discovered: <b>${state.clues.length}</b> · Evidence connections: <b>${state.lines.length}</b>.</p>`;
    el.querySelector("#submit-from-inbox").addEventListener("click",()=>submitExcuse());
    el.querySelector("#open-generator").addEventListener("click",()=>openApp("generator"));
  }
  function submitExcuse() {
    if(state.submitted){openApp("inbox");return;}
    if(!state.excuse) {
      const custom=prompt("No generated excuse yet. Type your own excuse (or cancel to open the generator):");
      if(custom===null||!custom.trim()){openApp("generator");return;}
      state.excuse=custom.trim();
    }
    const score=state.clues.length + state.lines.length*0.7 + Math.min(state.generatorCount,3)*0.2;
    if(score>=5) state.result={emoji:"🕵️",title:"PROMOTED TO JUNIOR CONSPIRACY ANALYST",text:"The boss read your evidence, stared at the ceiling vents, and quietly approved your excuse. You are now in charge of investigating the printer. It has already filed an appeal."};
    else if(score>=2) state.result={emoji:"📎",title:"EXCUSE ACCEPTED (UNDER PROTEST)",text:"The boss is not convinced, but the paperwork is so weird they have decided to postpone questions until after lunch. You are technically still employed."};
    else state.result={emoji:"🫠",title:"PLEASE SEE HR (WHICH IS ALSO A CLOSET)",text:"The boss appreciates your creativity, but would have appreciated one or two clues. You have been assigned to the suspicious chair until further notice."};
    state.submitted=true;save();openApp("inbox");showToast("Excuse submitted. Nobody panic.");
  }

  function resetGame() {
    if(!confirm("Start over? Your clues and suspicious theories will be erased."))return;
    state=freshState();selectedNpc="mabel";selectedClue=null;opened={};
    try{localStorage.removeItem(SAVE_KEY);}catch(_){}
    document.getElementById("window-layer").innerHTML="";
    document.getElementById("taskbar-apps").innerHTML="";
    document.getElementById("countdown").style.color="";
    updateClock();document.getElementById("start-menu").classList.add("hidden");
    showToast("Fresh start. The office remembers nothing.");
  }

  document.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>openApp(b.dataset.open)));
  document.getElementById("start-button").addEventListener("click",()=>document.getElementById("start-menu").classList.toggle("hidden"));
  document.getElementById("start-new").addEventListener("click",resetGame);
  document.getElementById("reset-button").addEventListener("click",resetGame);
  document.addEventListener("click",e=>{if(!e.target.closest("#start-menu")&&!e.target.closest("#start-button"))document.getElementById("start-menu").classList.add("hidden");});
  window.addEventListener("resize",()=>document.querySelectorAll(".window:not(.maximized)").forEach(w=>{if(window.innerWidth<=650){w.style.left="8px";w.style.top="58px";}}));

  if(!state.conversations.mabel || state.conversations.mabel.length===0) {
    state.conversations.mabel=[{from:"npc",text:"Oh, hi! I was just reconciling the snack drawer. It is off by one suspicious biscuit."}];
    save();
  }
  updateClock();setInterval(updateClock,1000);
  // Start with the generator visible so the first objective is obvious.
  openApp("generator");
})();
