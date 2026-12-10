(() => {
'use strict';
// ---------- helpers ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const SHORT = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const LETTER = ['S','M','T','W','T','F','S'];
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const ORDER = [1,2,3,4,5,6,0];
const EVERY = [0,1,2,3,4,5,6];
const pad = n => String(n).padStart(2,'0');
const ymd = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse = s => { const p = s.split('-').map(Number); return new Date(p[0], p[1]-1, p[2]); };
const addDays = (d,n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate()+n); return x; };
const monday = d => addDays(d, -((d.getDay()+6)%7));
const today = () => ymd(new Date());
const nice = s => { const d = parse(s); const t = today(); if (s === t) return 'Today'; if (s === ymd(addDays(new Date(),-1))) return 'Yesterday'; return SHORT[d.getDay()]+' '+d.getDate()+' '+MONTHS[d.getMonth()]; };
const icon = (id, cls='') => '<svg class="'+cls+'" aria-hidden="true"><use href="#i-'+id+'"/></svg>';
const initial = n => esc((n||'?').trim().charAt(0).toUpperCase() || '?');
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'x'+Date.now().toString(36)+Math.random().toString(36).slice(2));
const daysText = days => { const s = [...days].sort((a,b)=>ORDER.indexOf(a)-ORDER.indexOf(b)); if (s.length===7) return 'Every day'; if (s.join()==='1,2,3,4,5') return 'Weekdays'; return s.map(d=>SHORT[d]).join(' '); };
const errMsg = e => (e && (e.message || e.error_description)) || 'Something went wrong. Try again.';

// ---------- activity icons ----------
// [id, label, words that suggest it]. The drawings are the <symbol id="a-..."> elements in index.html.
const ICONS = [
  ['swim','Swimming','swim pool lap'],
  ['padel','Padel','padel'],
  ['tennis','Tennis','tennis squash badminton'],
  ['gym','Gym / weights','gym weight lift arms curl core dumbbell strength bench squat press'],
  ['run','Running','run jog sprint marathon'],
  ['bike','Cycling','bike cycl spin'],
  ['walk','Walking / steps','walk step'],
  ['yoga','Yoga / stretching','yoga stretch pilates mobility'],
  ['football','Football','football soccer futsal'],
  ['basketball','Basketball','basketball hoops'],
  ['boxing','Boxing','box kickbox mma martial'],
  ['hike','Hiking','hike hiking climb mountain trek'],
  ['work','Work','work office job shift'],
  ['phone','Phone call','call phone'],
  ['video','Meeting / video call','meeting zoom teams video'],
  ['code','Laptop / coding','code coding laptop computer program dev'],
  ['study','Study / reading','study read book revis homework exam course class lesson'],
  ['journal','Writing / journal','write writing journal diary blog'],
  ['meditate','Meditation','meditat mindful breath calm'],
  ['sleep','Sleep','sleep bed nap'],
  ['water','Water','water drink hydrat'],
  ['meal','Healthy meal','meal eat food cook diet salad breakfast lunch dinner protein'],
  ['clean','Cleaning','clean tidy laundry dishes chore'],
  ['errands','Groceries / errands','grocer shop errand market'],
  ['music','Music practice','music guitar piano sing drum violin'],
  ['pray','Prayer','pray salah church mosque quran bible'],
  ['language','Language learning','language spanish french arabic german urdu duolingo vocab'],
  ['money','Money / budget','money budget sav finance invest'],
  ['heart','Health / cardio','cardio heart health'],
  ['pill','Medicine / vitamins','vitamin pill medicine meds supplement'],
  ['timer','Focus timer','focus timer pomodoro deep'],
  ['home','Home','home house'],
  ['paw','Pet / dog walk','dog pet cat paw'],
  ['plant','Plants / garden','plant garden'],
  ['mail','Email / inbox','email inbox mail'],
  ['screen','Screen time','screen social media'],
  ['target','Goal','goal target'],
  ['art','Art / drawing','art draw paint sketch design'],
  ['bolt','Habit / energy','habit energy'],
  ['chat','Catch-up / social','friend social catch chat family'],
  ['car','Driving','drive driving car commute'],
  ['star','Star','star'],
  ['check','Check','check done task todo']
];
const ICON_IDS = new Set(ICONS.map(i => i[0]));
const iconLabel = id => (ICONS.find(i => i[0] === id) || ICONS.find(i => i[0] === 'star'))[1];
const iconOf = a => (a && ICON_IDS.has(a.icon)) ? a.icon : 'star';
const guessIcon = name => {
  const n = String(name || '').toLowerCase();
  for (const [id,,words] of ICONS) if (words.split(' ').some(w => new RegExp('(^|[^a-z])'+w).test(n))) return id;
  return 'star';
};
const aIco = id => '<svg class="ai" aria-hidden="true"><use href="#a-'+(ICON_IDS.has(id) ? id : 'star')+'"/></svg>';
const tile = (a, cls) => '<span class="tile'+(cls ? ' '+cls : '')+'">'+aIco(iconOf(a))+'</span>';

const PRESETS = [
  {name:'Swimming', icon:'swim', days:[1,2,4,5,6], details:''},
  {name:'Arms & core', icon:'gym', days:[2,5], details:'Bicep curls, lateral raises, leg raises, overhead extensions'},
  {name:'Padel', icon:'padel', days:[3,6], details:''},
  {name:'Gym', icon:'gym', days:[1,3,5], details:''},
  {name:'Running', icon:'run', days:[2,4,6], details:''},
  {name:'Work block', icon:'work', days:[1,2,3,4,5], details:'2 hours of focused work'},
  {name:'Meeting', icon:'video', days:[1], details:''},
  {name:'Study', icon:'study', days:[1,2,3,4,5], details:''},
  {name:'Meditation', icon:'meditate', days:EVERY, details:'10 minutes'},
  {name:'10k steps', icon:'walk', days:EVERY, details:''},
  {name:'Drink water', icon:'water', days:EVERY, details:'2 litres'},
  {name:'Stretching', icon:'yoga', days:[0,3], details:''}
];
const TAGLINE = 'Post photo proof of what you did. Friends approve it.';

