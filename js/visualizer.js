function createVisualizer(audioEl, canvas) {
  let ctx = null;
  let analyser = null;
  let source = null;
  let dataArray = null;
  let rafId = null;
  const canvasCtx = canvas.getContext('2d');

  function ensureAudioGraph() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    source = ctx.createMediaElementSource(audioEl);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.78;
    source.connect(analyser);
    analyser.connect(ctx.destination);
    dataArray = new Uint8Array(analyser.frequencyBinCount);
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvasCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw() {
    rafId = requestAnimationFrame(draw);
    const rect = canvas.getBoundingClientRect();
    const w = rect.width, h = rect.height;
    canvasCtx.clearRect(0, 0, w, h);

    if (!analyser) return;
    analyser.getByteFrequencyData(dataArray);

    const cx = w / 2, cy = h / 2;
    const innerR = Math.min(w, h) * 0.32;
    const barCount = dataArray.length;
    const maxBarLen = Math.min(w, h) * 0.22;

    for (let i = 0; i < barCount; i++) {
      const angle = (i / barCount) * Math.PI * 2 - Math.PI / 2;
      const value = dataArray[i] / 255;
      const barLen = 4 + value * maxBarLen;
      const x1 = cx + Math.cos(angle) * innerR;
      const y1 = cy + Math.sin(angle) * innerR;
      const x2 = cx + Math.cos(angle) * (innerR + barLen);
      const y2 = cy + Math.sin(angle) * (innerR + barLen);

      const hue = 320 - (i / barCount) * 180;
      canvasCtx.strokeStyle = `hsla(${hue}, 90%, 65%, ${0.35 + value * 0.5})`;
      canvasCtx.lineWidth = 2.5;
      canvasCtx.lineCap = 'round';
      canvasCtx.beginPath();
      canvasCtx.moveTo(x1, y1);
      canvasCtx.lineTo(x2, y2);
      canvasCtx.stroke();
    }
  }

  window.addEventListener('resize', resize);
  resize();
  draw();

  return {
    connect() { ensureAudioGraph(); if (ctx.state === 'suspended') ctx.resume(); },
    stop() { if (rafId) cancelAnimationFrame(rafId); },
  };
}
