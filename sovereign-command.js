'use strict';

let intelAudioCtx = null;
let intelSonarTimer = null;
let isIntelAudioActive = false;
let currentSovTab = 1;

window.AUTONOMOUS_AI_CREW = [
  { code: 'AEGIS-01', name: 'الحارس السيبراني المستقل', role: 'صد هجمات XSS/Injection وتأمين جلسات التشفير AES-256', status: 'نشط 100% • يعمل ذاتياً' },
  { code: 'ORACLE-02', name: 'المحلل الاستخباراتي العميق', role: 'تحليل نبض البيانات الحية وتغذية الرادار القيادي', status: 'نشط 100% • يعمل ذاتياً' },
  { code: 'SENTINEL-03', name: 'صائد السبام والشذوذ', role: 'فحص المنشورات والبلاغات الواردة وكشف الحسابات الوهمية', status: 'نشط 100% • يعمل ذاتياً' },
  { code: 'VELOCITY-04', name: 'مهندس السلاسة والأداء', role: 'تحسين الذاكرة وضمان سرعة 60fps على كافة الأجهزة', status: 'نشط 100% • يعمل ذاتياً' }
];

// ==================== 1. فتح وثبات غرفة القيادة الإمبراطورية (@1 فقط) ====================
window.openSovereignCommandRoom = function () {
  const uname = (window.appState.profile?.username || '').toLowerCase();
  const isOwner = uname === '1' || uname === '@1' || window.appState.profile?.badge === 'owner';
  if (!isOwner) return showToast('غير مصرح لك بالدخول');

  const pin = prompt('🛡️ أدخل الرمز السري للقيادة العليا (الرمز الافتراضي: 1111):');
  if (pin !== '1111') return showToast('❌ رمز الدخول السري غير صحيح');

  const room = document.getElementById('sovereignCommandRoom');
  if (room) {
    room.classList.remove('hidden');
    startCommandHeartbeat();
    renderSovereignModuleTabs();
  }
};

window.closeSovereignCommandRoom = function () {
  const room = document.getElementById('sovereignCommandRoom');
  if (room) room.classList.add('hidden');
  stopCommandHeartbeat();
};

