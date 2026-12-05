'use strict';

window.LEGIONS_CATALOG = Array.from({ length: 12 }, (_, i) => ({
  id: `legion-${i + 1}`,
  number: i + 1,
  title: `الفيلق الاستراتيجي رقم ${i + 1}`,
  motto: i % 2 === 0 ? 'السيادة والابتكار الرقمي' : 'الحماية والانتشار العالمي',
  membersCount: 140 + (i * 19),
  readiness: `${94 + (i % 6)}%`
}));

let selectedMediaFile = null;

window.initSocialEngine = async function () {
  if (window.sb) {
    try {
      const [profRes, postRes, storyRes] = await Promise.all([
        window.sb.from('profiles').select('*').limit(150),
        window.sb.from('posts').select('*').order('created_at', { ascending: false }).limit(80),
        window.sb.from('stories').select('*').gt('created_at', new Date(Date.now() - 86400000).toISOString()).order('created_at', { ascending: false })
      ]);
      if (Array.isArray(profRes.data)) {
        profRes.data.forEach(p => { window.appState.profilesMap[p.id] = p; });
      }
      if (Array.isArray(postRes.data) && postRes.data.length) {
        window.appState.posts = postRes.data;
        localStorage.setItem('younini_local_posts', JSON.stringify(postRes.data));
      }
      if (Array.isArray(storyRes.data)) {
        window.appState.stories = storyRes.data;
      }
    } catch (e) {}
  }

  if (!window.appState.posts.length) {
    window.appState.posts = [
      {
        id: 'init-post-1',
        user_id: 'owner-1',
        post_type: 'post',
        media_type: 'text',
        caption: 'مرحباً بكم في الجيل الجديد من منصة YOUnini العالمية. البنية الهندسية والقيادية تعمل الآن بأقصى طاقتها 🚀👑',
        likes_count: 340,
        comments_count: 24,
        created_at: new Date().toISOString()
      },
      {
        id: 'init-post-2',
        user_id: 'owner-1',
        post_type: 'product',
        media_type: 'text',
        caption: 'عضوية النخبة الاستراتيجية VIP — تمنحك أولوية الظهور والشارة الذهبية في كافة الفيالق الـ 12.',
        price: 150,
        category: 'عضويات النخبة',
        likes_count: 185,
        comments_count: 12,
        created_at: new Date(Date.now() - 3600000).toISOString()
      }
    ];
    window.appState.profilesMap['owner-1'] = {
      id: 'owner-1',
      username: '1',
      full_name: 'القائد الأعلى',
      avatar_url: 'https://dicebear.com',
      badge: 'owner'
    };
  }

  renderStoriesBar();
  renderHomePosts();
  renderExploreDynamic();
};

window.switchMainView = function (viewName) {
  window.appState.activeView = viewName;
  document.querySelectorAll('.app-view').forEach(el => el.classList.remove('active'));
  const target = document.getElementById('view-' + viewName);
  if (target) target.classList.add('active');

  document.querySelectorAll('.geo-nav-btn').forEach(b => b.classList.remove('active'));
  const map = { home: 'navHome', explore: 'navExplore', reels: 'navReels', chat: 'navChat', profile: 'navProfile' };
  const activeBtn = document.getElementById(map[viewName]);
  if (activeBtn) activeBtn.classList.add('active');

  if (viewName !== 'reels') {
    document.querySelectorAll('#reelsViewport video').forEach(v => v.pause());
  }

  if (viewName === 'home') renderHomePosts();
  if (viewName === 'explore') renderExploreDynamic();
  if (viewName === 'reels' && typeof window.renderReelsViewport === 'function') window.renderReelsViewport();
  if (viewName === 'chat' && typeof window.renderChatOverview === 'function') window.renderChatOverview();
  if (viewName === 'profile' && typeof window.renderProfileStage === 'function') window.renderProfileStage(window.appState.profile?.id);
};

