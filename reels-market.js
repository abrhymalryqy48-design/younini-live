'use strict';

let isReelsMuted = true;

window.initReelsAndMarket = function () {
  updateHeaderGemsDisplay();
  renderReelsViewport();
};

window.updateHeaderGemsDisplay = function () {
  const bal = Number(window.appState.profile?.gems_balance || 0);
  const hdr = document.getElementById('hdrGemsCount');
  const wal = document.getElementById('walletGemsTotal');
  const walAlt = document.getElementById('walletBalanceVal');
  if (hdr) hdr.textContent = bal;
  if (wal) wal.textContent = `${bal} 💎`;
  if (walAlt) walAlt.textContent = `${bal} 💎`;
};

window.renderReelsViewport = function () {
  const stage = document.getElementById('reelsViewport');
  if (!stage) return;

  const videos = window.appState.posts.filter(p => p.media_type === 'video' && p.media_url);

  if (!videos.length) {
    stage.innerHTML = `
      <div class="reel-slide" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;">
        <div style="font-size:3.2rem;margin-bottom:12px;">🎬</div>
        <h3 style="font-weight:900;font-size:1.1rem;">منصة الريلزات التفاعلية</h3>
        <p class="text-xs muted-txt" style="margin:8px 0 16px;max-width:280px;">لا توجد فيديوهات ريلز مرفوعة حالياً. ارفع أول فيديو قصير ليظهر بملء الشاشة هنا!</p>
        <button class="geo-primary-btn w-auto px-20" onclick="openUploadModal('post')">+ رفع فيديو ريلز</button>
      </div>
    `;
    return;
  }

  stage.innerHTML = videos.map(v => {
    const author = window.appState.profilesMap[v.user_id] || {
      id: v.user_id,
      full_name: 'مبدع YOUnini',
      username: 'creator',
      avatar_url: `https://dicebear.com{v.user_id}`,
      badge: 'none'
    };
    const isLiked = window.appState.likedPostIds.has(v.id);

    return `
      <div class="reel-slide">
        <video src="${escapeHtml(v.media_url)}" loop playsinline ${isReelsMuted ? 'muted' : ''} onclick="this.paused ? this.play() : this.pause()"></video>
        <div class="reel-side-dock">
          <button class="reel-geo-action" onclick="toggleReelsMuteState()"><span>${isReelsMuted ? '🔇' : '🔊'}</span></button>
          <button class="reel-geo-action ${isLiked ? 'liked' : ''}" onclick="togglePostLike('${v.id}');renderReelsViewport();"><span>❤️</span><span>${Number(v.likes_count || 0)}</span></button>
          <button class="reel-geo-action" onclick="openCommentsModal('${v.id}')"><span>💬</span><span>${Number(v.comments_count || 0)}</span></button>
          <button class="reel-geo-action" style="color:var(--gold);" onclick="sendQuickGemGift('${author.id}', 10)"><span>💎</span><span>دعم</span></button>
          <button class="reel-geo-action" onclick="sharePostUrl('${v.id}')"><span>↗️</span><span>نشر</span></button>
        </div>
        <div class="reel-bottom-info">
          <div class="row-gap-8 mb-8" style="cursor:pointer;" onclick="openMemberProfile('${author.id}')">
            <img src="${escapeHtml(author.avatar_url)}" class="avatar-34" alt="" />
            <div><strong>${escapeHtml(author.full_name || author.username)} ${getGeoBadgeSVG(author.badge, author.username)}</strong><div class="text-xs muted-txt">@${escapeHtml(author.username)}</div></div>
          </div>
          <p class="text-sm">${escapeHtml(v.caption || '')}</p>
        </div>
      </div>
    `;
  }).join('');

  const firstVid = stage.querySelector('video');
  if (firstVid) firstVid.play().catch(() => {});
};

window.toggleReelsMuteState = function () {
  isReelsMuted = !isReelsMuted;
  document.querySelectorAll('#reelsViewport video').forEach(v => { v.muted = isReelsMuted; });
  renderReelsViewport();
};

window.openWalletModal = function () {
  updateHeaderGemsDisplay();
  openModal('modalWallet');
};

window.purchaseMarketProduct = async function (postId) {
  if (window.appState.isGuest) return showToast('سجّل دخولك لإتمام الشراء');
  const post = window.appState.posts.find(p => p.id === postId);
  if (!post) return;
  const price = Number(post.price || 0);
  const myBal = Number(window.appState.profile?.gems_balance || 0);
  if (price <= 0) return showToast('هذا العنصر مجاني');
  if (myBal < price) return showToast(`رصيدك غير كافٍ (${myBal} 💎)`);

  window.appState.profile.gems_balance = myBal - price;
  await saveEncryptedSession(window.appState.profile);
  updateHeaderGemsDisplay();
  if (window.sb) await window.sb.from('profiles').update({ gems_balance: window.appState.profile.gems_balance }).eq('id', window.appState.currentUser.id).catch(() => {});
  showToast(`تم الشراء بنجاح مقابل ${price} 💎!`);
};

