/**
 * AKI Gym Management — Renderer Process
 * TODO: MySQL markers show where to wire real DB calls.
 */
'use strict';

/* ═══════════════════════════════════════════════════════════
   MEMBERSHIP PLANS
═══════════════════════════════════════════════════════════ */
const MEMBERSHIP_PLANS = {
  'MEM-6M': { id: 'MEM-6M', name: 'Gym Membership — 6 Months', price: 700,  durationDays: 180 },
  'MEM-1Y': { id: 'MEM-1Y', name: 'Gym Membership — 1 Year',   price: 1200, durationDays: 365 },
};

/* ═══════════════════════════════════════════════════════════
   AKI SERVICES
   memberOnly: true  = requires active gym membership
   memberOnly: false = open to everyone including walk-ins
═══════════════════════════════════════════════════════════ */
const AKI_SERVICES = {
  'Gym Use': [
    { id: 'GU-01', name: 'Gym Use',         price: 120,  bestValue: false, durationDays: 1,  memberOnly: false, desc: 'Single session, no coach, self-training.' },
    { id: 'GU-02', name: 'Monthly Gym Use', price: 999,  bestValue: false, durationDays: 30, memberOnly: false, desc: 'Unlimited gym use for 1 month, no coach, self-training. Available to everyone.' },
  ],
  'Strength & Conditioning': [
    { id: 'SC-01', name: 'S&C Session', price: 150,  bestValue: false, durationDays: 1,  memberOnly: false, desc: 'Get 1-on-1 coaching during your workout session.' },
    { id: 'SC-02', name: 'S&C 1 Month', price: 1400, bestValue: false, durationDays: 30, memberOnly: true,  desc: 'Get 1 month coaching sessions with food guide and 4-week program included.' },
  ],
  'Boxing': [
    { id: 'BX-01', name: 'Boxing Session',          price: 300,  bestValue: false, durationDays: 1,  memberOnly: false, desc: '1-on-1 session with coach. Full boxing area use included. Weightlifting area not included.' },
    { id: 'BX-02', name: 'Boxing 10 Session',       price: 2300, bestValue: false, durationDays: 30, memberOnly: true,  desc: '10 boxing sessions with coach. Full boxing area use included.' },
    { id: 'BX-03', name: 'Boxing 10 Hybrid',        price: 3000, bestValue: false, durationDays: 30, memberOnly: true,  desc: '10 boxing sessions with coach + unlimited full gym access for 1 month.' },
    { id: 'BX-04', name: 'Boxing Unlimited',        price: 3000, bestValue: false, durationDays: 30, memberOnly: true,  desc: '1 month unlimited boxing sessions with coach. Full boxing area included.' },
    { id: 'BX-05', name: 'Boxing Hybrid Unlimited', price: 3500, bestValue: true,  durationDays: 30, memberOnly: true,  desc: '1 month unlimited boxing + unlimited full gym access.' },
  ],
  'Muay Thai': [
    { id: 'MT-01', name: 'Muay Thai Session',          price: 380,  bestValue: false, durationDays: 1,  memberOnly: false, desc: '1-on-1 session with coach. Full boxing area use included. Weightlifting area not included.' },
    { id: 'MT-02', name: 'Muay Thai 10 Session',       price: 3300, bestValue: false, durationDays: 30, memberOnly: true,  desc: '10 Muay Thai sessions with coach. Full boxing area use included.' },
    { id: 'MT-03', name: 'Muay Thai 10 Hybrid',        price: 4000, bestValue: false, durationDays: 30, memberOnly: true,  desc: '10 Muay Thai sessions with coach + unlimited full gym access for 1 month.' },
    { id: 'MT-04', name: 'Muay Thai Unlimited',        price: 4000, bestValue: false, durationDays: 30, memberOnly: true,  desc: 'Unlimited Muay Thai sessions with coach. Full boxing area included.' },
    { id: 'MT-05', name: 'Muay Thai Hybrid Unlimited', price: 4500, bestValue: true,  durationDays: 30, memberOnly: true,  desc: 'Unlimited Muay Thai + unlimited full gym access.' },
  ],
  'Body Transformation': [
    { id: 'BT-01', name: 'Body Recomposition Program', price: 3800, bestValue: true, durationDays: 30, memberOnly: true, desc: 'A complete transformation program that reshapes your body by burning fat and building muscle. A complete 1 month program will be personalized for you including meal plan and nutrition guide.' },
  ],
};

const ALL_SERVICES_FLAT = Object.values(AKI_SERVICES).flat();
function getServiceById(id) {
  return ALL_SERVICES_FLAT.find(s => s.id === id) || MEMBERSHIP_PLANS[id] || null;
}