window.renderStoriesBar = function () {
  const bar = document.getElementById('storiesBar');
  if (!bar) return;

  let html = `
    <div class="story-node" onclick="openUploadModal('story')">
      <div class="story-hex-ring" style="background:rgba(56,189,248,0.3);">
        <div class="story-hex-inner" style="color:var(--accent);font-size:1.5rem;">+</div>
      </div>
      <span class="story-name-lbl">قصتك</span>
    </div>
  `;

  const byUser = new Map();
  window.appState.stories.forEach(s => {
    if (!byUser.has(s.user_id)) byUser.set(s.user_id, []);
    byUser.get(s.user_id).push(s);
  });

  byUser.forEach((items, uid) => {
    const u = window.appState.profilesMap[uid] || { full_name: 'عضو', avatar_url: `https://dicebear.com{uid}` };
    html += `
      <div class="story-node" onclick="openStoryViewer('${uid}')">
        <div class="story-hex-ring">
          <div class="story-hex-inner"><img src="${escapeHtml(u.avatar_url)}" alt="" /></div>
        </div>
        <span class="story-name-lbl">${escapeHtml(u.full_name || u.username)}</span>
      </div>
    `;
  });

  bar.innerHTML = html;
};

window.openStoryViewer = function (uid) {
  const list = window.appState.stories.filter(s => s.user_id === uid);
  if (!list.length) return;
  const st = list[0];
  const u = window.appState.profilesMap[uid] || { full_name: 'عضو YOUnini', avatar_url: '' };

  document.getElementById('storyAuthorAvatar').src = u.avatar_url || `https://dicebear.com{uid}`;
  document.getElementById('storyAuthorName').textContent = u.full_name || u.username;
  document.getElementById('storyTimeLabel').textContent = formatTimeAgo(st.created_at);
  document.getElementById('storyCaptionBar').textContent = st.caption || '';

  const img = document.getElementById('storyImgEl');
  const vid = document.getElementById('storyVidEl');
  img.classList.add('hidden');
  vid.classList.add('hidden');

  if (st.media_type === 'video') {
    vid.src = st.media_url;
    vid.classList.remove('hidden');
    vid.play().catch(() => {});
  } else {
    img.src = st.media_url;
    img.classList.remove('hidden');
  }
  openModal('modalStoryViewer');
};

window.closeStoryViewer = function () {
  const vid = document.getElementById('storyVidEl');
  if (vid) vid.pause();
  closeModal('modalStoryViewer');
};
window.setHomeFeedFilter = function (filter) {
  window.appState.homeFilter = filter;
  document.getElementById('feedBtnForYou').classList.toggle('active', filter === 'foryou');
  document.getElementById('feedBtnFollowing').classList.toggle('active', filter === 'following');
  document.getElementById('feedBtnMarket').classList.toggle('active', filter === 'market');
  renderHomePosts();
};