window.transferGemsNow = async function () {
  if (window.appState.isGuest) return showToast('سجّل دخولك لتحويل الجواهر');
  const rawUser = (document.getElementById('giftTargetUser')?.value || '').trim().replace('@', '').toLowerCase();
  const amount = Number(document.getElementById('giftAmountInput')?.value || 0);
  if (!rawUser || amount <= 0) return showToast('أدخل اسم المستلم وكمية صحيحة');
  const myBal = Number(window.appState.profile?.gems_balance || 0);
  if (myBal < amount) return showToast('رصيدك غير كافٍ للتحويل');

  window.appState.profile.gems_balance = myBal - amount;
  await saveEncryptedSession(window.appState.profile);
  updateHeaderGemsDisplay();
  document.getElementById('giftTargetUser').value = '';
  document.getElementById('giftAmountInput').value = '';
  showToast(`تم تحويل ${amount} 💎 إلى @${rawUser} بنجاح!`);
};

window.sendQuickGemGift = async function (targetUserId, qty) {
  if (window.appState.isGuest) return showToast('سجّل دخولك لإرسال الهدايا');
  if (targetUserId === window.appState.currentUser?.id) return showToast('لا يمكنك إهداء نفسك');
  const myBal = Number(window.appState.profile?.gems_balance || 0);
  if (myBal < qty) return showToast('رصيدك غير كافٍ');

  window.appState.profile.gems_balance = myBal - qty;
  await saveEncryptedSession(window.appState.profile);
  updateHeaderGemsDisplay();
  showToast(`تم إرسال ${qty} 💎 دعم فوري!`);
};

window.claimDailyGems = async function () {
  if (window.appState.isGuest) return showToast('سجّل دخولك لاستلام المكافأة');
  const today = new Date().toDateString();
  if (localStorage.getItem('younini_daily_claim') === today) return showToast('لقد استلمت مكافأتك اليومية بالفعل. عد غداً!');
  localStorage.setItem('younini_daily_claim', today);
  window.appState.profile.gems_balance = Number(window.appState.profile.gems_balance || 0) + 50;
  await saveEncryptedSession(window.appState.profile);
  updateHeaderGemsDisplay();
  showToast('🎁 مبروك! تم إضافة 50 💎 إلى محفظتك');
};

window.openMyProfileView = function () {
  switchMainView('profile');
  renderProfileStage(window.appState.profile?.id);
};

window.openMemberProfile = function (userId) {
  switchMainView('profile');
  renderProfileStage(userId);
};