// ---------- data layer: Supabase ----------
function realApi(cfg) {
  const sb = supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:true}});
  const chk = r => { if (r.error) throw r.error; return r.data; };
  let uid = null;
  const api = {
    async session() { const {data} = await sb.auth.getSession(); uid = data.session ? data.session.user.id : null; return data.session ? {userId:uid, email:data.session.user.email} : null; },
    async signIn(email, password) { chk(await sb.auth.signInWithPassword({email, password})); },
    async signUp(email, password) { const d = chk(await sb.auth.signUp({email, password})); return {needsConfirm: !d.session}; },
    async signOut() { await sb.auth.signOut(); },
    async loadAll() {
      const since = ymd(addDays(new Date(), -90));
      const rs = await Promise.all([
        sb.from('members').select('user_id,name,joined_at').order('joined_at'),
        sb.from('activities').select('id,user_id,name,details,days,active,icon,created_at').order('created_at'),
        sb.from('posts').select('id,user_id,activity_id,day,photo_path,note,created_at').gte('day', since).order('created_at', {ascending:false}).limit(1000),
        sb.from('approvals').select('post_id,approver_id,created_at').gte('created_at', since+'T00:00:00Z').order('created_at', {ascending:false}).limit(1000)
      ]);
      const [m,a,p,ap] = rs.map(chk);
      return {members:m, activities:a, posts:p, approvals:ap};
    },
    async join(code, name) { chk(await sb.rpc('join_crew', {code, display_name:name})); },
    async rename(name) { chk(await sb.from('members').update({name}).eq('user_id', uid)); },
    async saveActivity(a) {
      const body = {name:a.name, details:a.details, days:a.days, active:a.active !== false, icon:iconOf(a)};
      if (a.id) chk(await sb.from('activities').update(body).eq('id', a.id));
      else chk(await sb.from('activities').insert(body));
    },
    async post({activity_id, day, blob, note, replace}) {
      const path = uid+'/'+day+'-'+uuid()+'.jpg';
      chk(await sb.storage.from('proofs').upload(path, blob, {contentType: blob.type || 'image/jpeg', upsert:false}));
      if (replace) { chk(await sb.from('posts').delete().eq('id', replace.id)); sb.storage.from('proofs').remove([replace.photo_path]); }
      const r = await sb.from('posts').insert({activity_id, day, photo_path:path, note});
      if (r.error) { sb.storage.from('proofs').remove([path]); throw r.error; }
    },
    async deletePost(p) { chk(await sb.from('posts').delete().eq('id', p.id)); sb.storage.from('proofs').remove([p.photo_path]); },
    async approve(id) { chk(await sb.from('approvals').insert({post_id:id})); },
    async unapprove(id) { chk(await sb.from('approvals').delete().eq('post_id', id).eq('approver_id', uid)); },
    async urls(paths) {
      if (!paths.length) return {};
      const d = chk(await sb.storage.from('proofs').createSignedUrls(paths, 3600));
      const o = {}; for (const x of d) if (x.signedUrl && x.path) o[x.path] = x.signedUrl; return o;
    }
  };
  return api;
}

// ---------- data layer: sample data for preview ----------
function demoApi() {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const art = (label, hue) => 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl('+hue+',85%,62%)"/><stop offset="1" stop-color="hsl('+(hue+12)+',80%,38%)"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/>' +
    '<path d="M0 200q50-22 100 0t100 0 100 0 100 0v100H0z" fill="#fff" opacity=".25"/><path d="M0 235q50-22 100 0t100 0 100 0 100 0v65H0z" fill="#fff" opacity=".35"/>' +
    '<text x="24" y="52" font-family="-apple-system,Segoe UI,sans-serif" font-size="28" font-weight="700" fill="#fff">'+esc(label)+'</text><text x="24" y="82" font-family="-apple-system,Segoe UI,sans-serif" font-size="18" fill="#fff" opacity=".85">sample photo</text></svg>');
  const me = 'u1';
  const db = {
    members:[{user_id:'u1',name:'Alex'},{user_id:'u2',name:'Sam'},{user_id:'u3',name:'Jordan'}],
    activities:[
      {id:'a1',user_id:'u1',name:'Swimming',details:'',days:[1,2,4,5,6],active:true,icon:'swim'},
      {id:'a2',user_id:'u1',name:'Arms & core',details:'Bicep curls, lateral raises, leg raises, overhead extensions',days:[2,5],active:true,icon:'gym'},
      {id:'a3',user_id:'u2',name:'Running',details:'5 km minimum',days:[1,3,5],active:true,icon:'run'},
      {id:'a4',user_id:'u2',name:'Padel',details:'Doubles at the club',days:[2,6],active:true,icon:'padel'},
      {id:'a5',user_id:'u3',name:'10k steps',details:'',days:[0,1,2,3,4,5,6],active:true,icon:'walk'},
      {id:'a6',user_id:'u3',name:'Study',details:'Two hours, phone in another room',days:[1,2,3,4],active:true,icon:'study'}
    ], posts:[], approvals:[], files:{}
  };
  const hues = {a1:205,a2:225,a3:195,a4:215,a5:190,a6:220};
  const notes = {a1:['40 lengths','30 min, felt strong','Easy recovery swim',''],a2:['3x12 each','Added weight on curls',''],a3:['5.2 km','Hill route',''],a4:['Won 6-4 6-3','',''],a5:['11,240 steps','',''],a6:['Chapter 4 done','Mock exam','']};
  for (let back = 13; back >= 0; back--) {
    const d = addDays(new Date(), -back), k = ymd(d);
    for (const a of db.activities) {
      if (!a.days.includes(d.getDay())) continue;
      if (back === 0 && a.user_id === me) continue;
      if (rnd() < (back === 0 ? .5 : .16)) continue;
      const id = 'p'+db.posts.length, path = id+'.svg';
      db.files[path] = art(a.name, hues[a.id]);
      const ns = notes[a.id];
      db.posts.push({id, user_id:a.user_id, activity_id:a.id, day:k, photo_path:path, note:ns[Math.floor(rnd()*ns.length)], created_at:new Date(d.getTime()+ (8+rnd()*10)*3600e3).toISOString()});
      const others = db.members.map(m=>m.user_id).filter(u=>u!==a.user_id);
      for (const o of others) if (back > 1 ? rnd() < .8 : (o !== me && rnd() < .4)) db.approvals.push({post_id:id, approver_id:o, created_at:new Date().toISOString()});
    }
  }
  db.posts.sort((a,b)=>b.created_at.localeCompare(a.created_at));
  const wait = v => new Promise(r => setTimeout(()=>r(v), 120));
  const clone = o => JSON.parse(JSON.stringify(o));
  return {
    demo:true,
    async session(){ return wait({userId:me, email:'preview@example.com'}); },
    async signIn(){}, async signUp(){ return {needsConfirm:false}; }, async signOut(){ location.href = location.pathname; },
    async loadAll(){ return wait(clone({members:db.members, activities:db.activities, posts:db.posts, approvals:db.approvals})); },
    async join(){}, async rename(name){ db.members.find(m=>m.user_id===me).name = name; },
    async saveActivity(a){ const body = {name:a.name,details:a.details,days:a.days,active:a.active!==false,icon:iconOf(a)}; if (a.id) Object.assign(db.activities.find(x=>x.id===a.id), body); else db.activities.push({id:'a'+uuid(),user_id:me,...body,active:true}); },
    async post({activity_id, day, blob, note, replace}){ if (replace) db.posts = db.posts.filter(p=>p.id!==replace.id); const id='p'+uuid(), path=id+'.jpg'; db.files[path]=URL.createObjectURL(blob); db.posts.unshift({id,user_id:me,activity_id,day,photo_path:path,note,created_at:new Date().toISOString()}); },
    async deletePost(p){ db.posts = db.posts.filter(x=>x.id!==p.id); db.approvals = db.approvals.filter(x=>x.post_id!==p.id); },
    async approve(id){ db.approvals.push({post_id:id, approver_id:me, created_at:new Date().toISOString()}); },
    async unapprove(id){ db.approvals = db.approvals.filter(x=>!(x.post_id===id&&x.approver_id===me)); },
    async urls(paths){ const o={}; for (const p of paths) if (db.files[p]) o[p]=db.files[p]; return o; }
  };
}

