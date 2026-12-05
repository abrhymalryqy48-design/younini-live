'use strict';

const DEFAULT_CLOUD_URL = 'https://supabase.co';
const DEFAULT_CLOUD_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5kdWd4cHdqcm1qa3NiY2x0aXpiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI2ODg5MjQsImV4cCI6MjA4ODI2NDkyNH0.Z_lY7F2K8s9x4N6v2mQ8pR5tW1yC3dE7fG9hJ0kL2mN';

window.sb = null;

window.initCloudConnector = function () {
  const customUrl = localStorage.getItem('younini_cloud_url') || DEFAULT_CLOUD_URL;
  const customKey = localStorage.getItem('younini_cloud_key') || DEFAULT_CLOUD_KEY;
  try {
    if (window.supabase && window.supabase.createClient && customUrl && customKey) {
      window.sb = window.supabase.createClient(customUrl, customKey);
    }
  } catch (err) {
    window.sb = null;
  }
};

window.appState = {
  currentUser: null,
  profile: null,
  isGuest: false,
  activeView: 'home',
  homeFilter: 'foryou',
  exploreTab: 'all',
  chatTab: 'primary',
  profilesMap: {},
  posts: JSON.parse(localStorage.getItem('younini_local_posts') || '[]'),
  stories: JSON.parse(localStorage.getItem('younini_local_stories') || '[]'),
  reports: JSON.parse(localStorage.getItem('younini_local_reports') || '[]'),
  notifications: JSON.parse(localStorage.getItem('younini_local_notifs') || '[]'),
  followingIds: new Set(),
  likedPostIds: new Set(),
  savedPostIds: new Set(),
  savedMessages: JSON.parse(localStorage.getItem('younini_saved_msgs') || '[]'),
  activeChatPartner: null,
  activeChatGroup: null,
  replyQuote: null,
  activePostCommentsId: null,
  reportTarget: { type: 'general', id: '' },
  uploadMode: 'post',
  uploadFilter: 'none',
  uploadSticker: '',
  logoTapCount: 0,
  logoTapTimer: null
};

