'use strict';

let voiceRecorder = null;
let voiceChunks = [];
let isRecordingVoice = false;
let liveCameraStream = null;

window.initChatAndLive = function () {
  renderChatOverview();
  updateNotifCounter();
};

window.setChatTab = function (tab) {
  window.appState.chatTab = tab;
  ['Primary', 'Groups', 'Requests', 'Saved'].forEach(t => {
    const el = document.getElementById('chatTab' + t);
    if (el) el.classList.toggle('active', t.toLowerCase() === tab);
  });
  renderChatOverview();
};

window.renderChatOverview = function () {
  const listEl = document.getElementById('chatOverviewList');
  if (!listEl) return;

  const q = (document.getElementById('chatSearchBox')?.value || '').trim().toLowerCase();
  const tab = window.appState.chatTab;

  if (tab === 'saved') {
    const saved = window.appState.savedMessages || [];
    listEl.innerHTML = saved.length
      ? saved.map(m => `<div class="chat-row-card"><div><div class="text-xs" style="color:var(--accent);">رسالة محفوظة ⭐</div><div class="text-sm mt-4">${escapeHtml(m)}</div></div></div>`).join('')
      : `<div class="glass-post-card" style="padding:20px;text-align:center;color:var(--text-muted);">لا توجد رسائل محفوظة بعد</div>`;
    return;
  }

  if (tab === 'groups') {
    const groups = JSON.parse(localStorage.getItem('younini_groups') || '[{"id":"grp-main","title":"مجلس القيادة العام","members":"@1, @all"}]');
    listEl.innerHTML = groups.map(g => `
      <div class="chat-row-card" onclick="openGroupChatRoom('${g.id}', '${escapeHtml(g.title)}')">
        <div class="row-gap-8">
          <div class="avatar-34" style="display:flex;align-items:center;justify-content:center;font-weight:900;">👥</div>
          <div><strong>${escapeHtml(g.title)}</strong><div class="text-xs muted-txt">${escapeHtml(g.members)}</div></div>
        </div>
        <span class="geo-chip-btn active">دخول</span>
      </div>
    `).join('');
    return;
  }

  if (tab === 'requests') {
    const reqs = JSON.parse(localStorage.getItem('younini_requests') || '[{"id":"req-1","user":"@alpha_9","note":"طلب مراسلة وانضمام للفيلق"}]');
    listEl.innerHTML = reqs.length ? reqs.map((r, idx) => `
      <div class="chat-row-card">
        <div><strong>${escapeHtml(r.user)}</strong><div class="text-xs muted-txt">${escapeHtml(r.note)}</div></div>
        <div class="row-gap-6">
          <button class="geo-chip-btn active" onclick="handleChatRequest(${idx}, true)">قبول</button>
          <button class="geo-chip-btn crimson-txt" onclick="handleChatRequest(${idx}, false)">رفض</button>
        </div>
      </div>
    `).join('') : `<div class="glass-post-card" style="padding:20px;text-align:center;color:var(--text-muted);">لا توجد طلبات معلقة</div>`;
    return;
  }

  const users = Object.values(window.appState.profilesMap).filter(u =>
    u.id !== window.appState.currentUser?.id &&
    (!q || (u.full_name || '').toLowerCase().includes(q) || (u.username || '').toLowerCase().includes(q))
  );

  if (!users.length) {
    listEl.innerHTML = `<div class="glass-post-card" style="padding:20px;text-align:center;color:var(--text-muted);">ابحث عن عضو لبدء المحادثة الفورية</div>`;
    return;
  }

  listEl.innerHTML = users.map(u => `
    <div class="chat-row-card" onclick="openDirectChatRoom('${u.id}')">
      <div class="row-gap-8">
        <img src="${escapeHtml(u.avatar_url)}" class="avatar-34" alt="" />
        <div><strong>${escapeHtml(u.full_name || u.username)} ${getGeoBadgeSVG(u.badge, u.username)}</strong><div class="text-xs muted-txt">@${escapeHtml(u.username)} · اضغط للمراسلة</div></div>
      </div>
      <span class="green-txt">●</span>
    </div>
  `).join('');
};