// ---------- state ----------
const S = {api:null, screen:'loading', me:null, email:'', members:[], acts:[], posts:[], apps:[], urls:{}, tab:'today', member:null, weekIdx:0, authMode:'in', pick:null, form:null, loadErr:''};
let byKey = new Map(), byPost = new Map();
function index() {
  byKey = new Map(); for (const p of S.posts) byKey.set(p.activity_id+'|'+p.day, p);
  byPost = new Map(); for (const a of S.apps) { if (!byPost.has(a.post_id)) byPost.set(a.post_id, []); byPost.get(a.post_id).push(a.approver_id); }
}
const approvers = p => (byPost.get(p.id) || []).filter(id => id !== p.user_id);
const isOk = p => approvers(p).length > 0;
const nameOf = uid => { const m = S.members.find(x => x.user_id === uid); return m ? m.name : 'Someone'; };
const actOf = id => S.acts.find(a => a.id === id);
const myActs = () => S.acts.filter(a => a.user_id === S.me && a.active);
const needsMyOk = () => S.posts.filter(p => p.user_id !== S.me && !isOk(p) && p.day >= ymd(addDays(new Date(),-14)));

function weekStats(uid, ws) {
  const acts = S.acts.filter(a => a.user_id === uid && a.active);
  let sched = 0, done = 0, pend = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), k = ymd(d);
    for (const a of acts) if (a.days.includes(d.getDay())) { sched++; const p = byKey.get(a.id+'|'+k); if (p) isOk(p) ? done++ : pend++; }
  }
  return {sched, done, pend};
}
function streak(uid) {
  const acts = S.acts.filter(a => a.user_id === uid && a.active);
  if (!acts.length) return 0;
  let n = 0, d = new Date();
  for (let i = 0; i < 120; i++, d = addDays(d, -1)) {
    const due = acts.filter(a => a.days.includes(d.getDay()));
    if (!due.length) continue;
    const ps = due.map(a => byKey.get(a.id+'|'+ymd(d)));
    if (ps.every(p => p && isOk(p))) { n++; continue; }
    if (i === 0 || ps.every(p => p)) continue;   // today still open, or waiting on approval
    break;
  }
  return n;
}

// ---------- rendering ----------
function render() {
  const v = $('#view');
  $('#tabs').hidden = S.screen !== 'app';
  if (S.screen === 'setup') v.innerHTML = setupHTML();
  else if (S.screen === 'auth') v.innerHTML = authHTML();
  else if (S.screen === 'join') v.innerHTML = joinHTML();
  else if (S.screen === 'app') {
    v.innerHTML = S.member && S.tab === 'crew' ? memberHTML(S.member) : ({today:todayHTML, feed:feedHTML, crew:crewHTML, me:meHTML}[S.tab])();
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === S.tab));
    if (S.tab === 'crew' && !S.member) weekGo(S.weekIdx, false);
    const n = needsMyOk().length, bd = $('#okbadge'); bd.hidden = !n; bd.textContent = n;
  }
  loadPhotos();
}

function hero(sub) { return '<div class="hero"><img class="logo" src="icons/icon-192.png" alt=""><h1>Taskmastr</h1><p>'+sub+'</p></div>'; }