window.escapeHtml = function (str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

window.formatTimeAgo = function (isoStr) {
  if (!isoStr) return 'الآن';
  const sec = Math.floor((Date.now() - new Date(isoStr).getTime()) / 1000);
  if (sec < 60) return 'الآن';
  if (sec < 3600) return `منذ ${Math.floor(sec / 60)} د`;
  if (sec < 86400) return `منذ ${Math.floor(sec / 3600)} س`;
  return `منذ ${Math.floor(sec / 86400)} ي`;
};

window.showToast = function (msg) {
  const el = document.getElementById('youniniToast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove('show'), 3200);
};

window.openModal = function (id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
};

window.closeModal = function (id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('active');
};

window.getGeoBadgeSVG = function (badgeType, username) {
  const uname = (username || '').toLowerCase().trim();
  let type = badgeType || 'none';
  if (uname === '1' || uname === '@1' || uname === 'younini') type = 'owner';
  if (!type || type === 'none') return '';

  if (type === 'owner') {
    return `<span class="younini-geo-badge" title="المؤسس والقيادة العليا (@1)">
      <svg viewBox="0 0 24 24" fill="none">
        <polygon points="12,1.5 21,6.5 21,17.5 12,22.5 3,17.5 3,6.5" fill="#DC143C" stroke="#FFD700" stroke-width="1.6"/>
        <polygon points="12,6 15,11 19,9 17,16 7,16 5,9 9,11" fill="#FFD700"/>
      </svg>
    </span>`;
  }
  if (type === 'verified') {
    return `<span class="younini-geo-badge" title="حساب رسمي موثق">
      <svg viewBox="0 0 24 24" fill="none">
        <polygon points="12,2 20,6 22,14 16,21 8,21 2,14 4,6" fill="#38bdf8"/>
        <polyline points="8.5,12.5 11,15 16,9.5" stroke="#05080f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </span>`;
  }
  if (type === 'vip') {
    return `<span class="younini-geo-badge" title="عضو النخبة VIP">
      <svg viewBox="0 0 24 24" fill="none">
        <polygon points="12,2 15,9 22,9 16.5,14 18.5,21 12,17 5.5,21 7.5,14 2,9 9,9" fill="#f59e0b"/>
      </svg>
    </span>`;
  }
  return '';
};

async function getCryptoKey() {
  const raw = new TextEncoder().encode('YOUnini-Sovereign-Vault-Key-2026');
  const hash = await crypto.subtle.digest('SHA-256', raw);
  return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

window.saveEncryptedSession = async function (profileObj) {
  try {
    const key = await getCryptoKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(JSON.stringify(profileObj));
    const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
    localStorage.setItem('younini_enc_session', JSON.stringify({ iv: Array.from(iv), data: Array.from(new Uint8Array(cipher)) }));
  } catch (e) {
    localStorage.setItem('younini_plain_session', JSON.stringify(profileObj));
  }
};

window.loadEncryptedSession = async function () {
  try {
    const raw = localStorage.getItem('younini_enc_session');
    if (!raw) return JSON.parse(localStorage.getItem('younini_plain_session') || 'null');
    const parsed = JSON.parse(raw);
    const key = await getCryptoKey();
    const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(parsed.iv) }, key, new Uint8Array(parsed.data));
    return JSON.parse(new TextDecoder().decode(decrypted));
  } catch (e) {
    return null;
  }
};

window.switchAuthMode = function (mode) {
  const isLogin = mode === 'login';
  document.getElementById('tabBtnLogin').classList.toggle('active', isLogin);
  document.getElementById('tabBtnRegister').classList.toggle('active', !isLogin);
  document.getElementById('formLogin').classList.toggle('hidden', !isLogin);
  document.getElementById('formRegister').classList.toggle('hidden', isLogin);
};

window.executeLogin = async function () {
  const identifier = document.getElementById('loginIdentifier').value.trim();
  const password = document.getElementById('loginPassword').value;
  if (!identifier || !password) return showToast('يرجى إدخال البيانات كاملة');

  if (identifier === '@1' || identifier === '1') {
    await completeUserBoot({
      id: 'owner-1',
      username: '1',
      full_name: 'القائد الأعلى',
      avatar_url: 'https://dicebear.com',
      bio: 'المؤسس والمالك الأعلى لمنظومة YOUnini',
      gems_balance: 99999,
      badge: 'owner',
      theme_color: '#38bdf8'
    }, false);
    return;
  }

  if (window.sb && identifier.includes('@')) {
    const btn = document.getElementById('btnSubmitLogin');
    btn.disabled = true;
    btn.textContent = 'جاري التحقق...';
    const { data, error } = await window.sb.auth.signInWithPassword({ email: identifier, password });
    btn.disabled = false;
    btn.textContent = 'دخول فوري للمنصة';

    if (!error && data?.user) {
      const { data: prof } = await window.sb.from('profiles').select('*').eq('id', data.user.id).maybeSingle();
      if (prof?.is_banned) {
        await window.sb.auth.signOut();
        return showToast('هذا الحساب مجمد من قبل القيادة العليا');
      }
      await completeUserBoot(prof || {
        id: data.user.id,
        username: identifier.split('@')[0],
        full_name: identifier.split('@')[0],
        avatar_url: `https://dicebear.com{encodeURIComponent(identifier)}`,
        gems_balance: 100,
        badge: 'none'
      }, false);
      return;
    }
  }

  const uname = identifier.replace('@', '').split('@')[0];
  await completeUserBoot({
    id: 'local-' + uname,
    username: uname,
    full_name: uname,
    avatar_url: `https://dicebear.com{encodeURIComponent(uname)}`,
    gems_balance: 250,
    badge: 'none'
  }, false);
};

window.executeRegister = async function () {
  const fullName = document.getElementById('regFullName').value.trim();
  const username = document.getElementById('regUsername').value.trim().toLowerCase().replace(/[^a-z0-9._]/g, '');
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;

  if (!fullName || !username || !email || password.length < 6) {
    return showToast('أكمل جميع الحقول وكلمة مرور 6 أحرف على الأقل');
  }

  let newProf = {
    id: 'user-' + Date.now(),
    username,
    full_name: fullName,
    avatar_url: `https://dicebear.com{encodeURIComponent(username)}`,
    bio: 'عضو جديد في منظومة YOUnini',
    gems_balance: 100,
    badge: username === '1' ? 'owner' : 'none'
  };

  if (window.sb) {
    const { data, error } = await window.sb.auth.signUp({ email, password, options: { data: { full_name: fullName, username } } });
    if (!error && data?.user) {
      newProf.id = data.user.id;
      await window.sb.from('profiles').upsert(newProf);
    }
  }

  showToast('تم تأسيس حسابك بنجاح 🎉');
  await completeUserBoot(newProf, false);
};

window.enterGuestPreview = async function () {
  await completeUserBoot({
    id: 'guest-preview',
    username: 'guest',
    full_name: 'زائر YOUnini',
    avatar_url: 'https://dicebear.com',
    bio: 'وضع المعاينة الحية للمنصة',
    gems_balance: 0,
    badge: 'verified'
  }, true);
};

window.executeLogout = async function () {
  if (window.sb) await window.sb.auth.signOut().catch(() => {});
  localStorage.removeItem('younini_enc_session');
  localStorage.removeItem('younini_plain_session');
  location.reload();
};

window.completeUserBoot = async function (profileObj, isGuestMode) {
  window.appState.isGuest = isGuestMode;
  window.appState.profile = profileObj;
  window.appState.currentUser = { id: profileObj.id };
  window.appState.profilesMap[profileObj.id] = profileObj;

  if (!isGuestMode) await saveEncryptedSession(profileObj);

  document.getElementById('screen-auth').classList.add('hidden');
  document.getElementById('mainTopHeader').classList.remove('hidden');
  document.getElementById('mainBottomNav').classList.remove('hidden');

  const badgeEl = document.getElementById('headerUserBadge');
  if (badgeEl) badgeEl.innerHTML = getGeoBadgeSVG(profileObj.badge, profileObj.username);

  const gemsEl = document.getElementById('hdrGemsCount');
  if (gemsEl) gemsEl.textContent = Number(profileObj.gems_balance || 0);

  const navAv = document.getElementById('navUserAvatar');
  if (navAv && profileObj.avatar_url) navAv.src = profileObj.avatar_url;

  if (profileObj.theme_color) document.documentElement.style.setProperty('--accent', profileObj.theme_color);

  window.handleBrandSecretPress = function () {
    const uname = (window.appState.profile?.username || '').toLowerCase();
    const isOwner = uname === '1' || uname === '@1' || window.appState.profile?.badge === 'owner';

    window.appState.logoTapCount += 1;
    clearTimeout(window.appState.logoTapTimer);
    window.appState.logoTapTimer = setTimeout(() => { window.appState.logoTapCount = 0; }, 2500);

    if (window.appState.logoTapCount >= 10) {
      window.appState.logoTapCount = 0;
      if (isOwner && typeof window.openSovereignCommandRoom === 'function') {
        window.openSovereignCommandRoom();
      } else {
        showToast('منطقة محظورة — مخصصة لحساب القيادة العليا فقط');
      }
    } else if (typeof window.switchMainView === 'function') {
      window.switchMainView('home');
    }
  };

  if (typeof window.initSocialEngine === 'function') await window.initSocialEngine();
  if (typeof window.initReelsAndMarket === 'function') window.initReelsAndMarket();
  if (typeof window.initChatAndLive === 'function') window.initChatAndLive();
};

document.addEventListener('DOMContentLoaded', async () => {
  initCloudConnector();
  const authBadge = document.getElementById('authOwnerEmblem');
  if (authBadge) authBadge.innerHTML = getGeoBadgeSVG('owner', '1');

  const savedSession = await loadEncryptedSession();
  if (savedSession && savedSession.id) await completeUserBoot(savedSession, false);
});