window.handleChatRequest = function (idx, accepted) {
  const reqs = JSON.parse(localStorage.getItem('younini_requests') || '[]');
  reqs.splice(idx, 1);
  localStorage.setItem('younini_requests', JSON.stringify(reqs));
  renderChatOverview();
  showToast(accepted ? 'تم قبول الطلب بنجاح ✓' : 'تم رفض الطلب');
};

window.openCreateGroupModal = function () { openModal('modalCreateGroup'); };

window.createNewGroup = function () {
  const title = document.getElementById('groupTitleInput').value.trim();
  const members = document.getElementById('groupMembersInput').value.trim() || '@1';
  if (!title) return showToast('أدخل اسم المجموعة');

  const groups = JSON.parse(localStorage.getItem('younini_groups') || '[]');
  groups.unshift({ id: 'grp-' + Date.now(), title, members });
  localStorage.setItem('younini_groups', JSON.stringify(groups));
  closeModal('modalCreateGroup');
  setChatTab('groups');
  showToast('تم تأسيس المجموعة بنجاح');
};

window.openDirectChatRoom = function (partnerId) {
  const partner = window.appState.profilesMap[partnerId] || { id: partnerId, full_name: 'عضو', username: 'user', avatar_url: '' };
  window.appState.activeChatPartner = partner;
  window.appState.activeChatGroup = null;
  document.getElementById('roomPartnerTitle').textContent = partner.full_name || partner.username;
  document.getElementById('roomPartnerAvatar').src = partner.avatar_url || `https://dicebear.com{partnerId}`;
  openModal('modalChatRoom');
  renderRoomMessages();
};

window.openGroupChatRoom = function (groupId, title) {
  window.appState.activeChatGroup = { id: groupId, title };
  window.appState.activeChatPartner = null;
  document.getElementById('roomPartnerTitle').textContent = title;
  document.getElementById('roomPartnerAvatar').src = `https://dicebear.com{groupId}`;
  openModal('modalChatRoom');
  renderRoomMessages();
};

window.closeChatRoom = function () {
  window.appState.activeChatPartner = null;
  window.appState.activeChatGroup = null;
  clearRoomReply();
  closeModal('modalChatRoom');
};

function getCurrentRoomKey() {
  if (window.appState.activeChatGroup) return window.appState.activeChatGroup.id;
  return [window.appState.currentUser?.id, window.appState.activeChatPartner?.id].sort().join('_');
}

window.renderRoomMessages = function () {
  const stream = document.getElementById('roomMessagesStream');
  if (!stream) return;

  const msgs = JSON.parse(localStorage.getItem('younini_msgs_' + getCurrentRoomKey()) || '[]');
  if (!msgs.length) {
    stream.innerHTML = `<div class="text-xs muted-txt" style="margin:auto;text-align:center;">المحادثة مشفرة. ابدأ بإرسال رسالة الآن 👋</div>`;
    return;
  }

  stream.innerHTML = msgs.map(m => {
    const isOut = m.sender_id === window.appState.currentUser?.id;
    let contentHtml = escapeHtml(m.text || '');
    if (m.media_type === 'audio' && m.media_url) {
      contentHtml = `<audio src="${escapeHtml(m.media_url)}" controls style="max-width:210px;height:34px;"></audio>`;
    } else if (m.media_type === 'image' && m.media_url) {
      contentHtml = `<img src="${escapeHtml(m.media_url)}" style="max-width:210px;border-radius:10px;" alt="" />`;
    }
    const replyHtml = m.reply_to ? `<div style="font-size:0.72rem;background:rgba(0,0,0,0.3);padding:4px 8px;border-radius:6px;margin-bottom:4px;border-right:2px solid var(--accent);">${escapeHtml(m.reply_to)}</div>` : '';
    return `
      <div class="msg-bubble ${isOut ? 'out' : 'in'}" onclick="setRoomReply('${escapeHtml(m.text || 'وسائط')}')">
        ${replyHtml}
        <div>${contentHtml}</div>
        <div class="text-xs muted-txt mt-4" style="font-size:0.65rem;">${formatTimeAgo(m.time)}</div>
      </div>
    `;
  }).join('');
  stream.scrollTop = stream.scrollHeight;
};

window.setRoomReply = function (txt) {
  window.appState.replyQuote = txt;
  document.getElementById('roomReplyText').textContent = 'رد على: ' + txt;
  document.getElementById('roomReplyBar').classList.remove('hidden');
};