window.renderHomePosts = function () {
  const container = document.getElementById('homePostsList');
  if (!container) return;

  let list = [...window.appState.posts];
  if (window.appState.homeFilter === 'following') {
    list = list.filter(p => window.appState.followingIds.has(p.user_id) || p.user_id === window.appState.currentUser?.id);
  } else if (window.appState.homeFilter === 'market') {
    list = list.filter(p => p.post_type === 'product' || Number(p.price) > 0);
  }

  list.sort((a, b) => {
    const scoreA = (Number(a.likes_count || 0) * 2) + (Number(a.comments_count || 0) * 3) + (new Date(a.created_at || 0).getTime() / 1e11);
    const scoreB = (Number(b.likes_count || 0) * 2) + (Number(b.comments_count || 0) * 3) + (new Date(b.created_at || 0).getTime() / 1e11);
    return scoreB - scoreA;
  });

  if (!list.length) {
    container.innerHTML = `<div class="glass-post-card" style="padding:24px;text-align:center;color:var(--text-muted);">لا توجد منشورات في هذا القسم حالياً. اضغط (+) لنشر أول محتوى!</div>`;
    return;
  }

  container.innerHTML = list.map(post => {
    const author = window.appState.profilesMap[post.user_id] || {
      id: post.user_id,
      full_name: 'عضو YOUnini',
      username: 'member',
      avatar_url: `https://dicebear.com{post.user_id}`,
      badge: 'none'
    };
    const isLiked = window.appState.likedPostIds.has(post.id);
    const isSaved = window.appState.savedPostIds.has(post.id);
    const isMine = post.user_id === window.appState.currentUser?.id;
    const isProduct = post.post_type === 'product' || Number(post.price) > 0;
    const filterCss = post.filter_css ? `filter:${escapeHtml(post.filter_css)};` : '';

    let mediaHtml = '';
    if (post.media_url) {
      mediaHtml = post.media_type === 'video'
        ? `<video src="${escapeHtml(post.media_url)}" controls playsinline preload="metadata" class="post-media-vid" style="${filterCss}"></video>`
        : `<img src="${escapeHtml(post.media_url)}" alt="" class="post-media-img" style="${filterCss}" loading="lazy" />`;
    }

    const stickerHtml = post.sticker ? `<div style="position:absolute;top:12px;right:14px;font-size:1.8rem;pointer-events:none;">${escapeHtml(post.sticker)}</div>` : '';
    const marketHtml = isProduct ? `
      <div style="margin:10px 14px 0;padding:10px 14px;border-radius:14px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.35);display:flex;align-items:center;justify-content:space-between;">
        <div>
          <strong style="color:var(--gold);font-size:0.9rem;">💎 ${Number(post.price || 0)} جوهرة</strong>
          <span style="font-size:0.72rem;color:var(--text-muted);margin-right:8px;">${escapeHtml(post.category || 'المتجر')}</span>
        </div>
        <button class="geo-chip-btn active" onclick="purchaseMarketProduct('${post.id}')">شراء فوري</button>
      </div>
    ` : '';

    return `
      <article class="glass-post-card" id="post-card-${post.id}">
        <div class="post-card-hdr">
          <div class="row-gap-8" style="cursor:pointer;" onclick="openMemberProfile('${author.id}')">
            <img src="${escapeHtml(author.avatar_url)}" class="avatar-34" alt="" />
            <div>
              <div style="font-weight:800;font-size:0.86rem;display:flex;align-items:center;">
                ${escapeHtml(author.full_name || author.username)}
                ${getGeoBadgeSVG(author.badge, author.username)}
              </div>
              <div class="text-xs muted-txt">@${escapeHtml(author.username)} · ${formatTimeAgo(post.created_at)}</div>
            </div>
          </div>
          ${isMine
            ? `<button class="geo-chip-btn crimson-txt" onclick="deleteOwnPost('${post.id}')">حذف</button>`
            : `<button class="geo-chip-btn" onclick="openReportModal('post','${post.id}')">بلاغ</button>`}
        </div>
        <div style="position:relative;">${mediaHtml}${stickerHtml}</div>
        ${post.caption ? `<div style="padding:10px 14px;font-size:0.86rem;line-height:1.55;">${escapeHtml(post.caption)}</div>` : ''}
        ${marketHtml}
        <div class="post-footer-bar">
          <div class="row-gap-8" style="gap:16px;">
            <button class="post-act-btn ${isLiked ? 'liked' : ''}" onclick="togglePostLike('${post.id}')">
              <svg viewBox="0 0 24 24" style="fill:${isLiked ? 'currentColor' : 'none'}"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
              <span>${Number(post.likes_count || 0)}</span>
            </button>
            <button class="post-act-btn" onclick="openCommentsModal('${post.id}')">
              <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              <span>${Number(post.comments_count || 0)}</span>
            </button>
            <button class="post-act-btn" onclick="sharePostUrl('${post.id}')">
              <svg viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </button>
          </div>
          <button class="post-act-btn" style="color:${isSaved ? 'var(--gold)' : 'inherit'}" onclick="togglePostSave('${post.id}')">
            <svg viewBox="0 0 24 24" style="fill:${isSaved ? 'currentColor' : 'none'}"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
          </button>
        </div>
      </article>
    `;
  }).join('');
};

