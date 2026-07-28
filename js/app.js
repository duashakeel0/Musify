document.addEventListener('DOMContentLoaded', () => {

  const LIKES_KEY = 'musify.likedTracks';
  const $ = (id) => document.getElementById(id);

  const audio = $('audio');
  const playlistEl = $('playlist');
  const genreTilesEl = $('genreTiles');
  const recentSection = $('recentlyPlayedSection');
  const recentStripEl = $('recentStrip');
  const searchInput = $('searchInput');
  const artCover = $('artCover');
  const vinyl = $('vinyl');
  const npTitle = $('npTitle');
  const npArtist = $('npArtist');
  const npGenre = $('npGenre');
  const seekBar = $('seekBar');
  const curTimeEl = $('curTime');
  const durTimeEl = $('durTime');
  const playBtn = $('playBtn');
  const playIcon = $('playIcon');
  const pauseIcon = $('pauseIcon');
  const prevBtn = $('prevBtn');
  const nextBtn = $('nextBtn');
  const shuffleBtn = $('shuffleBtn');
  const repeatBtn = $('repeatBtn');
  const likeBtn = $('likeBtn');
  const muteBtn = $('muteBtn');
  const volumeBar = $('volumeBar');
  const library = $('library');
  const openLibraryBtn = $('openLibrary');
  const closeLibraryBtn = $('closeLibrary');
  const miniPlayer = $('miniPlayer');
  const miniCover = $('miniCover');
  const miniTitle = $('miniTitle');
  const miniArtist = $('miniArtist');
  const miniPlayIcon = $('miniPlayIcon');

  let likedIds = new Set(JSON.parse(localStorage.getItem(LIKES_KEY) || '[]'));
  let activeGenre = 'all';
  let searchTerm = '';
  let queue = [];
  let queueIndex = -1;
  let shuffleOrder = null;
  let isShuffle = false;
  let repeatMode = 'off'; // off -> all -> one -> off
  let isSeeking = false;
  let visualizer = null;

  const RECENT_KEY = 'musify.recentlyPlayed';
  let recentlyPlayed = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');

  // ---------- genre browse tiles ----------
  const genres = ['all', ...new Set(TRACKS.map(t => t.genre))];
  genreTilesEl.innerHTML = genres.map(g =>
    `<button class="genre-tile${g === 'all' ? ' active' : ''}" data-genre="${g}">${g === 'all' ? 'All Songs' : g}</button>`
  ).join('');
  genreTilesEl.querySelectorAll('.genre-tile').forEach(tile => {
    tile.addEventListener('click', () => {
      genreTilesEl.querySelectorAll('.genre-tile').forEach(t => t.classList.remove('active'));
      tile.classList.add('active');
      activeGenre = tile.dataset.genre;
      renderPlaylist();
    });
  });

  // ---------- filtering ----------
  function getVisibleTracks() {
    return TRACKS.filter(t => {
      const genreMatch = activeGenre === 'all' || t.genre === activeGenre;
      const term = searchTerm.trim().toLowerCase();
      const searchMatch = !term || t.title.toLowerCase().includes(term) || t.artist.toLowerCase().includes(term);
      return genreMatch && searchMatch;
    });
  }

  searchInput.addEventListener('input', () => {
    searchTerm = searchInput.value;
    renderPlaylist();
  });

  // ---------- render playlist ----------
  function renderPlaylist() {
    const visible = getVisibleTracks();
    if (visible.length === 0) {
      playlistEl.innerHTML = '<p class="no-results">No tracks match your search 🔍</p>';
      return;
    }
    playlistEl.innerHTML = visible.map(t => {
      const isActive = queue[queueIndex] && queue[queueIndex].id === t.id;
      const liked = likedIds.has(t.id);
      return `
        <div class="track-row${isActive ? ' active playing-indicator' : ''}" data-id="${t.id}" role="listitem">
          <div class="track-cover">
            <img src="${t.cover}" alt="" />
            <span class="cover-play">▶</span>
          </div>
          <div class="track-info">
            <span class="t-title">${t.title}</span>
            <span class="t-artist">${t.artist}</span>
          </div>
          <span class="track-genre-pill">${t.genre}</span>
          <button class="track-like" data-like="${t.id}" aria-label="Like ${t.title}">${liked ? '❤️' : '🤍'}</button>
        </div>`;
    }).join('');

    playlistEl.querySelectorAll('.track-row').forEach(row => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('.track-like')) return;
        const id = row.dataset.id;
        playFromVisible(id);
      });
    });
    playlistEl.querySelectorAll('.track-like').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleLike(btn.dataset.like);
      });
    });
  }

  function toggleLike(id) {
    if (likedIds.has(id)) likedIds.delete(id); else likedIds.add(id);
    localStorage.setItem(LIKES_KEY, JSON.stringify([...likedIds]));
    renderPlaylist();
    if (queue[queueIndex] && queue[queueIndex].id === id) updateLikeButton();
  }

  function updateLikeButton() {
    const track = queue[queueIndex];
    const liked = track && likedIds.has(track.id);
    likeBtn.textContent = liked ? '❤️' : '🤍';
    likeBtn.setAttribute('aria-pressed', String(!!liked));
  }

  // ---------- queue & playback ----------
  function playFromVisible(id) {
    queue = getVisibleTracks();
    queueIndex = queue.findIndex(t => t.id === id);
    if (isShuffle) buildShuffleOrder();
    loadTrack(queue[queueIndex]);
    play();
  }

  function playTrackById(id) {
    queue = TRACKS.slice();
    queueIndex = queue.findIndex(t => t.id === id);
    if (isShuffle) buildShuffleOrder();
    loadTrack(queue[queueIndex]);
    play();
  }

  function buildShuffleOrder() {
    const indices = queue.map((_, i) => i).filter(i => i !== queueIndex);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    shuffleOrder = [queueIndex, ...indices];
  }

  function loadTrack(track) {
    if (!track) return;
    audio.src = track.src;
    artCover.src = track.cover;
    miniCover.src = track.cover;
    npTitle.textContent = track.title;
    npArtist.textContent = track.artist;
    npGenre.textContent = track.genre;
    miniTitle.textContent = track.title;
    miniArtist.textContent = track.artist;
    updateLikeButton();
    renderPlaylist();
    addToRecentlyPlayed(track.id);
    document.title = `${track.title} — Musify`;

    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: 'Musify',
      });
    }
  }

  function addToRecentlyPlayed(id) {
    recentlyPlayed = [id, ...recentlyPlayed.filter(x => x !== id)].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(recentlyPlayed));
    renderRecentlyPlayed();
  }

  function renderRecentlyPlayed() {
    const tracks = recentlyPlayed.map(id => TRACKS.find(t => t.id === id)).filter(Boolean);
    if (tracks.length === 0) { recentSection.style.display = 'none'; return; }
    recentSection.style.display = 'block';
    recentStripEl.innerHTML = tracks.map(t => `
      <div class="recent-tile" data-id="${t.id}">
        <img src="${t.cover}" alt="" />
        <span>${t.title}</span>
      </div>`).join('');
    recentStripEl.querySelectorAll('.recent-tile').forEach(tile => {
      tile.addEventListener('click', () => playTrackById(tile.dataset.id));
    });
  }

  function play() {
    if (!visualizer) visualizer = createVisualizer(audio, $('visualizer'));
    visualizer.connect();
    audio.play().catch(() => {});
  }
  function pause() { audio.pause(); }

  function setPlayingUI(playing) {
    playIcon.style.display = playing ? 'none' : 'block';
    pauseIcon.style.display = playing ? 'block' : 'none';
    miniPlayIcon.textContent = playing ? '⏸' : '▶';
    vinyl.classList.toggle('spinning', playing);
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
  }

  audio.addEventListener('play', () => setPlayingUI(true));
  audio.addEventListener('pause', () => setPlayingUI(false));

  playBtn.addEventListener('click', () => {
    if (queueIndex === -1) {
      const visible = getVisibleTracks();
      if (visible.length) playFromVisible(visible[0].id);
      return;
    }
    audio.paused ? play() : pause();
  });

  miniPlayer.addEventListener('click', () => {
    if (queueIndex === -1) return;
    audio.paused ? play() : pause();
  });

  function goToOffset(offset) {
    if (queue.length === 0) return;
    if (isShuffle && shuffleOrder) {
      const pos = shuffleOrder.indexOf(queueIndex);
      let newPos = pos + offset;
      if (newPos < 0) newPos = shuffleOrder.length - 1;
      if (newPos >= shuffleOrder.length) newPos = 0;
      queueIndex = shuffleOrder[newPos];
    } else {
      queueIndex = (queueIndex + offset + queue.length) % queue.length;
    }
    loadTrack(queue[queueIndex]);
    play();
  }

  nextBtn.addEventListener('click', () => goToOffset(1));
  prevBtn.addEventListener('click', () => {
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    goToOffset(-1);
  });

  shuffleBtn.addEventListener('click', () => {
    isShuffle = !isShuffle;
    shuffleBtn.setAttribute('aria-pressed', String(isShuffle));
    if (isShuffle) buildShuffleOrder(); else shuffleOrder = null;
  });

  repeatBtn.addEventListener('click', () => {
    repeatMode = repeatMode === 'off' ? 'all' : repeatMode === 'all' ? 'one' : 'off';
    repeatBtn.setAttribute('aria-pressed', String(repeatMode !== 'off'));
    repeatBtn.textContent = repeatMode === 'one' ? '🔂' : '🔁';
  });

  audio.addEventListener('ended', () => {
    if (repeatMode === 'one') { audio.currentTime = 0; play(); return; }
    if (repeatMode === 'off' && !isShuffle && queueIndex === queue.length - 1) { setPlayingUI(false); return; }
    goToOffset(1);
  });

  likeBtn.addEventListener('click', () => {
    if (queue[queueIndex]) toggleLike(queue[queueIndex].id);
  });

  // ---------- progress / seek ----------
  function formatTime(sec) {
    if (!isFinite(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  audio.addEventListener('loadedmetadata', () => {
    durTimeEl.textContent = formatTime(audio.duration);
  });

  audio.addEventListener('timeupdate', () => {
    if (isSeeking) return;
    const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
    seekBar.value = pct;
    seekBar.style.setProperty('--pct', `${pct}%`);
    curTimeEl.textContent = formatTime(audio.currentTime);
  });

  seekBar.addEventListener('input', () => {
    isSeeking = true;
    seekBar.style.setProperty('--pct', `${seekBar.value}%`);
    curTimeEl.textContent = formatTime((seekBar.value / 100) * (audio.duration || 0));
  });
  seekBar.addEventListener('change', () => {
    if (audio.duration) audio.currentTime = (seekBar.value / 100) * audio.duration;
    isSeeking = false;
  });

  // ---------- volume ----------
  let lastVolume = 0.7;
  audio.volume = 0.7;
  volumeBar.addEventListener('input', () => {
    audio.volume = volumeBar.value / 100;
    muteBtn.textContent = audio.volume === 0 ? '🔇' : audio.volume < 0.5 ? '🔉' : '🔊';
  });
  muteBtn.addEventListener('click', () => {
    if (audio.volume > 0) {
      lastVolume = audio.volume;
      audio.volume = 0; volumeBar.value = 0; muteBtn.textContent = '🔇';
    } else {
      audio.volume = lastVolume; volumeBar.value = lastVolume * 100;
      muteBtn.textContent = lastVolume < 0.5 ? '🔉' : '🔊';
    }
  });

  // ---------- mobile library drawer ----------
  openLibraryBtn.addEventListener('click', () => library.classList.add('open'));
  closeLibraryBtn.addEventListener('click', () => library.classList.remove('open'));

  // ---------- keyboard shortcuts ----------
  document.addEventListener('keydown', (e) => {
    if (document.activeElement === searchInput) return;
    if (e.code === 'Space') { e.preventDefault(); playBtn.click(); }
    else if (e.code === 'ArrowRight') { audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 5); }
    else if (e.code === 'ArrowLeft') { audio.currentTime = Math.max(0, audio.currentTime - 5); }
    else if (e.code === 'ArrowUp') { e.preventDefault(); volumeBar.value = Math.min(100, +volumeBar.value + 5); volumeBar.dispatchEvent(new Event('input')); }
    else if (e.code === 'ArrowDown') { e.preventDefault(); volumeBar.value = Math.max(0, +volumeBar.value - 5); volumeBar.dispatchEvent(new Event('input')); }
  });

  // ---------- media session ----------
  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', play);
    navigator.mediaSession.setActionHandler('pause', pause);
    navigator.mediaSession.setActionHandler('previoustrack', () => goToOffset(-1));
    navigator.mediaSession.setActionHandler('nexttrack', () => goToOffset(1));
  }

  // ---------- initial render ----------
  renderPlaylist();
  renderRecentlyPlayed();
});