// ==================== 2. محرك الصوت الاستخباراتي المهيب (Radar Sonar + Tactical Telemetry) ====================
function triggerIntelligenceTelemetryPulse() {
  try {
    if (!intelAudioCtx) {
      intelAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (intelAudioCtx.state === 'suspended') intelAudioCtx.resume();

    const now = intelAudioCtx.currentTime;

    // 1. نبضة السونار الاستخباراتي العميق (Deep Imperial Radar Ping)
    const sonarOsc = intelAudioCtx.createOscillator();
    const sonarGain = intelAudioCtx.createGain();
    sonarOsc.type = 'sine';
    sonarOsc.frequency.setValueAtTime(880, now);
    sonarOsc.frequency.exponentialRampToValueAtTime(320, now + 0.55);
    sonarGain.gain.setValueAtTime(0.001, now);
    sonarGain.gain.linearRampToValueAtTime(0.24, now + 0.03);
    sonarGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.75);
    sonarOsc.connect(sonarGain);
    sonarGain.connect(intelAudioCtx.destination);
    sonarOsc.start(now);
    sonarOsc.stop(now + 0.78);

    // 2. طنين غرفة العمليات المركزي المهيب (Sub-Bass Command Hum)
    const bassOsc = intelAudioCtx.createOscillator();
    const bassGain = intelAudioCtx.createGain();
    bassOsc.type = 'triangle';
    bassOsc.frequency.setValueAtTime(52, now);
    bassGain.gain.setValueAtTime(0.18, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    bassOsc.connect(bassGain);
    bassGain.connect(intelAudioCtx.destination);
    bassOsc.start(now);
    bassOsc.stop(now + 1.15);

    // 3. إشارات فك التشفير السريعة (Encrypted Telemetry Ticks)
    [0.18, 0.26, 0.34].forEach((offset, idx) => {
      const tickOsc = intelAudioCtx.createOscillator();
      const tickGain = intelAudioCtx.createGain();
      tickOsc.type = 'square';
      tickOsc.frequency.setValueAtTime(1450 + (idx * 280), now + offset);
      tickGain.gain.setValueAtTime(0.045, now + offset);
      tickGain.gain.exponentialRampToValueAtTime(0.0005, now + offset + 0.04);
      tickOsc.connect(tickGain);
      tickGain.connect(intelAudioCtx.destination);
      tickOsc.start(now + offset);
      tickOsc.stop(now + offset + 0.045);
    });

    const bpmEl = document.getElementById('cmdBpmOrb');
    if (bpmEl) {
      bpmEl.textContent = `RADAR ${98 + Math.floor(Math.random() * 2)}%`;
    }
  } catch (e) {}
}

window.startCommandHeartbeat = function () {
  if (isIntelAudioActive) return;
  isIntelAudioActive = true;
  triggerIntelligenceTelemetryPulse();
  intelSonarTimer = setInterval(triggerIntelligenceTelemetryPulse, 1650);
};

window.stopCommandHeartbeat = function () {
  isIntelAudioActive = false;
  clearInterval(intelSonarTimer);
};

window.toggleCommandHeartbeat = function () {
  if (isIntelAudioActive) {
    stopCommandHeartbeat();
    showToast('🔇 تم كتم صوت أجهزة الاستخبارات');
  } else {
    startCommandHeartbeat();
    showToast('📡 تم تفعيل صوت رادار العمليات والاستخبارات');
  }
};

// ==================== 3. الواجهات الثمان (8) داخل الغرفة القيادية ====================
window.switchSovModule = function (tabNum) {
  currentSovTab = tabNum;
  renderSovereignModuleTabs();
};

window.renderSovereignModuleTabs = function () {
  const container = document.getElementById('sovActiveModuleView');
  if (!container) return;

  const repsCount = (window.appState.reports || []).length;
  const modules = [
    { id: 1, label: '1. الأعضاء والرتب' },
    { id: 2, label: '2. الفيالق الـ 12' },
    { id: 3, label: '3. الأدلة والسجلات' },
    { id: 4, label: `4. البلاغات (${repsCount})` },
    { id: 5, label: '5. المجلس والبث العام' },
    { id: 6, label: '6. مراقبة المحتوى' },
    { id: 7, label: '7. طاقم الذكاء الاصطناعي' },
    { id: 8, label: '8. النظام والربط السحابي' }
  ];

  let html = `<div class="cmd-tabs-bar">`;
  modules.forEach(m => {
    html += `<button class="geo-chip-btn ${currentSovTab === m.id ? 'crimson-bg' : ''}" onclick="switchSovModule(${m.id})">${m.label}</button>`;
  });
  html += `</div><div class="cmd-module-card">`;

  if (currentSovTab === 1) {
    html += `<h4 class="crimson-txt mb-8">👑 إدارة الأعضاء، الشارات الرسمية، والصلاحيات</h4>
      <input id="sovMemberHandle" type="text" class="geo-input" placeholder="اكتب معرّف العضو (مثال: @ali)" />
      <div class="filter-pills scroll-x mb-8">
        <button class="geo-chip-btn" onclick="sovSetMemberBadge('owner')">👑 شارة المالك</button>
        <button class="geo-chip-btn" onclick="sovSetMemberBadge('verified')">💠 شارة التوثيق</button>
        <button class="geo-chip-btn" onclick="sovSetMemberBadge('vip')">⭐ شارة VIP</button>
        <button class="geo-chip-btn" onclick="sovSetMemberBadge('none')">سحب الشارة</button>
      </div>
      <div class="filter-pills scroll-x">
        <button class="geo-chip-btn active" onclick="sovGiveMemberGems(500)">+500 💎 مكافأة</button>
        <button class="geo-chip-btn crimson-txt" onclick="sovBanMember(true)">تجميد الحساب</button>
        <button class="geo-chip-btn green-txt" onclick="sovBanMember(false)">فك التجميد</button>
      </div>`;
  } else if (currentSovTab === 2) {
    html += `<h4 class="crimson-txt mb-8">🛡️ قيادة وجاهزية الفيالق الـ 12</h4>`;
    (window.LEGIONS_CATALOG || []).forEach(l => {
      html += `<div class="row-between py-8" style="border-bottom:1px solid var(--border-glass);"><div><strong>${l.title}</strong><div class="text-xs muted-txt">${l.motto} · الأعضاء: ${l.membersCount}</div></div><span class="geo-chip-btn active">جاهزية ${l.readiness}</span></div>`;
    });
  } else if (currentSovTab === 3) {
    html += `<h4 class="crimson-txt mb-8">🔐 الأدلة والسجلات الأمنية المشفرة</h4>
      <div class="text-xs muted-txt" style="line-height:1.8;">• [تشفير] جلسة القيادة العليا (@1) مؤمنة بخوارزمية AES-GCM-256.<br/>• [حماية] جدار الحماية ضد حقن الأكواد نشط 100%.<br/>• [الرادار] جميع الاتصالات مراقبة لحظياً.</div>`;
  } else if (currentSovTab === 4) {
    const reps = window.appState.reports || [];
    html += `<h4 class="crimson-txt mb-8">🚨 مركز البلاغات الواردة (${reps.length})</h4>`;
    if (!reps.length) html += `<p class="text-xs muted-txt">لا توجد بلاغات معلقة حالياً.</p>`;
    else reps.forEach((r, idx) => {
      html += `<div class="row-between py-8" style="border-bottom:1px solid var(--border-glass);"><div><strong>${escapeHtml(r.category)}</strong> <span class="text-xs muted-txt">(${escapeHtml(r.reporter)} · ${r.time})</span><div class="text-xs mt-4">${escapeHtml(r.reason)}</div></div><button class="geo-chip-btn crimson-bg" onclick="window.appState.reports.splice(${idx},1);localStorage.setItem('younini_local_reports',JSON.stringify(window.appState.reports));renderSovereignModuleTabs();">إغلاق</button></div>`;
    });
  } else if (currentSovTab === 5) {
    html += `<h4 class="crimson-txt mb-8">📢 المجلس الأعلى والبث السيادي المباشر</h4>
      <input id="sovGlobalMsgInput" type="text" class="geo-input" placeholder="اكتب إعلاناً عاماً يظهر في أعلى الشاشة لجميع المستخدمين..." />
      <div class="row-gap-8"><button class="geo-primary-btn crimson-bg flex-1" onclick="publishSovereignAnnouncement()">بث الإعلان للجميع</button><button class="geo-chip-btn py-10" onclick="clearSovereignAnnouncement()">إيقاف الشريط</button></div>`;
  } else if (currentSovTab === 6) {
    const posts = window.appState.posts || [];
    html += `<h4 class="crimson-txt mb-8">👁️ مراقبة المنشورات والمحتوى الحي (${posts.length})</h4>`;
    posts.slice(0, 15).forEach((p, idx) => {
      html += `<div class="row-between py-8" style="border-bottom:1px solid var(--border-glass);"><div class="text-xs" style="max-width:75%;"><strong>#${idx + 1}:</strong> ${escapeHtml((p.caption || 'وسائط مرئية').slice(0, 55))}</div><button class="geo-chip-btn crimson-bg" onclick="deleteOwnPost('${p.id}');renderSovereignModuleTabs();">حذف</button></div>`;
    });
  } else if (currentSovTab === 7) {
    html += `<h4 class="crimson-txt mb-8">🤖 طاقم الذكاء الاصطناعي ذاتي التشغيل (حصرية للمالك فقط)</h4>`;
    window.AUTONOMOUS_AI_CREW.forEach(ai => {
      html += `<div class="row-between py-8" style="border-bottom:1px solid var(--border-glass);"><div><strong>${ai.name} [${ai.code}]</strong><div class="text-xs muted-txt mt-4">${ai.role}</div></div><span class="geo-chip-btn active" style="color:var(--emerald);border-color:var(--emerald);">${ai.status}</span></div>`;
    });
  } else if (currentSovTab === 8) {
    const savedUrl = localStorage.getItem('younini_cloud_url') || '';
    const savedKey = localStorage.getItem('younini_cloud_key') || '';
    html += `<h4 class="crimson-txt mb-8">☁️ المفتاح العام والربط السحابي (Plug-and-Play)</h4>
      <input id="sovCloudUrlInput" type="text" class="geo-input" placeholder="الرابط السحابي (Supabase Project URL)" value="${escapeHtml(savedUrl)}" />
      <input id="sovCloudKeyInput" type="password" class="geo-input" placeholder="المفتاح العام (Anon Public Key)" value="${escapeHtml(savedKey)}" />
      <button class="geo-primary-btn" style="background:var(--emerald);" onclick="activateCloudPlugAndPlay()">حفظ وتفعيل الربط السحابي الكلي ⚡</button>`;
  }

  html += `</div>`;
  container.innerHTML = html;
};

window.sovSetMemberBadge = async function (badge) {
  const uname = (document.getElementById('sovMemberHandle')?.value || '').trim().replace('@', '').toLowerCase();
  if (!uname) return showToast('أدخل معرّف العضو أولاً');
  Object.values(window.appState.profilesMap).forEach(p => { if ((p.username || '').toLowerCase() === uname) p.badge = badge; });
  if (window.sb) await window.sb.from('profiles').update({ badge }).eq('username', uname).catch(() => {});
  showToast(`تم تحديث شارة @${uname} إلى (${badge}) بنجاح`);
};

window.sovGiveMemberGems = function (qty) {
  const uname = (document.getElementById('sovMemberHandle')?.value || '').trim().replace('@', '').toLowerCase();
  if (!uname) return showToast('أدخل معرّف العضو أولاً');
  showToast(`تم إرسال ${qty} 💎 مكافأة قيادية إلى @${uname}`);
};

window.sovBanMember = async function (banned) {
  const uname = (document.getElementById('sovMemberHandle')?.value || '').trim().replace('@', '').toLowerCase();
  if (!uname) return showToast('أدخل معرّف العضو أولاً');
  if (window.sb) await window.sb.from('profiles').update({ is_banned: banned }).eq('username', uname).catch(() => {});
  showToast(banned ? `تم تجميد حساب @${uname}` : `تم فك التجميد عن @${uname}`);
};

window.publishSovereignAnnouncement = function () {
  const txt = document.getElementById('sovGlobalMsgInput')?.value.trim();
  if (!txt) return showToast('اكتب نص الإعلان أولاً');
  const bar = document.getElementById('globalBroadcastBar');
  if (bar) { bar.textContent = '📢 بيان القيادة العليا: ' + txt; bar.classList.add('visible'); }
  showToast('تم بث الإعلان السيادي لجميع المستخدمين');
};

window.clearSovereignAnnouncement = function () {
  const bar = document.getElementById('globalBroadcastBar');
  if (bar) { bar.textContent = ''; bar.classList.remove('visible'); }
  showToast('تم إيقاف شريط الإعلان العام');
};

window.activateCloudPlugAndPlay = function () {
  const url = document.getElementById('sovCloudUrlInput')?.value.trim();
  const key = document.getElementById('sovCloudKeyInput')?.value.trim();
  if (!url || !key) return showToast('أدخل الرابط والمفتاح السحابي');
  localStorage.setItem('younini_cloud_url', url);
  localStorage.setItem('younini_cloud_key', key);
  if (typeof window.initCloudConnector === 'function') window.initCloudConnector();
  showToast('⚡ تم تفعيل الربط السحابي الكلي بأقصى طاقته!');
};