window.togglePostLike = async function (postId) {
  if (window.appState.isGuest) return showToast('سجّل دخولك للتفاعل');
  const post = window.appState.posts.find(p => p.id === postId);
  if (!post) return;
  if (window.appState.likedPostIds.has(postId)) {
    window.appState.likedPostIds.delete(postId);
    post.likes_count = Math.max(0, Number(post.likes_count || 0) - 1);
  } else {
    window.appState.likedPostIds.add(postId);
    post.likes_count = Number(post.likes_count || 0) + 1;
  }
  localStorage.setItem('younini_local_posts', JSON.stringify(window.appState.posts));
  renderHomePosts();
  if (window.sb) await window.sb.from('posts').update({ likes_count: post.likes_count }).eq('id', postId).catch(() => {});
};

window.togglePostSave = function (postId) {
  if (window.appState.savedPostIds.has(postId)) {
    window.appState.savedPostIds.delete(postId);
    showToast('تمت الإزالة من المحفوظات');
  } else {
    window.appState.savedPostIds.add(postId);
    showToast('تم حفظ المنشور ⭐');
  }
  renderHomePosts();
};

window.deleteOwnPost = async function (postId) {
  window.appState.posts = window.appState.posts.filter(p => p.id !== postId);
  localStorage.setItem('younini_local_posts', JSON.stringify(window.appState.posts));
  if (window.sb) await window.sb.from('posts').delete().eq('id', postId).catch(() => {});
  renderHomePosts();
  showToast('تم حذف المنشور');
};

window.sharePostUrl = function (postId) {
  navigator.clipboard?.writeText(`${location.origin}${location.pathname}?post=${postId}`).catch(() => {});
  showToast('تم نسخ رابط المنشور للمشاركة');
};

window.openUploadModal = function (mode = 'post') {
  if (window.appState.isGuest) return showToast('سجّل دخولك للنشر في المنصة');
  selectedMediaFile = null;
  document.getElementById('uploadFileInput').value = '';
  document.getElementById('uploadCaptionInput').value = '';
  document.getElementById('uploadPreviewWrap').classList.add('hidden');
  setUploadMode(mode);
  openModal('modalUpload');
};

window.setUploadMode = function (mode) {
  window.appState.uploadMode = mode;
  document.getElementById('upModePost').classList.toggle('active', mode === 'post');
  document.getElementById('upModeStory').classList.toggle('active', mode === 'story');
  document.getElementById('upModeProduct').classList.toggle('active', mode === 'product');
  document.getElementById('uploadProductFields').classList.toggle('hidden', mode !== 'product');
};

window.previewUploadMedia = function (ev) {
  const file = ev.target.files?.[0];
  if (!file) return;
  selectedMediaFile = file;
  const url = URL.createObjectURL(file);
  const wrap = document.getElementById('uploadPreviewWrap');
  const img = document.getElementById('uploadImgPreview');
  const vid = document.getElementById('uploadVidPreview');
  wrap.classList.remove('hidden');
  img.classList.add('hidden');
  vid.classList.add('hidden');
  if (file.type.startsWith('video/')) { vid.src = url; vid.classList.remove('hidden'); }
  else { img.src = url; img.classList.remove('hidden'); }
};

window.applyUploadFilter = function (css) {
  window.appState.uploadFilter = css;
  document.getElementById('uploadImgPreview').style.filter = css;
  document.getElementById('uploadVidPreview').style.filter = css;
};

window.setUploadSticker = function (emoji) {
  window.appState.uploadSticker = emoji;
  document.getElementById('uploadStickerTag').textContent = emoji;
};

window.fileToDataOrCloudUrl = async function (file) {
  if (!file) return null;
  if (window.sb) {
    try {
      const path = `uploads/${window.appState.currentUser.id}_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.]/g, '')}`;
      const { error } = await window.sb.storage.from('younini-media').upload(path, file, { upsert: true });
      if (!error) {
        const { data } = window.sb.storage.from('younini-media').getPublicUrl(path);
        if (data?.publicUrl) return data.publicUrl;
      }
    } catch (e) {}
  }
  return new Promise(resolve => {