function setupHTML() {
  return hero(TAGLINE) +
    '<div class="card"><h3>Almost ready</h3><p class="muted small" style="margin:6px 0 14px">This copy isn’t connected to a database yet. Add your Supabase details to <b>config.js</b> (the steps are in README.md).</p>' +
    '<button class="btn" data-do="demo">Preview with sample data</button></div>';
}
function authHTML() {
  const up = S.authMode === 'up';
  return hero(TAGLINE) +
    '<div class="seg"><button class="'+(up?'':'on')+'" data-do="authmode" data-v="in">Sign in</button><button class="'+(up?'on':'')+'" data-do="authmode" data-v="up">Create account</button></div>' +
    '<form id="authform" class="card">' +
    '<label class="f">Email<input type="email" id="aemail" autocomplete="email" required></label>' +
    '<label class="f">Password'+(up?' <small>at least 6 characters</small>':'')+'<input type="password" id="apass" minlength="6" autocomplete="'+(up?'new-password':'current-password')+'" required></label>' +
    '<p class="err" id="aerr" hidden></p><button class="btn" type="submit">'+(up?'Create account':'Sign in')+'</button></form>';
}
function joinHTML() {
  return hero('One more step: join your crew.') +
    '<form id="joinform" class="card"><label class="f">Your name <small>what friends see</small><input type="text" id="jname" maxlength="24" autocomplete="nickname" required></label>' +
    '<label class="f">Crew code <small>ask whoever set up the app</small><input type="text" id="jcode" autocomplete="off" autocapitalize="off" required></label>' +
    '<p class="err" id="jerr" hidden></p><button class="btn" type="submit">Join crew</button></form>' +
    '<p style="text-align:center"><button class="lnk" data-do="signout">Sign out</button></p>';
}

function photoBtn(p) { return '<button class="photo" data-do="view" data-p="'+esc(p.id)+'" aria-label="Open photo"><img data-path="'+esc(p.photo_path)+'" alt=""></button>'; }
function statusChip(p) {
  if (!p) return '';
  if (isOk(p)) return '<span class="chip ok">'+icon('ok')+'Approved</span>';
  return '<span class="chip wait">'+icon('wait')+'Waiting</span>';
}
function byLine(p) {
  const a = approvers(p).map(nameOf);
  return a.length ? 'Approved by '+esc(a.join(', ')) : 'Waiting for a friend to approve';
}
function presetButtons(action) {
  return PRESETS.map((p,i) => '<button type="button" data-do="'+action+'" data-i="'+i+'">'+tile(p,'s')+'<span>'+esc(p.name)+'</span></button>').join('');
}
// The four numbers, in one plain row.
function numbers(uid) {
  const w = weekStats(uid, monday(new Date())), s = streak(uid);
  const total = S.posts.filter(p => p.user_id === uid && isOk(p)).length;
  return '<div class="nums"><div><b>'+w.done+'<small>/'+w.sched+'</small></b><span>this week</span></div><div><b>'+w.pend+'</b><span>waiting</span></div><div><b>'+s+'</b><span>day streak</span></div><div><b>'+total+'</b><span>last 90 days</span></div></div>';
}

function todayHTML() {
  const d = new Date(), k = today(), mine = myActs();
  const due = mine.filter(a => a.days.includes(d.getDay()));
  let h = '<div class="top"><div><p class="date">'+DAYS[d.getDay()]+' '+d.getDate()+' '+MONTHS[d.getMonth()]+'</p><h1>Today</h1></div></div>';
  if (S.loadErr) h += '<div class="note-box">'+esc(S.loadErr)+' <button class="lnk" data-do="refresh">Retry</button></div>';
  const n = needsMyOk().length;
  if (n) h += '<button class="nudge" data-do="tab" data-v="feed"><span class="t"><b>'+n+' '+(n===1?'post needs':'posts need')+' your OK</b></span>'+icon('chev','chev')+'</button>';
  if (!mine.length) {
    return h + '<div class="card"><h3>What do you want to stick to?</h3><p class="muted small" style="margin:6px 0 16px">Pick one, or make your own.</p>' +
      '<div class="presets">'+presetButtons('preset')+'</div>' +
      '<div style="margin-top:16px"><button class="btn line" data-do="addact">'+icon('plus','ico')+'Make my own</button></div></div>';
  }
  if (!due.length) h += '<div class="empty"><span class="tile">'+aIco('check')+'</span>Nothing due today.</div>';
  for (const a of due) {
    const p = byKey.get(a.id+'|'+k);
    if (p) {
      h += '<button class="card act done" data-do="view" data-p="'+esc(p.id)+'">'+tile(a)+'<span class="t"><b>'+esc(a.name)+'</b><span>'+(isOk(p) ? icon('ok','ok')+byLine(p) : 'Posted. Waiting for a friend.')+'</span></span><span class="thumb"><img data-path="'+esc(p.photo_path)+'" alt=""></span></button>';
    } else {
      h += '<div class="card"><div class="act">'+tile(a)+'<span class="t"><b>'+esc(a.name)+'</b>'+(a.details ? '<span>'+esc(a.details)+'</span>' : '')+'</span></div>' +
        '<div style="margin-top:14px"><button class="btn" data-do="post" data-a="'+esc(a.id)+'" data-d="'+k+'">'+icon('cam','ico')+'Post photo</button></div></div>';
    }
  }
  const w = weekStats(S.me, monday(d)), s = streak(S.me);
  h += '<p class="foot-note">This week: '+w.done+' of '+w.sched+' approved · '+s+' day streak</p>';
  h += '<p class="center"><button class="lnk" data-do="post">'+icon('plus','ico')+'Post something else</button></p>';
  return h;
}