// Compute service expiry from a paid date + service duration
function computeServiceExpiry(paidDate, serviceId) {
  const svc = getServiceById(serviceId);
  if (!svc || !paidDate) return null;
  const days = svc.durationDays || 0;
  if (days <= 1) return paidDate; // single session — expires same day
  const d = new Date(paidDate);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

// Compute membership expiry from join date + plan duration
function computeExpiry(joinedStr, planId) {
  const plan = MEMBERSHIP_PLANS[planId];
  if (!plan || !joinedStr) return null;
  const d = new Date(joinedStr);
  d.setDate(d.getDate() + plan.durationDays);
  return d.toISOString().split('T')[0];
}

// Short labels for logsheet bubbles
const SERVICE_SHORT = {
  'GU-01':'Gym Use','GU-02':'Gym UNL',
  'SC-01':'S&C Ses','SC-02':'S&C UNL',
  'BX-01':'Box Ses','BX-02':'Box 10','BX-03':'BoxHy 10','BX-04':'Box UNL','BX-05':'BOXHY UNL',
  'MT-01':'MT Ses','MT-02':'MT10','MT-03':'MTHY 10','MT-04':'MT UNL','MT-05':'MTHY UNL',
  'BT-01':'BR','MEM-6M':'Mem 6M','MEM-1Y':'Mem 1Y',
};

// Combat service IDs (boxing + muay thai)
const COMBAT_IDS = ['BX-01','BX-02','BX-03','BX-04','BX-05','MT-01','MT-02','MT-03','MT-04','MT-05'];
const GYM_USE_IDS = ['GU-01','GU-02'];

/* ═══════════════════════════════════════════════════════════
   IN-MEMORY STORE  (replace with MySQL when ready)
═══════════════════════════════════════════════════════════ */
let STORE_MEMBERS  = [];   // TODO: MySQL → SELECT * FROM members
let STORE_INVOICES = [];   // TODO: MySQL → SELECT * FROM logsheet
let STORE_PRODUCTS = [];   // TODO: MySQL → SELECT * FROM products
let STORE_SALES    = [];   // TODO: MySQL → SELECT * FROM sales

let _memberCounter  = 1;
let _invoiceCounter = 1;
let _saleCounter    = 1;

function checkExpiries() {
  const today = new Date().toISOString().split('T')[0];
  STORE_MEMBERS.forEach(m => {
    if (m.status === 'active' && m.expiry && m.expiry < today) m.status = 'inactive';
  });
}

/* ═══════════════════════════════════════════════════════════
   BACKEND ADAPTERS
═══════════════════════════════════════════════════════════ */
async function getMembers()  { checkExpiries(); return STORE_MEMBERS; }
async function getInvoices() { return STORE_INVOICES; }
async function getProducts() { return STORE_PRODUCTS; }
async function getSales()    { return STORE_SALES; }

async function saveMember(data) {
  if (data.id) {
    const i = STORE_MEMBERS.findIndex(m => m.id === data.id);
    if (i !== -1) STORE_MEMBERS[i] = data;
  } else {
    data.id = 'M' + String(_memberCounter).padStart(3, '0');
    _memberCounter++;
    STORE_MEMBERS.push(data);
  }
  return data;
}
async function deleteMember(id) { STORE_MEMBERS = STORE_MEMBERS.filter(m => m.id !== id); return true; }

async function saveInvoice(data) {
  data.id     = 'LOG-' + String(_invoiceCounter).padStart(3, '0');
  data.status = 'pending';
  _invoiceCounter++;
  STORE_INVOICES.push(data);
  return data;
}
async function deleteInvoice(id) { STORE_INVOICES = STORE_INVOICES.filter(i => i.id !== id); return true; }

async function markInvoicePaid(id) {
  const inv = STORE_INVOICES.find(i => i.id === id);
  if (inv) {
    inv.status    = 'paid';
    inv.paidDate  = new Date().toISOString().split('T')[0];
    inv.svcExpiry = computeServiceExpiry(inv.paidDate, inv.serviceId);
    // Activate member if it's a membership purchase
    if (MEMBERSHIP_PLANS[inv.serviceId] && inv.memberId) {
      const member = STORE_MEMBERS.find(m => m.id === inv.memberId);
      if (member) {
        member.status = 'active';
        member.joined = inv.paidDate;
        member.expiry = computeExpiry(inv.paidDate, inv.serviceId);
      }
    } else if (inv.memberId) {
      // Non-membership service — just activate if still on-hold
      const member = STORE_MEMBERS.find(m => m.id === inv.memberId);
      if (member && member.status === 'on-hold') member.status = 'active';
    }
  }
  return true;
}

async function saveSale(data) {
  data.id   = 'SALE-' + String(_saleCounter).padStart(3, '0');
  data.date = new Date().toISOString().split('T')[0];
  _saleCounter++;
  STORE_SALES.push(data);
  return data;
}

/* ═══════════════════════════════════════════════════════════
   CHARTS
═══════════════════════════════════════════════════════════ */
Chart.defaults.color = '#8892a4';
Chart.defaults.font.family = 'DM Sans';
let charts = {};
function destroyChart(id) { if (charts[id]) { charts[id].destroy(); delete charts[id]; } }

function makeBarChart(id, labels, data) {
  destroyChart(id);
  const ctx = document.getElementById(id).getContext('2d');
  const g = ctx.createLinearGradient(0,0,0,280);
  g.addColorStop(0,'rgba(224,32,32,0.9)'); g.addColorStop(1,'rgba(224,32,32,0.2)');
  charts[id] = new Chart(ctx, {
    type:'bar', data:{labels,datasets:[{data,backgroundColor:g,borderRadius:6,borderSkipped:false}]},
    options:{responsive:true,maintainAspectRatio:true,plugins:{legend:{display:false},tooltip:{backgroundColor:'#1a1e2a',titleColor:'#f0f2f8',bodyColor:'#8892a4',borderColor:'#ffffff11',borderWidth:1}},scales:{x:{grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#4e5668'}},y:{grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#4e5668'}}}},
  });
}
function makeLineChart(id, labels, data) {
  destroyChart(id);
  const ctx = document.getElementById(id).getContext('2d');
  const g = ctx.createLinearGradient(0,0,0,200);
  g.addColorStop(0,'rgba(224,32,32,0.25)'); g.addColorStop(1,'rgba(224,32,32,0)');
  charts[id] = new Chart(ctx, {
    type:'line', data:{labels,datasets:[{data,borderColor:'#e02020',borderWidth:2,pointBackgroundColor:'#e02020',pointRadius:3,fill:true,backgroundColor:g,tension:0.4}]},
    options:{responsive:true,maintainAspectRatio:true,plugins:{legend:{display:false},tooltip:{backgroundColor:'#1a1e2a',titleColor:'#f0f2f8',bodyColor:'#8892a4',borderColor:'#ffffff11',borderWidth:1}},scales:{x:{grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#4e5668',font:{size:10}}},y:{grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#4e5668'}}}},
  });
}
function makeDoughnutChart(id, labels, data, colors) {
  destroyChart(id);
  const ctx = document.getElementById(id).getContext('2d');
  charts[id] = new Chart(ctx, {
    type:'doughnut', data:{labels,datasets:[{data,backgroundColor:colors,borderWidth:0,hoverOffset:6}]},
    options:{responsive:true,maintainAspectRatio:true,cutout:'68%',plugins:{legend:{position:'right',labels:{color:'#8892a4',padding:16,usePointStyle:true,pointStyleWidth:10}},tooltip:{backgroundColor:'#1a1e2a',titleColor:'#f0f2f8',bodyColor:'#8892a4',borderColor:'#ffffff11',borderWidth:1}}},
  });
}

/* ═══════════════════════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════════════════════ */
function initials(f,l)       { return (f[0]+(l[0]||'')).toUpperCase(); }
function fmtPrice(p)         { return '₱'+Number(p).toLocaleString(); }
function fmtDate(str)        { if(!str||str==='—')return'—'; try{return new Date(str).toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'});}catch{return str;} }
function memberPlanLabel(m)  { const p=MEMBERSHIP_PLANS[m.serviceId]; return p?p.name:(m.serviceId||'—'); }

function statusBadge(s) {
  const map={active:'Active',inactive:'Inactive','on-hold':'On Hold',paid:'Paid',pending:'Pending',installment:'Installment'};
  return `<span class="badge ${s}">${map[s]||s}</span>`;
}
function expiryBadge(expiryStr) {
  if (!expiryStr||expiryStr==='—') return '<span style="color:var(--text-muted)">—</span>';
  const today=new Date(); today.setHours(0,0,0,0);
  const exp=new Date(expiryStr);
  const d=Math.ceil((exp-today)/(1000*60*60*24));
  if (d<0)  return `<span class="badge inactive">Expired</span>`;
  if (d<=7) return `<span class="badge on-hold" title="${fmtDate(expiryStr)}">⚠ ${d}d left</span>`;
  return `<span style="color:var(--text-secondary);font-size:12px">${fmtDate(expiryStr)}</span>`;
}

function showToast(msg,type='success') {
  const t=document.getElementById('toast'); t.textContent=msg; t.className=`toast ${type} show`;
  setTimeout(()=>{t.className='toast';},3000);
}
function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

function emptyState(icon,title,sub,actionLabel,actionFn) {
  return `<div class="empty-state"><div class="empty-icon">${icon}</div><div class="empty-title">${title}</div><div class="empty-sub">${sub}</div>${actionLabel?`<button class="btn-primary" onclick="${actionFn}">${actionLabel}</button>`:''}</div>`;
}

function buildLogServiceOptions(selectEl, isMember) {
  selectEl.innerHTML='';
  // Membership plans
  const mg=document.createElement('optgroup'); mg.label='Membership Registration';
  Object.values(MEMBERSHIP_PLANS).forEach(p=>{
    const o=document.createElement('option'); o.value=p.id; o.textContent=`${p.name} — ${fmtPrice(p.price)}`; mg.appendChild(o);
  });
  selectEl.appendChild(mg);
  Object.entries(AKI_SERVICES).forEach(([cat,plans])=>{
    const available = isMember ? plans : plans.filter(p=>!p.memberOnly);
    if (!available.length) return;
    const g=document.createElement('optgroup'); g.label=cat;
    available.forEach(p=>{
      const o=document.createElement('option'); o.value=p.id;
      o.textContent=`${p.name} — ${fmtPrice(p.price)}${p.memberOnly?' 🔒':''}`;
      g.appendChild(o);
    });
    selectEl.appendChild(g);
  });
}

/* ═══════════════════════════════════════════════════════════
   NAVIGATION
═══════════════════════════════════════════════════════════ */
function navigate(page) {
  document.querySelectorAll('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.page===page));
  document.querySelectorAll('.page').forEach(el=>el.classList.toggle('active',el.id===`page-${page}`));
  if (page==='dashboard') renderDashboard();
  if (page==='members')   renderMembers();
  if (page==='logsheet')  renderLogsheet();
  if (page==='services')  renderServices();
  if (page==='products')  renderProducts();
  if (page==='reports')   renderReports();
}

/* ═══════════════════════════════════════════════════════════
   DASHBOARD
═══════════════════════════════════════════════════════════ */
async function renderDashboard() {
  const members=await getMembers(), invoices=await getInvoices(), sales=await getSales();
  const today=new Date().toISOString().split('T')[0];
  const firstOfMonth=new Date(); firstOfMonth.setDate(1);
  document.getElementById('dash-date-from').textContent=firstOfMonth.toISOString().split('T')[0];
  document.getElementById('dash-date-to').textContent=today;
  document.getElementById('current-date').textContent=new Date().toLocaleDateString('en-PH',{weekday:'short',month:'long',day:'numeric',year:'numeric'});

  // Membership Overview
  document.getElementById('stat-total').textContent   = members.length;
  document.getElementById('stat-active').textContent  = members.filter(m=>m.status==='active').length;
  document.getElementById('stat-expired').textContent = members.filter(m=>m.status==='inactive').length;

  // Attendance (today's log entries — will be RFID-driven later)
  const todayLogs=invoices.filter(i=>i.due===today);
  document.getElementById('att-total').textContent      = 0; // RFID placeholder
  document.getElementById('att-members').textContent    = 0;
  document.getElementById('att-nonmembers').textContent = 0;
  document.getElementById('att-class').textContent      = 0;

  // Sales Overview
  const paidToday=invoices.filter(i=>i.status==='paid'&&i.paidDate===today);
  const todaySales=sales.filter(s=>s.date===today);
  const totalRev=paidToday.reduce((s,i)=>s+i.amount,0)+todaySales.reduce((s,i)=>s+i.total,0);
  document.getElementById('sales-total').textContent      = fmtPrice(totalRev);
  document.getElementById('sales-combat').textContent     = paidToday.filter(i=>COMBAT_IDS.includes(i.serviceId)).length;
  document.getElementById('sales-rental').textContent     = fmtPrice(todaySales.filter(s=>s.type==='rental').reduce((s,i)=>s+i.total,0));
  document.getElementById('sales-product').textContent    = fmtPrice(todaySales.filter(s=>s.type==='merch').reduce((s,i)=>s+i.total,0));
  document.getElementById('sales-membership').textContent = paidToday.filter(i=>MEMBERSHIP_PLANS[i.serviceId]).length;
  document.getElementById('sales-gymuse').textContent     = paidToday.filter(i=>GYM_USE_IDS.includes(i.serviceId)).length;
  document.getElementById('sidebar-revenue').textContent  = fmtPrice(totalRev);

  // Weekly charts
  const last7=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));return d.toISOString().split('T')[0];});
  const weekLabels=last7.map(d=>new Date(d).toLocaleDateString('en-PH',{month:'short',day:'numeric'}));
  const weekAtt  =last7.map(()=>0); // RFID placeholder
  const weekSales=last7.map(d=>invoices.filter(i=>i.paidDate===d&&i.status==='paid').reduce((s,i)=>s+i.amount,0));
  makeLineChart('chart-weekly-att',weekLabels,weekAtt);
  makeLineChart('chart-weekly-sales',weekLabels,weekSales);

  // Recent check-ins — blank, reserved for RFID
  document.getElementById('dash-checkins-body').innerHTML=`
    <div class="empty-state" style="padding:24px 0">
      <div class="empty-icon">📡</div>
      <div class="empty-title" style="font-size:13px">RFID Ready</div>
      <div class="empty-sub">Check-ins will appear here once the RFID scanner is connected.</div>
    </div>`;

  // Recent members
  const recent=[...members].reverse().slice(0,5);
  document.getElementById('dash-members-body').innerHTML=recent.length===0
    ?`<tr><td colspan="5">${emptyState('👤','No members yet','Add your first member.',null,null)}</td></tr>`
    :recent.map(m=>`<tr>
        <td><div class="member-cell"><div class="avatar">${initials(m.fname,m.lname)}</div>
          <div><div class="member-cell-name">${m.fname} ${m.lname}</div><div class="member-cell-id">${m.id}</div></div>
        </div></td>
        <td><span class="plan-tag">${memberPlanLabel(m)}</span></td>
        <td>${statusBadge(m.status)}</td>
        <td>${fmtDate(m.joined)}</td>
        <td>${expiryBadge(m.expiry)}</td>
      </tr>`).join('');

  renderLogsheetBubbles(invoices);
}

function renderLogsheetBubbles(invoices) {
  const counts={};
  invoices.forEach(i=>{counts[i.serviceId]=(counts[i.serviceId]||0)+1;});
  const total=invoices.length;
  document.getElementById('ls-total-count').textContent=total;
  const container=document.getElementById('logsheet-bubbles');
  if (!total){container.innerHTML=`<div style="color:var(--text-muted);font-size:13px;padding:16px;text-align:center">No log entries yet.</div>`;return;}
  container.innerHTML=Object.entries(counts).map(([svcId,count])=>`
    <div class="ls-bubble">
      <div class="ls-bubble-count">${count}</div>
      <div class="ls-bubble-label">${SERVICE_SHORT[svcId]||svcId}</div>
    </div>`).join('');
}

/* ═══════════════════════════════════════════════════════════
   SERVICES — clickable cards
═══════════════════════════════════════════════════════════ */
function renderServices() {
  const container=document.getElementById('services-container');
  container.innerHTML='';
  // Membership section
  const memSection=document.createElement('div'); memSection.className='services-category';
  memSection.innerHTML=`<div class="services-cat-header"><h2 class="services-cat-title">MEMBERSHIP REGISTRATION</h2><span class="services-cat-count">2 plans</span></div><div class="services-grid"></div>`;
  Object.values(MEMBERSHIP_PLANS).forEach(plan=>{
    const card=document.createElement('div'); card.className='service-card clickable';
    card.onclick=()=>enrollMember(plan.id);
    card.innerHTML=`<div class="service-card-name">${plan.name.toUpperCase()}</div><div class="service-card-price">${fmtPrice(plan.price)}</div><div class="service-card-desc">Grants access to all monthly packages. Valid for ${plan.durationDays} days.</div><div class="service-card-duration">⏱ ${plan.durationDays} days</div>`;
    memSection.querySelector('.services-grid').appendChild(card);
  });
  container.appendChild(memSection);
  Object.entries(AKI_SERVICES).forEach(([category,plans])=>{
    const section=document.createElement('div'); section.className='services-category';
    section.innerHTML=`<div class="services-cat-header"><h2 class="services-cat-title">${category.toUpperCase()}</h2><span class="services-cat-count">${plans.length} plan${plans.length>1?'s':''}</span></div><div class="services-grid"></div>`;
    plans.forEach(plan=>{
      const card=document.createElement('div');
      card.className=`service-card clickable${plan.bestValue?' best-value':''}${plan.memberOnly?' member-only-card':''}`;
      card.onclick=()=>openLogEntry(plan.id);
      card.innerHTML=`
        ${plan.bestValue?`<div class="best-value-badge">BEST VALUE</div>`:''}
        ${plan.memberOnly?`<div class="member-only-badge">🔒 Members Only</div>`:''}
        <div class="service-card-name">${plan.name.toUpperCase()}</div>
        <div class="service-card-price">${fmtPrice(plan.price)}</div>
        <div class="service-card-desc">${plan.desc}</div>
        <div class="service-card-duration">⏱ ${plan.durationDays===1?'Single session':`${plan.durationDays} days`}</div>`;
      section.querySelector('.services-grid').appendChild(card);
    });
    container.appendChild(section);
  });
}

function enrollMember(planId) {
  editingMember=null;
  document.getElementById('modal-member-title').textContent='Add New Member';
  ['m-fname','m-lname','m-phone'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('m-status').value  ='on-hold';
  document.getElementById('m-service').value =planId;
  document.getElementById('m-joindate').value=new Date().toISOString().split('T')[0];
  updateExpiryPreview();
  openModal('modal-member');
}

function openLogEntry(serviceId) {
  document.getElementById('add-invoice-btn').click();
  setTimeout(()=>{
    const sel=document.getElementById('inv-service-select');
    if (sel) { sel.value=serviceId; syncInvAmount(); }
  },80);
}

/* ═══════════════════════════════════════════════════════════
   MEMBERS
═══════════════════════════════════════════════════════════ */
let currentFilter='all', searchQuery='', editingMember=null;

async function renderMembers() {
  const members=await getMembers();
  const invoices=await getInvoices();
  const filtered=members.filter(m=>{
    const fOk=currentFilter==='all'||m.status===currentFilter;
    const q=searchQuery.toLowerCase();
    const sOk=!q||`${m.fname} ${m.lname}`.toLowerCase().includes(q)||m.phone?.toLowerCase().includes(q)||m.id.toLowerCase().includes(q)||memberPlanLabel(m).toLowerCase().includes(q);
    return fOk&&sOk;
  });
  const tbody=document.getElementById('members-body');
  if (members.length===0){tbody.innerHTML=`<tr><td colspan="7">${emptyState('🥊','No members yet','Add your first gym member.','+ Add First Member',"document.getElementById('add-member-btn').click()")}</td></tr>`;return;}
  if (filtered.length===0){tbody.innerHTML=`<tr><td colspan="7">${emptyState('🔍','No results','Try a different filter.',null,null)}</td></tr>`;return;}
  tbody.innerHTML=filtered.map(m=>{
    // Get paid services for this member
    const memberInvoices=invoices.filter(i=>i.memberId===m.id&&i.status==='paid');
    return `<tr class="member-row" onclick="viewMember('${m.id}',event)">
      <td><div class="member-cell">
        <div class="avatar">${initials(m.fname,m.lname)}</div>
        <div><div class="member-cell-name">${m.fname} ${m.lname}</div><div class="member-cell-id">${m.id}</div></div>
      </div></td>
      <td style="color:var(--text-secondary)">${m.phone||'—'}</td>
      <td><span class="plan-tag">${memberPlanLabel(m)}</span></td>
      <td>${statusBadge(m.status)}</td>
      <td>${fmtDate(m.joined)}</td>
      <td>${expiryBadge(m.expiry)}</td>
      <td onclick="event.stopPropagation()"><div style="display:flex;gap:6px">
        <button class="btn-icon" onclick="editMember('${m.id}')" title="Edit">✏️</button>
        <button class="btn-icon danger" onclick="removeMember('${m.id}')" title="Delete">🗑</button>
      </div></td>
    </tr>`;
  }).join('');
}

async function viewMember(id, event) {
  if (event.target.closest('.btn-icon')) return; // don't open if clicking action buttons
  const m=(await getMembers()).find(x=>x.id===id); if(!m) return;
  const invoices=await getInvoices();
  const memberInvoices=invoices.filter(i=>i.memberId===id&&i.status==='paid');

  document.getElementById('view-member-name').textContent    =`${m.fname} ${m.lname}`;
  document.getElementById('view-member-id').textContent      =m.id;
  document.getElementById('view-member-phone').textContent   =m.phone||'—';
  document.getElementById('view-member-plan').textContent    =memberPlanLabel(m);
  document.getElementById('view-member-joined').textContent  =fmtDate(m.joined);
  document.getElementById('view-member-expiry').innerHTML    =expiryBadge(m.expiry);
  document.getElementById('view-member-status').innerHTML    =statusBadge(m.status);
  document.getElementById('view-member-avatar').textContent  =initials(m.fname,m.lname);

  // Services availed
  const svcList=document.getElementById('view-member-services');
  if (memberInvoices.length===0) {
    svcList.innerHTML=`<div style="color:var(--text-muted);font-size:13px;padding:8px 0">No services availed yet.</div>`;
  } else {
    svcList.innerHTML=memberInvoices.map(inv=>{
      const svc=getServiceById(inv.serviceId);
      return `<div class="view-svc-row">
        <div class="view-svc-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg></div>
        <div style="flex:1">
          <div style="font-weight:600;font-size:13px;color:var(--text-primary)">${svc?svc.name:inv.serviceId}</div>
          <div style="font-size:11px;color:var(--text-muted)">Paid: ${fmtDate(inv.paidDate||inv.due)} · ${fmtPrice(inv.amount)}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:11px;color:var(--text-muted)">Expires</div>
          <div style="font-size:12px">${expiryBadge(inv.svcExpiry)}</div>
        </div>
      </div>`;
    }).join('');
  }

  // Store member id for renewal
  document.getElementById('renew-member-btn').dataset.memberId=id;
  openModal('modal-view-member');
}

async function editMember(id) {
  const m=(await getMembers()).find(x=>x.id===id); if(!m)return;
  editingMember=m;
  document.getElementById('modal-member-title').textContent='Edit Member';
  document.getElementById('m-fname').value   =m.fname;
  document.getElementById('m-lname').value   =m.lname;
  document.getElementById('m-phone').value   =m.phone||'';
  document.getElementById('m-status').value  =m.status==='inactive'?'on-hold':m.status;
  document.getElementById('m-joindate').value=m.joined;
  document.getElementById('m-service').value =m.serviceId||'MEM-6M';
  document.getElementById('m-expiry').value  =m.expiry?fmtDate(m.expiry):'—';
  openModal('modal-member');
}

async function removeMember(id) {
  if(!confirm('Remove this member? This cannot be undone.'))return;
  await deleteMember(id); showToast('Member removed.','success');
  renderMembers(); renderDashboard();
}

function updateExpiryPreview() {
  const joined=document.getElementById('m-joindate').value;
  const planId=document.getElementById('m-service').value;
  const expiry=computeExpiry(joined,planId);
  document.getElementById('m-expiry').value=expiry?fmtDate(expiry):'—';
}

/* ── Renewal ── */
function renewMember(memberId) {
  closeModal('modal-view-member');
  // Open logsheet entry with this member pre-selected
  document.getElementById('add-invoice-btn').click();
  setTimeout(()=>{
    const memSel=document.getElementById('inv-member');
    if (memSel) {
      memSel.value=memberId;
      // Try to select their current plan
      const m=STORE_MEMBERS.find(x=>x.id===memberId);
      if (m) {
        const svcSel=document.getElementById('inv-service-select');
        if (svcSel&&m.serviceId) { svcSel.value=m.serviceId; syncInvAmount(); }
      }
    }
  },80);
}

/* ═══════════════════════════════════════════════════════════
   LOGSHEET
═══════════════════════════════════════════════════════════ */
async function renderLogsheet() {
  const invoices=await getInvoices();
  document.getElementById('log-paid').textContent        =fmtPrice(invoices.filter(i=>i.status==='paid').reduce((s,i)=>s+i.amount,0));
  document.getElementById('log-pending').textContent     =fmtPrice(invoices.filter(i=>i.status==='pending').reduce((s,i)=>s+i.amount,0));
  document.getElementById('log-installment').textContent =fmtPrice(invoices.filter(i=>i.status==='installment').reduce((s,i)=>s+i.amount,0));
  const tbody=document.getElementById('logsheet-body');
  if (invoices.length===0){
    tbody.innerHTML=`<tr><td colspan="9">${emptyState('🧾','No log entries yet','Create a new entry once a member is enrolled.','+ New Entry',"document.getElementById('add-invoice-btn').click()")}</td></tr>`;return;
  }
  tbody.innerHTML=invoices.map(inv=>{
    const svc=getServiceById(inv.serviceId);
    return `<tr>
      <td><code style="font-size:12px;color:var(--text-muted)">${inv.id}</code></td>
      <td>${inv.member||'<span style="color:var(--text-muted)">Walk-in</span>'}</td>
      <td><span class="plan-tag">${svc?svc.name:'—'}</span></td>
      <td style="font-weight:600">${fmtPrice(inv.amount)}</td>
      <td>${inv.balance?`<span style="color:var(--orange);font-size:12px">${fmtPrice(inv.balance)}</span>`:'—'}</td>
      <td>${fmtDate(inv.due)}</td>
      <td>${inv.svcExpiry?expiryBadge(inv.svcExpiry):`<span style="color:var(--text-muted);font-size:12px">Pending payment</span>`}</td>
      <td>${statusBadge(inv.status)}</td>
      <td><div style="display:flex;gap:5px">
        ${inv.status!=='paid'?`<button class="btn-icon" onclick="payInvoice('${inv.id}')" title="Mark Paid" style="color:var(--green)" title="Mark as Paid">✓</button>`:''}
        ${inv.status==='pending'?`<button class="btn-icon" onclick="convertInstallment('${inv.id}')" title="Set as Installment" style="color:var(--orange)">₱</button>`:''}
        <button class="btn-icon danger" onclick="removeInvoice('${inv.id}')" title="Delete Entry">🗑</button>
      </div></td>
    </tr>`;
  }).join('');
}

async function payInvoice(id) {
  await markInvoicePaid(id);
  showToast('Payment recorded! Member activated.','success');
  renderLogsheet(); renderMembers(); renderDashboard();
}

async function removeInvoice(id) {
  if(!confirm('Delete this log entry? This cannot be undone.'))return;
  await deleteInvoice(id);
  showToast('Log entry deleted.','success');
  renderLogsheet(); renderDashboard();
}

function convertInstallment(id) {
  // Show a proper modal-like prompt
  const inv=STORE_INVOICES.find(i=>i.id===id); if(!inv)return;
  const totalStr=prompt(`Total amount for "${inv.member||'Walk-in'}" is ${fmtPrice(inv.amount)}.\n\nEnter the DOWN PAYMENT received (₱):`);
  if(totalStr===null)return;
  const downPayment=parseFloat(totalStr);
  if(isNaN(downPayment)||downPayment<0||downPayment>inv.amount){showToast('Invalid amount.','error');return;}
  inv.status      ='installment';
  inv.downPayment =downPayment;
  inv.balance     =inv.amount-downPayment;
  showToast(`Installment set. Down payment: ${fmtPrice(downPayment)}, Balance: ${fmtPrice(inv.balance)}`,'success');
  renderLogsheet(); renderDashboard();
}

function syncInvAmount() {
  const svc=getServiceById(document.getElementById('inv-service-select').value);
  if(svc) document.getElementById('inv-amount').value=svc.price;
}

/* ═══════════════════════════════════════════════════════════
   PRODUCTS
═══════════════════════════════════════════════════════════ */
async function renderProducts() {
  const products=await getProducts();
  const tbody=document.getElementById('products-body');
  if(products.length===0){tbody.innerHTML=`<tr><td colspan="5">${emptyState('📦','No products yet','Add merchandise or rentable items.','+ Add Product',"document.getElementById('add-product-btn').click()")}</td></tr>`;return;}
  tbody.innerHTML=products.map(p=>`<tr>
    <td>${p.name}</td>
    <td><span class="badge ${p.type==='merch'?'active':'on-hold'}">${p.type==='merch'?'Merch':'Rental'}</span></td>
    <td>${fmtPrice(p.price)}</td>
    <td>${p.stock??'—'}</td>
    <td><div style="display:flex;gap:5px">
      <button class="btn-icon" style="color:var(--green)" onclick="sellProduct('${p.id}')" title="Record Sale / Bill Client">+ Bill</button>
      <button class="btn-icon danger" onclick="deleteProduct('${p.id}')" title="Delete">🗑</button>
    </div></td>
  </tr>`).join('');
}

function sellProduct(productId) {
  const p=STORE_PRODUCTS.find(x=>x.id===productId); if(!p)return;
  const clientName=prompt(`Bill to (name or leave blank for walk-in):`,'');
  if(clientName===null)return;
  const qty=parseInt(prompt(`How many "${p.name}"?`,'1'));
  if(isNaN(qty)||qty<1){showToast('Invalid quantity.','error');return;}
  const total=p.price*qty;
  const confirm_=confirm(`Bill "${clientName||'Walk-in'}" for ${qty}x ${p.name} = ${fmtPrice(total)}. Confirm?`);
  if(!confirm_)return;
  saveSale({productId,productName:p.name,type:p.type,price:p.price,qty,total,client:clientName||'Walk-in'});
  if(p.type==='merch'&&p.stock!=null) p.stock=Math.max(0,p.stock-qty);
  showToast(`Billed: ${qty}x ${p.name} = ${fmtPrice(total)}`,'success');
  renderProducts(); renderReports();
}
function deleteProduct(id){if(!confirm('Delete this product?'))return;STORE_PRODUCTS=STORE_PRODUCTS.filter(p=>p.id!==id);renderProducts();}

/* ═══════════════════════════════════════════════════════════
   REPORTS
═══════════════════════════════════════════════════════════ */
async function renderReports() {
  const members=await getMembers(),invoices=await getInvoices(),sales=await getSales();
  const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const monthlyData=new Array(12).fill(0);
  invoices.filter(i=>i.status==='paid').forEach(i=>{const m=new Date(i.due).getMonth();if(!isNaN(m))monthlyData[m]+=i.amount;});
  sales.forEach(s=>{const m=new Date(s.date).getMonth();if(!isNaN(m))monthlyData[m]+=s.total;});
  makeBarChart('chart-monthly',months,monthlyData);
  const newMemberData=new Array(6).fill(0);
  members.forEach(m=>{const ma=(new Date()-new Date(m.joined))/(1000*60*60*24*30);if(ma>=0&&ma<6)newMemberData[5-Math.floor(ma)]++;});
  const last6=Array.from({length:6},(_,i)=>{const d=new Date();d.setMonth(d.getMonth()-(5-i));return d.toLocaleString('en-PH',{month:'short'});});
  makeBarChart('chart-new-members',last6,newMemberData);
  makeDoughnutChart('chart-doughnut',['Active','Inactive','On Hold'],[members.filter(m=>m.status==='active').length||0,members.filter(m=>m.status==='inactive').length||0,members.filter(m=>m.status==='on-hold').length||0],['#22c55e','#e02020','#eab308']);
  const svcCount={};
  invoices.filter(i=>i.status==='paid').forEach(i=>{const s=getServiceById(i.serviceId);if(s)svcCount[s.name]=(svcCount[s.name]||0)+1;});
  const sorted=Object.entries(svcCount).sort((a,b)=>b[1]-a[1]);
  const maxC=sorted[0]?.[1]||1;
  const popEl=document.getElementById('popular-services');
  if(popEl)popEl.innerHTML=sorted.length?sorted.map(([name,count])=>`<div class="pop-row"><div class="pop-label">${name}</div><div class="pop-bar-wrap"><div class="pop-bar" style="width:${(count/maxC*100).toFixed(0)}%"></div></div><div class="pop-count">${count}</div></div>`).join(''):`<div style="color:var(--text-muted);font-size:13px;padding:16px 0;text-align:center">No data yet.</div>`;
  const salesEl=document.getElementById('sales-summary');
  if(salesEl)salesEl.innerHTML=sales.length?sales.slice().reverse().slice(0,10).map(s=>`<div class="pop-row"><div class="pop-label">${s.productName} <span style="color:var(--text-muted);font-size:11px">${s.type==='rental'?'(Rental)':'(Merch)'}</span></div><div style="color:var(--text-secondary);font-size:12px">${s.client||'Walk-in'} · x${s.qty}</div><div class="pop-count">${fmtPrice(s.total)}</div></div>`).join(''):`<div style="color:var(--text-muted);font-size:13px;padding:16px 0;text-align:center">No product sales yet.</div>`;
}

/* ═══════════════════════════════════════════════════════════
   INIT
═══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('btn-min').addEventListener('click',  ()=>window.electronAPI?.minimize());
  document.getElementById('btn-max').addEventListener('click',  ()=>window.electronAPI?.maximize());
  document.getElementById('btn-close').addEventListener('click',()=>window.electronAPI?.close());
  document.querySelectorAll('.nav-item').forEach(el=>el.addEventListener('click',()=>navigate(el.dataset.page)));
  document.querySelectorAll('.ftab').forEach(btn=>btn.addEventListener('click',()=>{
    document.querySelectorAll('.ftab').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active'); currentFilter=btn.dataset.filter; renderMembers();
  }));
  document.getElementById('member-search').addEventListener('input',e=>{searchQuery=e.target.value;renderMembers();});
  document.getElementById('m-joindate').addEventListener('change',updateExpiryPreview);
  document.getElementById('m-service').addEventListener('change',updateExpiryPreview);

  // Add Member
  document.getElementById('add-member-btn').addEventListener('click',()=>{
    editingMember=null;
    document.getElementById('modal-member-title').textContent='Add New Member';
    ['m-fname','m-lname','m-phone'].forEach(id=>document.getElementById(id).value='');
    document.getElementById('m-status').value  ='on-hold';
    document.getElementById('m-service').value ='MEM-6M';
    document.getElementById('m-joindate').value=new Date().toISOString().split('T')[0];
    updateExpiryPreview();
    openModal('modal-member');
  });

  // Save Member
  document.getElementById('save-member-btn').addEventListener('click',async()=>{
    const fname=document.getElementById('m-fname').value.trim();
    const lname=document.getElementById('m-lname').value.trim();
    if(!fname||!lname){showToast('First and last name are required.','error');return;}
    const joined=document.getElementById('m-joindate').value;
    const serviceId=document.getElementById('m-service').value;
    const status=document.getElementById('m-status').value;
    const data={
      id:editingMember?.id||null, fname, lname,
      phone:document.getElementById('m-phone').value.trim(),
      serviceId, status, joined,
      expiry:status==='active'?computeExpiry(joined,serviceId):(editingMember?.expiry||null),
    };
    await saveMember(data);
    closeModal('modal-member');
    showToast(editingMember?'Member updated!':'Member added! Status: On Hold until payment.','success');
    editingMember=null; renderMembers(); renderDashboard();
  });

  // Renewal button in view modal
  document.getElementById('renew-member-btn').addEventListener('click',function(){
    renewMember(this.dataset.memberId);
  });

  // Member type toggle in logsheet modal
  let invIsMember=true;
  document.querySelectorAll('.mtype-btn').forEach(btn=>btn.addEventListener('click',()=>{
    document.querySelectorAll('.mtype-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    invIsMember=btn.dataset.type==='member';
    document.getElementById('inv-member-group').style.display =invIsMember?'':'none';
    document.getElementById('inv-walkin-group').style.display =invIsMember?'none':'';
    buildLogServiceOptions(document.getElementById('inv-service-select'),invIsMember);
    syncInvAmount();
  }));
  document.getElementById('inv-service-select').addEventListener('change',syncInvAmount);

  // Add Logsheet Entry
  document.getElementById('add-invoice-btn').addEventListener('click',async()=>{
    const members=await getMembers();
    const memSel=document.getElementById('inv-member');
    memSel.innerHTML=members.length?members.map(m=>`<option value="${m.id}">${m.fname} ${m.lname} [${m.status}]</option>`).join(''):'<option value="">No members yet</option>';
    invIsMember=true;
    document.querySelectorAll('.mtype-btn').forEach(b=>b.classList.toggle('active',b.dataset.type==='member'));
    document.getElementById('inv-member-group').style.display='';
    document.getElementById('inv-walkin-group').style.display='none';
    buildLogServiceOptions(document.getElementById('inv-service-select'),true);
    syncInvAmount();
    document.getElementById('inv-due').value=new Date().toISOString().split('T')[0];
    openModal('modal-invoice');
  });

  // Save Logsheet Entry
  document.getElementById('save-invoice-btn').addEventListener('click',async()=>{
    const serviceId=document.getElementById('inv-service-select').value;
    const amount=parseFloat(document.getElementById('inv-amount').value);
    if(!serviceId||isNaN(amount)){showToast('Fill in all fields.','error');return;}
    let memberId=null,memberName='';
    if(invIsMember){
      const m=(await getMembers()).find(m=>m.id===document.getElementById('inv-member').value);
      if(m){memberId=m.id;memberName=`${m.fname} ${m.lname}`;}
    } else {
      memberName=document.getElementById('inv-walkin-name').value.trim()||'Walk-in';
    }
    await saveInvoice({memberId,member:memberName,serviceId,amount,due:document.getElementById('inv-due').value});
    closeModal('modal-invoice');
    showToast('Log entry created!','success');
    renderLogsheet(); renderDashboard();
  });

  // Add Product
  document.getElementById('add-product-btn').addEventListener('click',()=>openModal('modal-product'));
  document.getElementById('save-product-btn').addEventListener('click',()=>{
    const name=document.getElementById('p-name').value.trim();
    const type=document.getElementById('p-type').value;
    const price=parseFloat(document.getElementById('p-price').value);
    const stock=document.getElementById('p-stock').value?parseInt(document.getElementById('p-stock').value):null;
    if(!name||isNaN(price)){showToast('Name and price are required.','error');return;}
    STORE_PRODUCTS.push({id:'PRD-'+String(STORE_PRODUCTS.length+1).padStart(3,'0'),name,type,price,stock});
    closeModal('modal-product');
    ['p-name','p-price','p-stock'].forEach(i=>document.getElementById(i).value='');
    showToast('Product added!','success'); renderProducts();
  });

  // Close modals
  document.querySelectorAll('[data-close]').forEach(btn=>btn.addEventListener('click',()=>closeModal(btn.dataset.close)));
  document.querySelectorAll('.modal-overlay').forEach(o=>o.addEventListener('click',e=>{if(e.target===o)closeModal(o.id);}));

  await renderDashboard();
});

window.navigate           = navigate;
window.viewMember         = viewMember;
window.editMember         = editMember;
window.removeMember       = removeMember;
window.payInvoice         = payInvoice;
window.removeInvoice      = removeInvoice;
window.convertInstallment = convertInstallment;
window.enrollService      = enrollMember;
window.openLogEntry       = openLogEntry;
window.sellProduct        = sellProduct;
window.deleteProduct      = deleteProduct;
window.renewMember        = renewMember;