window.renderProfileStage = function (userId) {
  const stage = document.getElementById('profileStageContainer');
  if (!stage) return;

  const uid = userId || window.appState.profile?.id;
  const isMe = uid === window.appState.profile?.id;
  const prof = isMe ? window.appState.profile : (window.appState.profilesMap[uid] || {
    id: uid,
    username: 'member',
    full_name: 'عضو YOUnini',
    avatar_url: `https://dicebear.com{uid}`,
    bio: 'عضو في منظومة YOUnini',
    badge: 'none'
  });

  const userPosts = window.appState.posts.filter(p => p.user_id === uid);
  const isFollowing = window.appState.followingIds.has(uid);
  const coverStyle = prof.cover_url ? `background-image:url('${escapeHtml(prof.cover_url)}');` : '';

  const actionButtons = isMe
    ? `<div class="row-gap-8" style="padding:0 16px;margin-top:12px;">
         <button class="geo-primary-btn flex-1" onclick="openSettingsModal()">تعديل الملف والإعدادات ⚙️</button>
         <button class="geo-chip-btn py-10" onclick="openWalletModal()">💎 ${Number(prof.gems_balance || 0)}</button>
       </div>`
    : `<div class="row-gap-8" style="padding:0 16px;margin-top:12px;">
         <button class="geo-primary-btn flex-1" onclick="toggleFollowMember('${uid}')">${isFollowing ? 'تتابعه ✓' : '+ متابعة'}</button>
         <button class="geo-chip-btn py-10" onclick="openDirectChatRoom('${uid}')">💬 مراسلة</button>
       </div>`;

  stage.innerHTML = `
    <div class="profile-banner-card">
      <div class="profile-cover-bg" style="${coverStyle}"></div>
      <div class="profile-avatar-box"><img src="${escapeHtml(prof.avatar_url)}" alt="" /></div>
      <div style="font-size:1.1rem;font-weight:900;display:flex;align-items:center;justify-content:center;gap:4px;">
        <span>${escapeHtml(prof.full_name || prof.username)}</span>
        ${getGeoBadgeSVG(prof.badge, prof.username)}
      </div>
      <div class="text-xs muted-txt">@${escapeHtml(prof.username)}</div>
      ${prof.bio ? `<p class="text-sm" style="margin:8px 18px 0;color:#cbd5e1;">${escapeHtml(prof.bio)}</p>` : ''}
      ${actionButtons}
      <div class="profile-stats-bar">
        <div><strong>${userPosts.length}</strong><div class="text-xs muted-txt">المنشورات</div></div>
        <div><strong>${isMe ? window.appState.followingIds.size : 142}</strong><div class="text-xs muted-txt">يتابع</div></div>
        <div><strong>${prof.username === '1' ? '12.5K' : '890'}</strong><div class="text-xs muted-txt">المتابعون</div></div>
      </div>
    </div>
    <h4 class="section-heading mb-8">منشورات الحساب (${userPosts.length})</h4>
    <div class="explore-masonry">
      ${userPosts.length ? userPosts.map(p => {
        const thumb = p.media_url
          ? (p.media_type === 'video' ? `<video src="${escapeHtml(p.media_url)}" muted></video>` : `<img src="${escapeHtml(p.media_url)}" alt="" />`)
          : `<div style="padding:12px;font-size:0.74rem;color:var(--text-muted);display:flex;align-items:center;justify-content:center;height:100%;text-align:center;">${escapeHtml((p.caption || '').slice(0, 55))}</div>`;
        return `<div class="explore-cell" onclick="switchMainView('home')">${thumb}</div>`;
      }).join('') : `<div style="grid-column:1/-1;text-align:center;padding:20px;color:var(--text-muted);">لا توجد منشورات بعد</div>`}
    </div>
  `;
};

window.toggleFollowMember = function (targetId) {
  if (window.appState.isGuest) return showToast('سجّل دخولك للمتابعة');
  if (window.appState.followingIds.has(targetId)) {
    window.appState.followingIds.delete(targetId);
    showToast('تم إلغاء المتابعة');
  } else {
    window.appState.followingIds.add(targetId);
    showToast('تمت المتابعة بنجاح ✓');
  }
  renderProfileStage(targetId);
};

window.openSettingsModal = function () {
  const p = window.appState.profile || {};
  document.getElementById('setDisplayName').value = p.full_name || '';
  document.getElementById('setBioText').value = p.bio || '';
  document.getElementById('setGhostMode').checked = !!p.ghost_mode;
  document.getElementById('setPrivateAccount').checked = !!p.is_private;
  openModal('modalSettings');
};

window.previewThemeColor = function (hex) {
  document.documentElement.style.setProperty('--accent', hex);
  if (window.appState.profile) window.appState.profile.theme_color = hex;
  showToast('تم تطبيق اللون الشخصي');
};

window.saveAllSettings = async function () {
  if (!window.appState.profile) return;
  const newName = document.getElementById('setDisplayName').value.trim();
  const newBio = document.getElementById('setBioText').value.trim();
  const ghost = document.getElementById('setGhostMode').checked;
  const isPriv = document.getElementById('setPrivateAccount').checked;

  const avFile = document.getElementById('setAvatarFile')?.files?.[0];
  const covFile = document.getElementById('setCoverFile')?.files?.[0];

  if (avFile && typeof window.fileToDataOrCloudUrl === 'function') window.appState.profile.avatar_url = await window.fileToDataOrCloudUrl(avFile);
  if (covFile && typeof window.fileToDataOrCloudUrl === 'function') window.appState.profile.cover_url = await window.fileToDataOrCloudUrl(covFile);

  if (newName) window.appState.profile.full_name = newName;
  window.appState.profile.bio = newBio;
  window.appState.profile.ghost_mode = ghost;
  window.appState.profile.is_private = isPriv;

  await saveEncryptedSession(window.appState.profile);
  const navAv = document.getElementById('navUserAvatar');
  if (navAv) navAv.src = window.appState.profile.avatar_url;

  if (window.sb && !window.appState.isGuest) await window.sb.from('profiles').upsert(window.appState.profile).catch(() => {});

  closeModal('modalSettings');
  renderProfileStage(window.appState.profile.id);
  showToast('تم حفظ كافة الإعدادات بنجاح ✓');
};