function postCard(p) {
  const a = actOf(p.activity_id), mine = p.user_id === S.me, iApproved = (byPost.get(p.id)||[]).includes(S.me);
  let foot;
  if (!mine && !iApproved && !isOk(p)) foot = '<div style="margin-top:12px"><button class="btn" data-do="approve" data-p="'+esc(p.id)+'">'+icon('ok','ico')+'Approve</button></div>';
  else if (iApproved) foot = '<div class="act2"><span class="small muted">'+icon('ok','okm')+'You approved this</span><button class="lnk" data-do="unapprove" data-p="'+esc(p.id)+'">Undo</button></div>';
  else foot = '<p class="by">'+byLine(p)+'</p>';
  return '<article class="card post"><div class="act">'+tile(a,'s')+'<span class="t"><b>'+esc(a ? a.name : 'Activity')+'</b><span>'+esc(nameOf(p.user_id))+(mine?' (you)':'')+' · '+nice(p.day)+'</span></span>'+statusChip(p)+'</div>' +
    photoBtn(p) + (p.note ? '<p class="note">'+esc(p.note)+'</p>' : '') + foot + '</article>';
}
function feedHTML() {
  const ok = needsMyOk(), okIds = new Set(ok.map(p => p.id));
  const rest = S.posts.filter(p => !okIds.has(p.id)).slice(0, 40);
  let h = '<div class="top"><h1>Feed</h1><button class="lnk" data-do="refresh">Refresh</button></div>';
  if (ok.length) h += '<h2 class="sec2">Needs your OK</h2>' + ok.map(postCard).join('');
  else h += '<p class="note-box">All caught up. Nothing waiting for your OK.</p>';
  h += '<h2 class="sec2">Recent</h2>' + (rest.length ? rest.map(postCard).join('') : '<p class="empty">Nothing posted yet.</p>');
  return h;
}

// One person's week: Monday to Sunday, each day listing what's due and how it went.
function weekCard(m) {
  const uid = m.user_id, ws = monday(new Date()), t = today(), oldest = ymd(addDays(new Date(), -7));
  const w = weekStats(uid, ws), s = streak(uid), acts = S.acts.filter(a => a.user_id === uid);
  let days = '';
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), k = ymd(d), items = [];
    for (const a of acts) {
      const p = byKey.get(a.id+'|'+k), due = a.active && a.days.includes(d.getDay());
      if (!due && !p) continue;
      const label = aIco(iconOf(a))+'<span>'+esc(a.name)+'</span>';
      if (p) { items.push('<button class="pill '+(isOk(p)?'ok':'wait')+'" data-do="view" data-p="'+esc(p.id)+'">'+label+icon(isOk(p)?'ok':'wait','st')+'</button>'); continue; }
      const cls = k < t ? 'miss' : 'todo';
      if (uid === S.me && k <= t && k >= oldest) items.push('<button class="pill '+cls+'" data-do="post" data-a="'+esc(a.id)+'" data-d="'+k+'">'+label+'</button>');
      else items.push('<span class="pill '+cls+'">'+label+'</span>');
    }
    days += '<div class="wd'+(k===t?' now':'')+'"><span class="wl">'+SHORT[d.getDay()]+'<b>'+d.getDate()+'</b></span><span class="wi">'+(items.join('') || '<span class="rest">Rest</span>')+'</span></div>';
  }
  return '<section class="wcard"><div class="act"><span class="av s">'+initial(m.name)+'</span><span class="t"><b>'+esc(m.name)+(uid===S.me?' (you)':'')+'</b><span>'+w.done+' of '+w.sched+' approved · '+s+' day streak</span></span>' +
    '<button class="lnk" data-do="member" data-u="'+esc(uid)+'">Photos'+icon('chev','chev')+'</button></div>'+days+'</section>';
}
function crewHTML() {
  const ws = monday(new Date()), end = addDays(ws, 6);
  // You first, then everyone else in the order they joined.
  const people = [...S.members.filter(m => m.user_id === S.me), ...S.members.filter(m => m.user_id !== S.me)];
  let h = '<div class="top"><div><p class="date">'+ws.getDate()+' '+MONTHS[ws.getMonth()]+' – '+end.getDate()+' '+MONTHS[end.getMonth()]+'</p><h1>This week</h1></div></div>';
  if (!people.length) return h + '<p class="empty">No one here yet.</p>';
  S.weekIdx = Math.min(S.weekIdx || 0, people.length - 1);
  h += '<div class="wdots">'+people.map((m,i) => '<button data-do="wgo" data-v="'+i+'" class="'+(i===S.weekIdx?'on':'')+'">'+esc(m.name)+'</button>').join('')+'</div>';
  return h + '<div class="weeks" id="weeks">'+people.map(weekCard).join('')+'</div>' +
    '<p class="foot-note">Swipe to see each person’s week. Only approved photos count.</p>';
}
// Keeps the name buttons above the cards in step with the swiping.
function weekGo(i, smooth) {
  const wk = $('#weeks'); if (!wk) return;
  const cards = wk.querySelectorAll('.wcard'); if (!cards[i]) return;
  wk.scrollTo({left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: smooth ? 'smooth' : 'auto'});
}
function weekMarks() {
  const wk = $('#weeks'); if (!wk) return;
  const cards = wk.querySelectorAll('.wcard'), step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 1;
  const i = Math.max(0, Math.min(cards.length - 1, Math.round(wk.scrollLeft / step)));
  if (i === S.weekIdx) return;
  S.weekIdx = i;
  document.querySelectorAll('.wdots button').forEach((b,j) => b.classList.toggle('on', j === i));
}

