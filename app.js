(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const els = {
    dropzone: $('dropzone'),
    fileInput: $('file-input'),
    pickFile: $('pick-file'),
    changeFile: $('change-file'),
    stage: $('stage'),
    fileName: $('file-name'),
    fileSub: $('file-sub'),
    waveform: $('waveform'),
    waveEmpty: $('wave-empty'),
    waveNote: $('wave-note'),
    playButton: $('play-button'),
    playLabel: $('play-label'),
    stopButton: $('stop-button'),
    timeCurrent: $('time-current'),
    timeTotal: $('time-total'),
    volume: $('volume'),
    renderNote: $('render-note'),
    deckStatus: $('deck-status'),
    console: $('console'),
    speed: $('speed'),
    speedNumber: $('speed-number'),
    speedOutput: $('speed-output'),
    speedTag: $('speed-tag'),
    speedDown: $('speed-down'),
    speedUp: $('speed-up'),
    durationHint: $('duration-hint'),
    presets: $('presets'),
    reverb: $('reverb'),
    reverbOutput: $('reverb-output'),
    bitrate: $('bitrate'),
    bitrateField: $('bitrate-field'),
    downloadButton: $('download-button'),
    downloadLabel: $('download-label'),
    exportNote: $('export-note'),
    statusLine: $('status-line'),
  };

  const state = {
    file: null,
    original: null,
    processed: null,
    processedKey: '',
    originalPeaks: null,
    resultPeaks: null,
    speed: 1,
    mode: 'follow',
    reverb: 0,
    format: 'mp3',
    bitrate: 192,
    volume: 0.8,
    playing: false,
    offset: 0,
    lastTick: 0,
    source: null,
    live: null,
    raf: 0,
    renderToken: 0,
    renderTimer: 0,
    busy: false,
  };

  const PEAK_BINS = 900;
  let audioCtx = null;

  /* ---------- Util ---------- */

  function getCtx() {
    if (!audioCtx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      try {
        audioCtx = new Ctor({ sampleRate: 44100 });
      } catch (err) {
        audioCtx = new Ctor();
      }
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function settingsKey() {
    return `${state.speed}|${state.mode}|${state.reverb}`;
  }

  function isPreviewCurrent() {
    return state.mode === 'keep' && state.processed !== null && state.processedKey === settingsKey();
  }

  function previewBuffer() {
    return isPreviewCurrent() ? state.processed : state.original;
  }

  function previewRate() {
    return isPreviewCurrent() ? 1 : state.speed;
  }

  function wetAmount() {
    return state.reverb / 100;
  }

  function speedTag(value) {
    if (value < 0.95) return 'SLOWED';
    if (value > 1.05) return 'SPEED UP';
    return 'NORMAL';
  }

  function setStatus(message, isError = false) {
    els.statusLine.textContent = message || '';
    els.statusLine.classList.toggle('is-error', Boolean(isError));
    els.deckStatus.textContent = message || (state.original ? 'Siap' : 'Menunggu berkas');
  }

  function updateRangeFill(input) {
    const min = Number(input.min) || 0;
    const max = Number(input.max) || 100;
    const value = Number(input.value) || 0;
    const pct = ((value - min) / (max - min)) * 100;
    input.style.setProperty('--fill', `${Math.max(0, Math.min(100, pct))}%`);
  }

  function clampSpeed(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return state.speed;
    return Math.round(Math.max(0.5, Math.min(2, n)) * 100) / 100;
  }

  /* ---------- Dekode berkas ---------- */

  async function loadFile(file) {
    if (!file) return;
    const looksLikeAudio = (file.type && file.type.startsWith('audio/')) ||
      /\.(mp3|wav|m4a|aac|ogg|oga|flac|webm|opus)$/i.test(file.name || '');
    if (!looksLikeAudio) {
      setStatus('Jenis berkas tidak dikenali. Pilih berkas audio.', true);
      return;
    }

    setStatus(`Membaca ${file.name} …`);
    els.renderNote.textContent = 'Mendekode audio…';

    try {
      const arrayBuffer = await file.arrayBuffer();
      const ctx = getCtx();
      const buffer = await ctx.decodeAudioData(arrayBuffer);
      if (!buffer || buffer.length === 0) throw new Error('Audio kosong');

      stopPlayback(true);
      state.file = file;
      state.original = buffer;
      state.processed = null;
      state.processedKey = '';
      state.originalPeaks = computePeaks(buffer, PEAK_BINS);
      state.resultPeaks = null;
      state.offset = 0;

      els.fileName.textContent = file.name;
      els.fileName.title = file.name;
      els.fileSub.textContent = [
        formatBytes(file.size),
        buffer.numberOfChannels === 1 ? 'Mono' : 'Stereo',
        `${(buffer.sampleRate / 1000).toFixed(1)} kHz`,
        formatTime(buffer.duration),
      ].join(' · ');
      els.waveEmpty.hidden = true;
      els.dropzone.hidden = true;
      els.stage.hidden = false;
      els.console.disabled = false;
      els.downloadButton.disabled = true;
      els.downloadButton.classList.remove('is-busy');
      els.downloadLabel.textContent = 'Proses & unduh';
      els.exportNote.textContent = 'Hasil diproses di browser, lalu langsung diunduh.';

      updateTime();
      updateDurationHint();
      drawWaveform();
      setStatus('Berkas siap. Atur kecepatan lalu dengarkan.');
      scheduleRender();
    } catch (err) {
      els.renderNote.textContent = 'Dekode gagal.';
      setStatus(`Audio tidak dapat dibaca: ${err.message}`, true);
    }
  }

  /* ---------- Gelombang ---------- */

  function computePeaks(buffer, bins) {
    const channels = [];
    for (let c = 0; c < buffer.numberOfChannels; c++) channels.push(buffer.getChannelData(c));
    const peaks = new Float32Array(bins);
    const step = buffer.length / bins;
    for (let i = 0; i < bins; i++) {
      const start = Math.floor(i * step);
      const end = Math.max(start + 1, Math.min(buffer.length, Math.floor((i + 1) * step)));
      let max = 0;
      for (let j = start; j < end; j++) {
        let value = 0;
        for (let c = 0; c < channels.length; c++) {
          const abs = Math.abs(channels[c][j]);
          if (abs > value) value = abs;
        }
        if (value > max) max = value;
      }
      peaks[i] = max;
    }
    return peaks;
  }

  function drawPeaks(context, peaks, width, mid, color, alpha) {
    if (!peaks || !peaks.length) return;
    const bar = width / peaks.length;
    context.fillStyle = color;
    context.globalAlpha = alpha;
    for (let i = 0; i < peaks.length; i++) {
      const half = Math.max(0.5, peaks[i] * (mid - 6));
      context.fillRect(i * bar, mid - half, Math.max(1, bar - 0.35), half * 2);
    }
    context.globalAlpha = 1;
  }

  function drawWaveform() {
    if (!state.original) return;
    const canvas = els.waveform;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const context = canvas.getContext('2d');
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = rect.width;
    const h = rect.height;
    const mid = h / 2;

    context.clearRect(0, 0, w, h);
    context.strokeStyle = '#2b2c2a';
    context.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      const x = Math.round((w * i) / 6) + 0.5;
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, h);
      context.stroke();
    }
    context.strokeStyle = '#3a3a38';
    context.beginPath();
    context.moveTo(0, mid + 0.5);
    context.lineTo(w, mid + 0.5);
    context.stroke();

    drawPeaks(context, state.originalPeaks, w, mid, '#64625c', 0.72);
    if (state.resultPeaks) drawPeaks(context, state.resultPeaks, w, mid, '#e87045', 0.9);

    const duration = currentDuration();
    const ratio = duration > 0 ? Math.max(0, Math.min(1, currentPosition() / duration)) : 0;
    const x = Math.round(ratio * w) + 0.5;
    context.strokeStyle = '#f7f5f0';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, h);
    context.stroke();
    context.fillStyle = '#f7f5f0';
    context.beginPath();
    context.moveTo(x - 4, 0);
    context.lineTo(x + 4, 0);
    context.lineTo(x, 6);
    context.closePath();
    context.fill();
  }

  /* ---------- Pemutaran pratinjau ---------- */

  function currentDuration() {
    if (!state.original) return 0;
    return previewBuffer().duration / previewRate();
  }

  function currentPosition() {
    if (!state.original) return 0;
    return Math.max(0, Math.min(currentDuration(), state.offset / previewRate()));
  }

  function updateTime() {
    els.timeCurrent.textContent = formatTime(currentPosition());
    els.timeTotal.textContent = formatTime(currentDuration());
  }

  function updateDurationHint() {
    if (!state.original) {
      els.durationHint.textContent = 'Durasi akhir —';
      return;
    }
    const seconds = state.original.duration / state.speed;
    const delta = seconds - state.original.duration;
    const sign = delta >= 0 ? '+' : '−';
    els.durationHint.textContent = `Durasi akhir ${formatTime(seconds)} (${sign}${formatTime(Math.abs(delta))})`;
  }

  function updateTransport() {
    els.playButton.classList.toggle('is-playing', state.playing);
    els.playLabel.textContent = state.playing ? 'Jeda' : 'Putar';
    els.playButton.setAttribute('aria-label', state.playing ? 'Jeda pratinjau' : 'Putar pratinjau');
  }

  function startSource(offset) {
    const ctx = getCtx();
    const buffer = previewBuffer();
    if (!buffer) return;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = previewRate();

    const dry = ctx.createGain();
    dry.gain.value = 1 - 0.45 * wetAmount();
    const wet = ctx.createGain();
    wet.gain.value = 0.85 * wetAmount();
    const convolver = ctx.createConvolver();
    convolver.buffer = createImpulseResponse(ctx, 1.7, 2.8);
    const master = ctx.createGain();
    master.gain.value = state.volume;

    source.connect(dry).connect(master);
    source.connect(convolver).connect(wet).connect(master);
    master.connect(ctx.destination);

    state.live = { source, dry, wet, convolver, master };
    source.onended = () => {
      if (state.source !== source) return;
      state.source = null;
      state.live = null;
      state.playing = false;
      state.offset = 0;
      cancelAnimationFrame(state.raf);
      updateTransport();
      updateTime();
      drawWaveform();
    };

    const startAt = Math.max(0, Math.min(offset, Math.max(0, buffer.duration - 0.001)));
    source.start(0, startAt);
    state.source = source;
    state.offset = startAt;
    state.lastTick = ctx.currentTime;
    state.playing = true;
  }

  function stopSource() {
    if (!state.source) return;
    const live = state.live;
    state.source = null;
    state.live = null;
    if (!live) return;
    live.source.onended = null;
    try { live.source.stop(); } catch (err) { /* sudah berhenti */ }
    try {
      live.source.disconnect();
      live.dry.disconnect();
      live.wet.disconnect();
      live.convolver.disconnect();
      live.master.disconnect();
    } catch (err) { /* sudah terputus */ }
  }

  function applyLiveSettings() {
    if (!state.playing || !state.live) return;
    const now = getCtx().currentTime;
    if (state.mode === 'follow') {
      state.live.source.playbackRate.setTargetAtTime(state.speed, now, 0.015);
    }
    state.live.dry.gain.setTargetAtTime(1 - 0.45 * wetAmount(), now, 0.02);
    state.live.wet.gain.setTargetAtTime(0.85 * wetAmount(), now, 0.02);
  }

  function tick() {
    if (!state.playing) return;
    const ctx = getCtx();
    const now = ctx.currentTime;
    const buffer = previewBuffer();
    const elapsed = Math.max(0, now - state.lastTick);
    state.lastTick = now;
    state.offset = Math.min(buffer.duration, state.offset + elapsed * previewRate());
    if (state.offset >= buffer.duration - 0.005) {
      stopPlayback();
      return;
    }
    updateTime();
    drawWaveform();
    state.raf = requestAnimationFrame(tick);
  }

  function togglePlay() {
    if (!state.original) return;
    if (state.playing) {
      stopSource();
      state.playing = false;
      cancelAnimationFrame(state.raf);
      updateTransport();
      updateTime();
      drawWaveform();
      return;
    }
    const buffer = previewBuffer();
    if (state.offset >= buffer.duration - 0.01) state.offset = 0;
    startSource(state.offset);
    updateTransport();
    tick();
  }

  function stopPlayback(keepOffset = false) {
    stopSource();
    state.playing = false;
    if (!keepOffset) state.offset = 0;
    cancelAnimationFrame(state.raf);
    updateTransport();
    updateTime();
    drawWaveform();
  }

  function seekTo(seconds) {
    if (!state.original) return;
    const outputTime = Math.max(0, Math.min(seconds, currentDuration()));
    state.offset = outputTime * previewRate();
    if (state.playing) {
      stopSource();
      startSource(state.offset);
    }
    updateTime();
    drawWaveform();
  }

  /* ---------- Pemrosesan audio ---------- */

  function fft(re, im, inverse) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let temp = re[i]; re[i] = re[j]; re[j] = temp;
        temp = im[i]; im[i] = im[j]; im[j] = temp;
      }
    }
    for (let size = 2; size <= n; size <<= 1) {
      const angle = (inverse ? 2 : -2) * Math.PI / size;
      const stepRe = Math.cos(angle);
      const stepIm = Math.sin(angle);
      for (let start = 0; start < n; start += size) {
        let twiddleRe = 1;
        let twiddleIm = 0;
        for (let k = 0; k < size / 2; k++) {
          const aRe = re[start + k];
          const aIm = im[start + k];
          const bRe = re[start + k + size / 2] * twiddleRe - im[start + k + size / 2] * twiddleIm;
          const bIm = re[start + k + size / 2] * twiddleIm + im[start + k + size / 2] * twiddleRe;
          re[start + k] = aRe + bRe;
          im[start + k] = aIm + bIm;
          re[start + k + size / 2] = aRe - bRe;
          im[start + k + size / 2] = aIm - bIm;
          const nextRe = twiddleRe * stepRe - twiddleIm * stepIm;
          twiddleIm = twiddleRe * stepIm + twiddleIm * stepRe;
          twiddleRe = nextRe;
        }
      }
    }
    if (inverse) {
      for (let i = 0; i < n; i++) {
        re[i] /= n;
        im[i] /= n;
      }
    }
  }

  function timeStretchBuffer(buffer, speed) {
    const ctx = getCtx();
    const channels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const size = 1024;
    const bins = size / 2;
    const analysisHop = size / 8;
    const synthesisHop = Math.max(1, Math.round(analysisHop / speed));
    const outLength = Math.max(1, Math.round(buffer.length / speed) + size);

    const window = new Float32Array(size);
    for (let i = 0; i < size; i++) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1));

    const analysisRe = new Float32Array(size);
    const analysisIm = new Float32Array(size);
    const synthesisRe = new Float32Array(size);
    const synthesisIm = new Float32Array(size);
    const magnitude = new Float32Array(bins + 1);
    const phase = new Float32Array(bins + 1);
    const previousPhase = new Float32Array(bins + 1);
    const accumulatedPhase = new Float32Array(bins + 1);

    const result = ctx.createBuffer(channels, outLength, sampleRate);
    for (let c = 0; c < channels; c++) {
      const input = buffer.getChannelData(c);
      const output = result.getChannelData(c);
      const norm = new Float32Array(outLength);
      let write = 0;
      let first = true;

      for (let read = 0; read + size <= input.length; read += analysisHop) {
        for (let i = 0; i < size; i++) {
          analysisRe[i] = input[read + i] * window[i];
          analysisIm[i] = 0;
        }
        fft(analysisRe, analysisIm, false);
        for (let k = 0; k <= bins; k++) {
          magnitude[k] = Math.sqrt(analysisRe[k] * analysisRe[k] + analysisIm[k] * analysisIm[k]);
          phase[k] = Math.atan2(analysisIm[k], analysisRe[k]);
        }

        for (let k = 0; k <= bins; k++) {
          if (first) {
            accumulatedPhase[k] = phase[k];
          } else {
            let delta = phase[k] - previousPhase[k] - (2 * Math.PI * analysisHop * k) / size;
            while (delta > Math.PI) delta -= 2 * Math.PI;
            while (delta < -Math.PI) delta += 2 * Math.PI;
            const angularFrequency = (2 * Math.PI * k) / size + delta / analysisHop;
            accumulatedPhase[k] += angularFrequency * synthesisHop;
          }
          synthesisRe[k] = magnitude[k] * Math.cos(accumulatedPhase[k]);
          synthesisIm[k] = magnitude[k] * Math.sin(accumulatedPhase[k]);
          previousPhase[k] = phase[k];
        }
        for (let k = 1; k < bins; k++) {
          synthesisRe[size - k] = synthesisRe[k];
          synthesisIm[size - k] = -synthesisIm[k];
        }
        synthesisIm[bins] = 0;

        fft(synthesisRe, synthesisIm, true);
        for (let i = 0; i < size && write + i < outLength; i++) {
          const value = synthesisRe[i] * window[i];
          output[write + i] += value;
          norm[write + i] += window[i] * window[i];
        }
        write += synthesisHop;
        first = false;
      }

      for (let i = 0; i < outLength; i++) {
        output[i] = norm[i] > 1e-5 ? output[i] / norm[i] : 0;
      }
    }

    const trimmed = ctx.createBuffer(channels, Math.max(1, Math.round(buffer.length / speed)), sampleRate);
    for (let c = 0; c < channels; c++) {
      trimmed.getChannelData(c).set(result.getChannelData(c).subarray(0, trimmed.length));
    }
    return trimmed;
  }

  function createImpulseResponse(ctx, seconds, decay) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
      }
    }
    return impulse;
  }

  async function buildProcessedBuffer() {
    if (!state.original) throw new Error('Belum ada audio');
    const keepPitch = state.mode === 'keep';
    const source = keepPitch ? timeStretchBuffer(state.original, state.speed) : state.original;
    const rate = keepPitch ? 1 : state.speed;
    const sampleRate = state.original.sampleRate;
    const wetAmount = state.reverb / 100;
    const tail = Math.round(sampleRate * 1.7 * wetAmount);
    const length = Math.max(1, Math.ceil((source.duration / rate) * sampleRate) + tail);

    const OfflineCtor = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const offline = new OfflineCtor(source.numberOfChannels, length, sampleRate);

    const node = offline.createBufferSource();
    node.buffer = source;
    node.playbackRate.value = rate;

    const dry = offline.createGain();
    dry.gain.value = 1 - 0.45 * wetAmount;
    node.connect(dry).connect(offline.destination);

    if (wetAmount > 0) {
      const convolver = offline.createConvolver();
      convolver.buffer = createImpulseResponse(offline, 1.7, 2.8);
      const wet = offline.createGain();
      wet.gain.value = 0.85 * wetAmount;
      node.connect(convolver).connect(wet).connect(offline.destination);
    }

    node.start(0);
    return await offline.startRendering();
  }

  function scheduleRender() {
    clearTimeout(state.renderTimer);
    if (!state.original) return;

    if (state.mode !== 'keep') {
      state.renderToken++;
      state.processed = null;
      state.processedKey = '';
      state.resultPeaks = state.originalPeaks;
      els.renderNote.textContent = 'Kecepatan diterapkan langsung saat diputar.';
      els.downloadButton.disabled = false;
      updateTime();
      drawWaveform();
      return;
    }

    state.renderTimer = setTimeout(refreshPreview, 140);
    els.renderNote.textContent = 'Menghitung tempo…';
  }

  async function refreshPreview() {
    if (!state.original || state.mode !== 'keep') return;
    const token = ++state.renderToken;
    els.renderNote.textContent = 'Menghitung tempo…';
    try {
      const rendered = await buildProcessedBuffer();
      if (token !== state.renderToken) return;

      const duration = currentDuration();
      const ratio = duration > 0 ? currentPosition() / duration : 0;
      const wasPlaying = state.playing;

      state.processed = rendered;
      state.processedKey = settingsKey();
      state.resultPeaks = computePeaks(rendered, PEAK_BINS);

      cancelAnimationFrame(state.raf);
      stopSource();
      state.offset = Math.min(ratio * rendered.duration, rendered.duration);
      if (wasPlaying) {
        startSource(state.offset);
        tick();
      } else {
        updateTransport();
      }
      updateTime();
      drawWaveform();
      els.renderNote.textContent = 'Pratinjau tempo siap — pitch tetap terjaga.';
      els.downloadButton.disabled = false;
    } catch (err) {
      if (token !== state.renderToken) return;
      els.renderNote.textContent = 'Pratinjau gagal dibuat.';
      setStatus(`Gagal memproses: ${err.message}`, true);
    }
  }

  /* ---------- Pengodean ---------- */

  function floatToInt16(input) {
    const output = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const sample = Math.max(-1, Math.min(1, input[i]));
      output[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    }
    return output;
  }

  function encodeWav(buffer) {
    const channels = buffer.numberOfChannels;
    const frames = buffer.length;
    const dataSize = frames * channels * 2;
    const arrayBuffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(arrayBuffer);
    const write = (offset, text) => {
      for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
    };

    write(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    write(8, 'WAVE');
    write(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, channels, true);
    view.setUint32(24, buffer.sampleRate, true);
    view.setUint32(28, buffer.sampleRate * channels * 2, true);
    view.setUint16(32, channels * 2, true);
    view.setUint16(34, 16, true);
    write(36, 'data');
    view.setUint32(40, dataSize, true);

    const data = [];
    for (let c = 0; c < channels; c++) data.push(buffer.getChannelData(c));
    let offset = 44;
    for (let i = 0; i < frames; i++) {
      for (let c = 0; c < channels; c++) {
        const sample = Math.max(-1, Math.min(1, data[c][i]));
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        offset += 2;
      }
    }
    return new Blob([arrayBuffer], { type: 'audio/wav' });
  }

  function encodeMp3(buffer, bitrate) {
    if (!window.lamejs || !window.lamejs.Mp3Encoder) throw new Error('Encoder MP3 tidak tersedia');
    const encoder = new window.lamejs.Mp3Encoder(buffer.numberOfChannels, buffer.sampleRate, bitrate);
    const leftData = buffer.getChannelData(0);
    const rightData = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;
    const block = 1152;
    const chunks = [];

    for (let start = 0; start < buffer.length; start += block) {
      const end = Math.min(start + block, buffer.length);
      const left = floatToInt16(leftData.subarray(start, end));
      let encoded;
      if (rightData) {
        encoded = encoder.encodeBuffer(left, floatToInt16(rightData.subarray(start, end)));
      } else {
        encoded = encoder.encodeBuffer(left);
      }
      if (encoded && encoded.length) chunks.push(new Uint8Array(encoded));
    }
    const tail = encoder.flush();
    if (tail && tail.length) chunks.push(new Uint8Array(tail));
    return new Blob(chunks, { type: 'audio/mpeg' });
  }

  function buildFilename() {
    const base = (state.file ? state.file.name.replace(/\.[^.]+$/, '') : 'audio')
      .replace(/[^\w\s-]+/g, '')
      .trim()
      .replace(/\s+/g, '-') || 'audio';
    const mood = state.speed < 0.95 ? 'slowed' : state.speed > 1.05 ? 'sped-up' : 'normal';
    const value = state.speed.toFixed(2).replace('.', '-');
    const extra = `${state.mode === 'keep' ? '-pitch' : ''}${state.reverb > 0 ? `-rv${state.reverb}` : ''}`;
    return `${base}-${mood}-${value}x${extra}.${state.format}`;
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  async function handleDownload() {
    if (!state.original || state.busy) return;
    state.busy = true;
    els.downloadButton.disabled = true;
    els.downloadButton.classList.add('is-busy');
    els.downloadLabel.textContent = 'Memproses…';
    setStatus('Menyiapkan audio untuk diunduh…');
    try {
      let buffer = state.processedKey === settingsKey() ? state.processed : null;
      if (!buffer) buffer = await buildProcessedBuffer();
      state.processed = buffer;
      state.processedKey = settingsKey();
      state.resultPeaks = computePeaks(buffer, PEAK_BINS);
      drawWaveform();

      els.downloadLabel.textContent = 'Mengodekan…';
      await new Promise((resolve) => setTimeout(resolve, 16));
      const blob = state.format === 'wav' ? encodeWav(buffer) : encodeMp3(buffer, state.bitrate);
      const filename = buildFilename();
      triggerDownload(blob, filename);
      els.exportNote.textContent = `Selesai · ${filename} · ${formatBytes(blob.size)}`;
      setStatus(`Unduhan siap: ${filename}`);
    } catch (err) {
      els.exportNote.textContent = 'Gagal membuat berkas. Coba lagi.';
      setStatus(`Gagal membuat berkas: ${err.message}`, true);
    } finally {
      state.busy = false;
      els.downloadButton.disabled = false;
      els.downloadButton.classList.remove('is-busy');
      els.downloadLabel.textContent = 'Proses & unduh';
    }
  }

  /* ---------- Kontrol ---------- */

  function markPreset() {
    for (const button of els.presets.querySelectorAll('button')) {
      const match = Number(button.dataset.speed) === state.speed && Number(button.dataset.reverb) === state.reverb;
      button.classList.toggle('active', match);
    }
  }

  function setSpeed(value) {
    const next = clampSpeed(value);
    if (next === state.speed && els.speedOutput.textContent === next.toFixed(2)) return;
    state.speed = next;
    els.speed.value = String(next);
    els.speedNumber.value = next.toFixed(2);
    els.speedOutput.textContent = next.toFixed(2);
    els.speedTag.textContent = speedTag(next);
    updateRangeFill(els.speed);
    markPreset();
    updateDurationHint();
    applyLiveSettings();
    scheduleRender();
  }

  function setReverb(value) {
    const next = Math.round(Math.max(0, Math.min(100, Number(value) || 0)));
    if (next === state.reverb && els.reverbOutput.textContent === `${next}%`) return;
    state.reverb = next;
    els.reverb.value = String(next);
    els.reverbOutput.textContent = `${next}%`;
    updateRangeFill(els.reverb);
    markPreset();
    applyLiveSettings();
    scheduleRender();
  }

  function bindEvents() {
    els.pickFile.addEventListener('click', () => els.fileInput.click());
    els.changeFile.addEventListener('click', () => els.fileInput.click());
    els.fileInput.addEventListener('change', () => {
      loadFile(els.fileInput.files && els.fileInput.files[0]);
      els.fileInput.value = '';
    });

    document.addEventListener('dragover', (event) => {
      event.preventDefault();
      if (!els.dropzone.hidden) els.dropzone.classList.add('is-over');
    });
    document.addEventListener('dragleave', (event) => {
      if (event.relatedTarget) return;
      els.dropzone.classList.remove('is-over');
    });
    document.addEventListener('drop', (event) => {
      event.preventDefault();
      els.dropzone.classList.remove('is-over');
      const files = event.dataTransfer && event.dataTransfer.files;
      if (files && files.length) loadFile(files[0]);
    });

    els.speed.addEventListener('input', () => setSpeed(els.speed.value));
    els.speedNumber.addEventListener('change', () => {
      if (els.speedNumber.value !== '') setSpeed(els.speedNumber.value);
      els.speedNumber.value = state.speed.toFixed(2);
    });
    els.speedDown.addEventListener('click', () => setSpeed(state.speed - 0.05));
    els.speedUp.addEventListener('click', () => setSpeed(state.speed + 0.05));

    els.presets.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-speed]');
      if (!button) return;
      setSpeed(Number(button.dataset.speed));
      setReverb(Number(button.dataset.reverb));
    });

    for (const radio of document.querySelectorAll('input[name="mode"]')) {
      radio.addEventListener('change', () => {
        if (!radio.checked) return;
        const duration = currentDuration();
        const ratio = duration > 0 ? currentPosition() / duration : 0;
        const wasPlaying = state.playing;

        state.mode = radio.value;
        $('mode-hint').hidden = state.mode === 'keep';
        $('mode-hint-alt').hidden = state.mode !== 'keep';

        if (state.original) {
          cancelAnimationFrame(state.raf);
          stopSource();
          state.offset = Math.min(ratio * previewBuffer().duration, previewBuffer().duration);
          if (wasPlaying) {
            startSource(state.offset);
            tick();
          } else {
            updateTransport();
          }
        }

        applyLiveSettings();
        scheduleRender();
        updateTime();
        drawWaveform();
      });
    }

    for (const radio of document.querySelectorAll('input[name="format"]')) {
      radio.addEventListener('change', () => {
        if (!radio.checked) return;
        state.format = radio.value;
        els.bitrateField.hidden = state.format === 'wav';
        els.exportNote.textContent = 'Hasil diproses di browser, lalu langsung diunduh.';
      });
    }

    els.reverb.addEventListener('input', () => setReverb(els.reverb.value));
    els.bitrate.addEventListener('change', () => { state.bitrate = Number(els.bitrate.value); });
    els.volume.addEventListener('input', () => {
      state.volume = Number(els.volume.value) / 100;
      updateRangeFill(els.volume);
      if (state.live) state.live.master.gain.setTargetAtTime(state.volume, getCtx().currentTime, 0.015);
    });

    els.playButton.addEventListener('click', togglePlay);
    els.stopButton.addEventListener('click', () => stopPlayback());
    els.downloadButton.addEventListener('click', handleDownload);

    els.waveform.addEventListener('click', (event) => {
      const rect = els.waveform.getBoundingClientRect();
      const ratio = (event.clientX - rect.left) / rect.width;
      seekTo(ratio * currentDuration());
    });

    document.addEventListener('keydown', (event) => {
      if (event.target instanceof Element && event.target.closest('input, select, textarea, button')) return;
      if (event.code === 'Space') {
        event.preventDefault();
        togglePlay();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setSpeed(state.speed - 0.05);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setSpeed(state.speed + 0.05);
      }
    });

    if (window.ResizeObserver) {
      new ResizeObserver(() => drawWaveform()).observe(els.waveform);
    } else {
      window.addEventListener('resize', drawWaveform);
    }
  }

  function init() {
    els.speed.value = String(state.speed);
    els.speedNumber.value = state.speed.toFixed(2);
    els.speedOutput.textContent = state.speed.toFixed(2);
    els.speedTag.textContent = speedTag(state.speed);
    els.reverb.value = String(state.reverb);
    els.reverbOutput.textContent = `${state.reverb}%`;
    els.volume.value = String(Math.round(state.volume * 100));
    updateRangeFill(els.speed);
    updateRangeFill(els.reverb);
    updateRangeFill(els.volume);
    markPreset();
    updateTransport();
    updateTime();
    updateDurationHint();
    bindEvents();
    setStatus('Menunggu berkas');
  }

  init();
})();