window.clearRoomReply = function () {
  window.appState.replyQuote = null;
  document.getElementById('roomReplyBar')?.classList.add('hidden');
};

window.sendRoomTextMessage = function (mediaUrl = null, mediaType = 'text') {
  const inp = document.getElementById('roomMsgInput');
  const text = inp.value.trim();
  if (!text && !mediaUrl) return;
  inp.value = '';

  const key = getCurrentRoomKey();
  const msgs = JSON.parse(localStorage.getItem('younini_msgs_' + key) || '[]');
  msgs.push({
    sender_id: window.appState.currentUser?.id,
    text,
    media_url: mediaUrl,
    media_type: mediaType,
    reply_to: window.appState.replyQuote || null,
    time: new Date().toISOString()
  });
  localStorage.setItem('younini_msgs_' + key, JSON.stringify(msgs));
  clearRoomReply();
  renderRoomMessages();
};

window.handleRoomMediaUpload = async function (ev) {
  const file = ev.target.files?.[0];
  if (!file) return;
  const type = file.type.startsWith('audio/') ? 'audio' : file.type.startsWith('video/') ? 'video' : 'image';
  const url = typeof window.fileToDataOrCloudUrl === 'function' ? await window.fileToDataOrCloudUrl(file) : URL.createObjectURL(file);
  sendRoomTextMessage(url, type);
};

window.toggleVoiceRecording = async function () {
  const btn = document.getElementById('btnVoiceRecord');
  if (!isRecordingVoice) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceRecorder = new MediaRecorder(stream);
      voiceChunks = [];
      voiceRecorder.ondataavailable = e => voiceChunks.push(e.data);
      voiceRecorder.onstop = () => {
        const blob = new Blob(voiceChunks, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => sendRoomTextMessage(reader.result, 'audio');
        reader.readAsDataURL(blob);
        stream.getTracks().forEach(t => t.stop());
      };
      voiceRecorder.start();
      isRecordingVoice = true;
      btn.style.background = 'var(--crimson)';
      showToast('🎙️ جاري تسجيل الصوت... اضغط مجدداً للإرسال');
    } catch (e) {
      showToast('يرجى السماح بالوصول إلى المايكروفون');
    }
  } else {
    voiceRecorder?.stop();
    isRecordingVoice = false;
    btn.style.background = '';
  }
};

window.sendGemsInRoom = function () {
  if (window.appState.activeChatPartner && typeof window.sendQuickGemGift === 'function') {
    window.sendQuickGemGift(window.appState.activeChatPartner.id, 10);
    sendRoomTextMessage('💎 أرسل لك 10 جواهر هدية!', 'text');
  }
};

window.triggerRoomCall = function (mode) {
  showToast(mode === 'video' ? '📹 جاري بدء مكالمة الفيديو المشفرة...' : '📞 جاري بدء المكالمة الصوتية المشفرة...');
};

window.openLiveRoomsModal = function () {
  const dir = document.getElementById('activeLiveRoomsList');
  if (dir) {
    dir.innerHTML = `<div class="chat-row-card" onclick="joinLiveRoomStage('البث القيادي المباشر', 'القائد الأعلى')">
      <div><span class="live-pill-tag">LIVE</span><strong class="mr-6">البث القيادي المباشر</strong><div class="text-xs muted-txt mt-4">المضيف: @1 · 👁️ 142 مشاهد</div></div>
      <button class="geo-chip-btn active">انضمام</button>
    </div>`;
  }
  openModal('modalLiveRooms');
};

window.startNewLiveRoom = function () {
  const title = document.getElementById('newLiveTitleInput').value.trim() || 'بث مباشر جديد';
  closeModal('modalLiveRooms');
  joinLiveRoomStage(title, window.appState.profile?.full_name || 'مضيف');
};

window.joinLiveRoomStage = function (title, hostName) {
  closeModal('modalLiveRooms');
  document.getElementById('liveStageTitle').textContent = title;
  document.getElementById('liveHostName').textContent = hostName;
  document.getElementById('liveChatFeed').innerHTML = `<div class="text-xs muted-txt">مرحباً بكم في البث المباشر!</div>`;
  openModal('modalActiveLiveStage');
};