function actRows(acts, edit) {
  return '<div class="list">' + acts.map(a => (edit ? '<button data-do="editact" data-a="'+esc(a.id)+'">' : '<div>') + tile(a,'s') +
    '<span class="t"><b>'+esc(a.name)+'</b><span class="sub">'+(a.active ? daysText(a.days) : 'Archived')+'</span></span>' + (edit ? icon('chev','chev')+'</button>' : '</div>')).join('') + '</div>';
}
function memberHTML(uid) {
  const m = S.members.find(x => x.user_id === uid) || {name:'Someone'};
  const photos = S.posts.filter(p => p.user_id === uid).slice(0, 24);
  const acts = S.acts.filter(a => a.user_id === uid && a.active);
  let h = '<button class="lnk" data-do="back" style="margin-left:-4px">'+icon('back','ico')+'Crew</button>';
  h += '<div class="top"><div class="row"><span class="av">'+initial(m.name)+'</span><h1>'+esc(m.name)+'</h1></div></div>' + numbers(uid);
  h += '<h2 class="sec2">Activities</h2>' + (acts.length ? actRows(acts, false) : '<p class="muted">None yet.</p>');
  h += '<h2 class="sec2">Photos</h2>' + (photos.length ? '<div class="grid3">'+photos.map(p => '<button data-do="view" data-p="'+esc(p.id)+'" aria-label="Open photo"><img data-path="'+esc(p.photo_path)+'" alt="">'+(isOk(p)?'':'<span class="w">'+icon('wait')+'</span>')+'</button>').join('')+'</div>' : '<p class="muted">No photos yet.</p>');
  return h;
}
function meHTML() {
  const all = S.acts.filter(a => a.user_id === S.me);
  let h = '<div class="top"><div class="row"><span class="av">'+initial(nameOf(S.me))+'</span><h1>'+esc(nameOf(S.me))+'</h1></div></div>' + numbers(S.me);
  h += '<div class="sec"><h2>My activities</h2><button class="lnk" data-do="addact">'+icon('plus','ico')+'Add</button></div>';
  h += all.length ? actRows(all, true) : '<p class="muted">Add your first activity to start.</p>';
  h += '<h2 class="sec2">Account</h2><div class="list plain"><button data-do="rename"><span class="t">Change my name</span><span class="sub">'+esc(nameOf(S.me))+'</span></button><button data-do="signout"><span class="t" style="color:var(--bad)">Sign out</span><span class="sub">'+esc(S.email)+'</span></button></div>';
  if (S.api && S.api.demo) h += '<p class="foot-note">You’re looking at sample data. Nothing here is saved.</p>';
  return h;
}

// ---------- photos ----------
async function loadPhotos() {
  const imgs = [...document.querySelectorAll('img[data-path]')];
  const need = [...new Set(imgs.map(i => i.dataset.path).filter(p => !S.urls[p]))];
  if (need.length && S.api) { try { Object.assign(S.urls, await S.api.urls(need)); } catch (e) {} }
  for (const i of document.querySelectorAll('img[data-path]')) { const u = S.urls[i.dataset.path]; if (u && i.getAttribute('src') !== u) i.src = u; }
}

// ---------- sheets ----------
function openSheet(html) {
  const s = $('#sheet'); s.querySelector('.card2').innerHTML = '<div class="grab"></div>' + html; s.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add('on')));
  loadPhotos();
}
function closeSheet() {
  const s = $('#sheet'); s.classList.remove('on'); S.pick = null; S.form = null;
  setTimeout(() => { if (!s.classList.contains('on')) { s.hidden = true; s.querySelector('.card2').innerHTML = ''; } }, 300);
}
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }
function showErr(id, t) { const e = $(id); if (e) { e.textContent = t; e.hidden = false; } }