window.toggleLiveCamera = async function () {
  const vid = document.getElementById('liveLocalVideo');
  if (!liveCameraStream) {
    try {
      liveCameraStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      vid.srcObject = liveCameraStream;
      vid.classList.remove('hidden');
      showToast('تم تشغيل الكاميرا بنجاح');
    } catch (e) {
      showToast('تعذر الوصول للكاميرا');
    }
  } else {
    liveCameraStream.getTracks().forEach(t => t.stop());
    liveCameraStream = null;
    vid.classList.add('hidden');
  }
};

window.sendLiveReaction = function (emoji) {
  const box = document.getElementById('liveChatFeed');
  if (box) {
    box.innerHTML += `<div style="color:var(--accent);font-weight:800;">${escapeHtml(window.appState.profile?.full_name || 'عضو')} أرسل ${emoji}</div>`;
    box.scrollTop = box.scrollHeight;
  }
};

window.sendLiveChatComment = function () {
  const inp = document.getElementById('liveCommentInput');
  const txt = inp.value.trim();
  if (!txt) return;
  inp.value = '';
  const box = document.getElementById('liveChatFeed');
  if (box) {
    box.innerHTML += `<div><strong>${escapeHtml(window.appState.profile?.full_name || 'عضو')}:</strong> ${escapeHtml(txt)}</div>`;
    box.scrollTop = box.scrollHeight;
  }
};

window.leaveOrEndLiveRoom = function () {
  if (liveCameraStream) {
    liveCameraStream.getTracks().forEach(t => t.stop());
    liveCameraStream = null;
  }
  closeModal('modalActiveLiveStage');
};

window.openRadarModal = function () {
  openModal('modalRadar');
  scanNearbyUsers();
};

window.scanNearbyUsers = function () {
  const list = document.getElementById('radarUsersList');
  if (!list) return;
  const users = Object.values(window.appState.profilesMap).filter(u => !u.ghost_mode);
  list.innerHTML = users.map((u, i) => `<div class="chat-row-card" onclick="closeModal('modalRadar');openMemberProfile('${u.id}')">
    <div class="row-gap-8">
      <img src="${escapeHtml(u.avatar_url)}" class="avatar-34" alt="" />
      <div><strong>${escapeHtml(u.full_name || u.username)} ${getGeoBadgeSVG(u.badge, u.username)}</strong><div class="text-xs green-txt">على بُعد ${(i + 1) * 120} متر</div></div>
    </div>
    <button class="geo-chip-btn active">تواصل</button>
  </div>`).join('');
};

window.openReportModal = function (type = 'general', targetId = '') {
  window.appState.reportTarget = { type, id: targetId };
  document.getElementById('reportReasonInput').value = '';
  openModal('modalReport');
};

window.submitSecurityReport = function () {
  const cat = document.getElementById('reportCategorySelect').value;
  const reason = document.getElementById('reportReasonInput').value.trim();
  if (!reason) return showToast('يرجى كتابة تفاصيل البلاغ');

  const rep = {
    id: 'rep-' + Date.now(),
    reporter: '@' + (window.appState.profile?.username || 'user'),
    category: cat,
    reason,
    time: new Date().toLocaleTimeString('ar-EG')
  };
  window.appState.reports.unshift(rep);
  localStorage.setItem('younini_local_reports', JSON.stringify(window.appState.reports));

  closeModal('modalReport');
  showToast('🚨 تم رفع البلاغ بسرية تامة إلى غرفة القيادة العليا');
};

window.openNotificationsModal = function () {
  const box = document.getElementById('notificationsListContainer');
  const notifs = window.appState.notifications;
  box.innerHTML = notifs.length
    ? notifs.map(n => `<div style="padding:10px;border-bottom:1px solid var(--border-glass);font-size:0.84rem;">${escapeHtml(n)}</div>`).join('')
    : `<div class="text-xs muted-txt" style="text-align:center;padding:20px;">لا توجد إشعارات جديدة</div>`;
  openModal('modalNotifications');
};

function updateNotifCounter() {
  const badge = document.getElementById('hdrNotifBadge');
  const cnt = window.appState.notifications.length;
  if (badge) {
    badge.textContent = cnt;
    badge.classList.toggle('hidden', cnt === 0);
  }
}