function postSheet(actId, day) {
  const acts = myActs(); if (!acts.length) return;
  const fixed = actOf(actId), a = fixed || acts[0];
  const opts = [...Array(8)].map((_,i) => ymd(addDays(new Date(), -i)));
  if (!opts.includes(day)) day = opts[0];
  S.pick = null;
  const actField = fixed
    ? '<div class="act" style="margin-bottom:16px">'+tile(a)+'<span class="t"><b>'+esc(a.name)+'</b></span></div><input type="hidden" id="pact" value="'+esc(a.id)+'">'
    : '<div class="f">What did you do?<div class="row"><span id="ptile">'+tile(a)+'</span><select id="pact" class="grow" aria-label="Activity">'+acts.map(x => '<option value="'+esc(x.id)+'"'+(x.id===a.id?' selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></div></div>';
  openSheet('<div class="shead"><h2>Post photo</h2><button class="lnk" data-do="close">Cancel</button></div><form id="postform">' + actField +
    '<div class="pick" id="pickbox"><span class="tile">'+icon('cam','ai')+'</span><span>Tap to take or choose a photo</span><input type="file" id="pfile" accept="image/*" aria-label="Photo"></div>' +
    '<label class="f">Note <small>(optional)</small><input type="text" id="pnote" maxlength="140" placeholder="e.g. 40 lengths" autocomplete="off"></label>' +
    '<label class="f">Day<select id="pday">'+opts.map(o => '<option value="'+o+'"'+(o===day?' selected':'')+'>'+nice(o)+(o===today()||o===ymd(addDays(new Date(),-1))?', '+parse(o).getDate()+' '+MONTHS[parse(o).getMonth()]:'')+'</option>').join('')+'</select></label>' +
    '<div class="note-box" id="preplace" hidden>You already posted this one. Posting again replaces the photo and its approvals.</div>' +
    '<p class="err" id="perr" hidden></p><button class="btn" type="submit" id="psend">Post</button></form>');
  checkReplace();
}
function checkReplace() { const a = $('#pact'), d = $('#pday'), r = $('#preplace'); if (a && d && r) r.hidden = !byKey.get(a.value+'|'+d.value); }

function actSheet(a, preset) {
  const isNew = !a; a = a || {name:'', details:'', days:[], icon:''};
  if (preset) a = {...a, name:preset.name, details:preset.details, days:[...preset.days], icon:preset.icon};
  // Existing activities still on the default star get a suggestion from their name, so one tap on Save sets it.
  let ic = ICON_IDS.has(a.icon) ? a.icon : '';
  if (!isNew && ic === 'star') ic = guessIcon(a.name);
  S.form = {id:a.id || null, days:new Set(a.days), active:a.active !== false, icon:ic || guessIcon(a.name), iconSet:!!preset || (!isNew && ic !== '')};
  openSheet('<div class="shead"><h2>'+(isNew?'New activity':'Edit activity')+'</h2><button class="lnk" data-do="close">Cancel</button></div><form id="actform">' +
    '<label class="f">Name<input type="text" id="fname" maxlength="40" value="'+esc(a.name)+'" placeholder="e.g. Swimming, Work block, Study" required></label>' +
    '<div class="f"><span>Icon <span class="ichosen" id="ichosen">'+esc(iconLabel(S.form.icon))+'</span></span><div class="icons" id="iconpick">'+ICONS.map(([id,label]) => '<button type="button" data-do="icon" data-v="'+id+'" class="'+(id===S.form.icon?'on':'')+'" aria-pressed="'+(id===S.form.icon)+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+aIco(id)+'</button>').join('')+'</div></div>' +
    '<div class="f">Days it’s due<div class="daypick">'+ORDER.map(d => '<button type="button" data-do="day" data-v="'+d+'" class="'+(S.form.days.has(d)?'on':'')+'" aria-pressed="'+S.form.days.has(d)+'" aria-label="'+DAYS[d]+'">'+LETTER[d]+'</button>').join('')+'</div></div>' +
    '<label class="f">Notes <small>(optional)</small><textarea id="fdet" maxlength="300">'+esc(a.details)+'</textarea></label>' +
    '<p class="err" id="ferr" hidden></p><button class="btn" type="submit">Save</button>' +
    (isNew ? '' : '<p style="text-align:center;margin-top:8px"><button type="button" class="lnk'+(S.form.active?' bad':'')+'" data-do="archive">'+(S.form.active?'Archive activity':'Bring back activity')+'</button></p>') + '</form>');
}
function setIcon(id, manual) {
  if (!S.form || !ICON_IDS.has(id)) return;
  S.form.icon = id; if (manual) S.form.iconSet = true;
  document.querySelectorAll('#iconpick button').forEach(b => { const on = b.dataset.v === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const c = $('#ichosen'); if (c) c.textContent = iconLabel(id);
}
function viewSheet(id) {
  const p = S.posts.find(x => x.id === id); if (!p) return;
  const a = actOf(p.activity_id), mine = p.user_id === S.me, iApproved = (byPost.get(p.id)||[]).includes(S.me);
  openSheet('<div class="shead"><div class="act">'+tile(a)+'<span class="t"><b>'+esc(a ? a.name : 'Proof')+'</b><span>'+esc(nameOf(p.user_id))+' · '+nice(p.day)+'</span></span></div><button class="lnk" data-do="close">Done</button></div>' +
    '<div class="big"><img data-path="'+esc(p.photo_path)+'" alt="Photo proof"></div>' + (p.note ? '<p style="margin-top:12px">'+esc(p.note)+'</p>' : '') +
    '<div class="row between" style="margin:14px 0"><span class="small muted">'+byLine(p)+'</span>'+statusChip(p)+'</div>' +
    (mine ? '<button class="btn line" data-do="delpost" data-p="'+esc(p.id)+'">Delete this post</button>'
          : (iApproved ? '<button class="btn line" data-do="unapprove" data-p="'+esc(p.id)+'">Take back my approval</button>' : '<button class="btn" data-do="approve" data-p="'+esc(p.id)+'">'+icon('ok','ico')+'Approve</button>')));
}
function nameSheet() {
  openSheet('<div class="shead"><h2>Your name</h2><button class="lnk" data-do="close">Cancel</button></div><form id="nameform"><label class="f">What friends see<input type="text" id="nname" maxlength="24" value="'+esc(nameOf(S.me))+'" required></label><p class="err" id="nerr" hidden></p><button class="btn" type="submit">Save</button></form>');
}

// ---------- image ----------
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth*s); c.height = Math.round(img.naturalHeight*s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
    if (!b) throw new Error('encode');
    return b;
  } finally { URL.revokeObjectURL(url); }
}

// ---------- actions ----------
async function refresh(quiet) {
  if (!S.api) return;
  try {
    const d = await S.api.loadAll();
    S.members = d.members || []; S.acts = (d.activities || []).map(a => ({...a, days:(a.days||[]).map(Number), icon:iconOf(a)}));
    S.posts = d.posts || []; S.apps = d.approvals || []; S.loadErr = ''; index();
  } catch (e) { S.loadErr = 'Couldn’t reach the server.'; if (!quiet) toast(S.loadErr); }
}
async function afterAuth() {
  const s = await S.api.session();
  if (!s) { S.screen = 'auth'; return render(); }
  S.me = s.userId; S.email = s.email || '';
  await refresh(true);
  S.screen = S.members.some(m => m.user_id === S.me) ? 'app' : (S.loadErr ? 'app' : 'join');
  render();
}
async function act(fn, okText) {
  try { await fn(); await refresh(true); render(); if (okText) toast(okText); return true; }
  catch (e) { toast(errMsg(e)); return false; }
}

document.addEventListener('click', async e => {
  const t = e.target.closest('[data-do],[data-tab]'); if (!t) return;
  if (t.dataset.tab) { S.tab = t.dataset.tab; S.member = null; render(); window.scrollTo(0,0); return; }
  const v = t.dataset.v;
  switch (t.dataset.do) {
    case 'demo': S.api = demoApi(); await afterAuth(); break;
    case 'authmode': S.authMode = v; render(); break;
    case 'tab': S.tab = v; S.member = null; render(); window.scrollTo(0,0); break;
    case 'refresh': await refresh(); render(); break;
    case 'member': S.member = t.dataset.u; render(); window.scrollTo(0,0); break;
    case 'back': S.member = null; render(); break;
    case 'wgo': weekGo(+v, true); break;
    case 'post': postSheet(t.dataset.a, t.dataset.d); break;
    case 'view': viewSheet(t.dataset.p); break;
    case 'close': closeSheet(); break;
    case 'addact': actSheet(null); break;
    case 'preset': actSheet(null, PRESETS[+t.dataset.i]); break;
    
    case 'editact': actSheet(actOf(t.dataset.a)); break;
    case 'icon': setIcon(v, true); break;
    case 'day': { const d = +v; S.form.days.has(d) ? S.form.days.delete(d) : S.form.days.add(d); t.classList.toggle('on', S.form.days.has(d)); t.setAttribute('aria-pressed', S.form.days.has(d)); break; }
    case 'archive': { const a = actOf(S.form.id); if (!a) break; const on = !S.form.active; if (await act(() => S.api.saveActivity({...a, active:on}), on ? 'Activity is back' : 'Activity archived')) closeSheet(); break; }
    case 'approve': t.disabled = true; await act(() => S.api.approve(t.dataset.p), 'Approved'); if (!$('#sheet').hidden) viewSheet(t.dataset.p); break;
    case 'unapprove': t.disabled = true; await act(() => S.api.unapprove(t.dataset.p), 'Approval taken back'); if (!$('#sheet').hidden) viewSheet(t.dataset.p); break;
    case 'delpost': {
      if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Tap again to delete'; t.style.color = 'var(--bad)'; t.style.borderColor = 'var(--bad)'; break; }
      const p = S.posts.find(x => x.id === t.dataset.p); if (!p) break; t.disabled = true;
      if (await act(() => S.api.deletePost(p), 'Post deleted')) closeSheet(); break;
    }
    case 'rename': nameSheet(); break;
    case 'signout': await S.api.signOut(); S.me = null; S.members = []; S.acts = []; S.posts = []; S.apps = []; S.urls = {}; S.tab = 'today'; S.screen = 'auth'; render(); break;
  }
});

document.addEventListener('scroll', e => { if (e.target && e.target.id === 'weeks') weekMarks(); }, true);

// While typing a new activity's name, pick a matching icon until the person chooses one themselves.
document.addEventListener('input', e => {
  if (e.target.id === 'fname' && S.form && !S.form.iconSet) setIcon(guessIcon(e.target.value), false);
});

document.addEventListener('change', e => {
  if (e.target.id === 'pfile') {
    const f = e.target.files[0]; if (!f) return; S.pick = f; const box = $('#pickbox');
    const img = document.createElement('img'); img.alt = 'Your photo'; img.src = URL.createObjectURL(f);
    img.onerror = () => { const sp = box.querySelector('span:not(.tile)'); if (sp) { sp.hidden = false; sp.textContent = 'Photo added'; } };
    box.querySelectorAll('.tile,img,small').forEach(n => n.remove()); box.querySelector('span').hidden = true; box.prepend(img);
    $('#perr').hidden = true;
  }
  if (e.target.id === 'pact') { const t = $('#ptile'); if (t) t.innerHTML = tile(actOf(e.target.value)); }
  if (e.target.id === 'pact' || e.target.id === 'pday') checkReplace();
});

document.addEventListener('submit', async e => {
  e.preventDefault();
  const id = e.target.id, btn = e.target.querySelector('button[type=submit]');
  if (id === 'authform') {
    const email = $('#aemail').value.trim(), pw = $('#apass').value; btn.disabled = true;
    try {
      if (S.authMode === 'up') { const r = await S.api.signUp(email, pw); if (r.needsConfirm) { showErr('#aerr', 'Check your email and tap the confirm link, then come back here and sign in.'); S.authMode = 'in'; btn.disabled = false; return; } }
      else await S.api.signIn(email, pw);
      await afterAuth();
    } catch (er) { showErr('#aerr', errMsg(er)); btn.disabled = false; }
  }
  if (id === 'joinform') {
    btn.disabled = true;
    try { await S.api.join($('#jcode').value.trim(), $('#jname').value.trim()); await afterAuth(); }
    catch (er) { showErr('#jerr', errMsg(er)); btn.disabled = false; }
  }
  if (id === 'nameform') {
    const n = $('#nname').value.trim().slice(0,24); if (!n) return; btn.disabled = true;
    if (await act(() => S.api.rename(n), 'Name saved')) closeSheet(); else btn.disabled = false;
  }
  if (id === 'actform') {
    const name = $('#fname').value.trim(), days = [...S.form.days];
    if (!name) return showErr('#ferr', 'Give it a name.');
    if (!days.length) return showErr('#ferr', 'Pick at least one day.');
    btn.disabled = true;
    if (await act(() => S.api.saveActivity({id:S.form.id, name, details:$('#fdet').value.trim(), days, active:S.form.active, icon:S.form.icon}), 'Saved')) closeSheet(); else btn.disabled = false;
  }
  if (id === 'postform') {
    if (!S.pick) return showErr('#perr', 'Add a photo. No photo, no proof.');
    const activity_id = $('#pact').value, day = $('#pday').value, note = $('#pnote').value.trim().slice(0,140);
    btn.disabled = true; btn.textContent = 'Uploading…';
    let blob;
    try { blob = await shrink(S.pick); } catch (er) { btn.disabled = false; btn.textContent = 'Post'; return showErr('#perr', 'Couldn’t read that photo. Try another one.'); }
    const ok = await act(() => S.api.post({activity_id, day, blob, note, replace:byKey.get(activity_id+'|'+day)}), 'Posted. Waiting for a friend to approve.');
    if (ok) closeSheet(); else { btn.disabled = false; btn.textContent = 'Post'; }
  }
});

document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && S.screen === 'app') { await refresh(true); render(); } });
setInterval(async () => { if (document.visibilityState === 'visible' && S.screen === 'app' && $('#sheet').hidden) { await refresh(true); render(); } }, 60000);

// ---------- boot ----------
(async () => {
  const cfg = window.PROOF_CONFIG || {};
  const ready = cfg.supabaseUrl && cfg.supabaseAnonKey && !/YOUR-/.test(cfg.supabaseUrl + cfg.supabaseAnonKey);
  if (/[?&]demo\b/.test(location.search) || !ready) {
    if (/[?&]demo\b/.test(location.search)) { S.api = demoApi(); return afterAuth(); }
    S.screen = 'setup'; return render();
  }
  if (!window.supabase) { $('#view').innerHTML = hero('Couldn’t load. Check your connection and reopen the app.'); return; }
  S.api = realApi(cfg);
  try { await afterAuth(); } catch (e) { $('#view').innerHTML = hero('Couldn’t reach the server. Close and reopen the app.'); }
})();
})();
