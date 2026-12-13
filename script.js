  function createSongAudio(bpm, melody, bass, hasDrums, durationSec) {
  const sampleRate = 22050;
  const numSamples = Math.floor(sampleRate * durationSec);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  function writeStr(offset, str) {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  }

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, numSamples * 2, true);

  const stepSec = 60 / bpm / 2;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const stepIdx = Math.floor(t / stepSec);
    const stepT = t % stepSec;

    const mFreq = melody[stepIdx % melody.length];
    const bFreq = bass[Math.floor(stepIdx / 2) % bass.length];

    let mel = 0;
    if (mFreq > 0) {
      const env = Math.min(1, stepT * 70) * Math.exp(-stepT * 5);
      mel = (Math.sin(2 * Math.PI * mFreq * t) + 0.3 * Math.sin(2 * Math.PI * mFreq * 2 * t)) * 0.2 * env;
    }

    const bT = t % (stepSec * 2);
    const b = Math.sin(2 * Math.PI * bFreq * t) * 0.25 * Math.exp(-bT * 3);

    let drums = 0;
    if (hasDrums) {
      const beat = stepIdx % 8;
      if (beat === 0 || beat === 4) {
        const kickF = 110 * Math.exp(-stepT * 25) + 45;
        drums += Math.sin(2 * Math.PI * kickF * stepT) * Math.exp(-stepT * 14) * 0.35;
      }
      if (beat === 2 || beat === 6) {
        const n = Math.sin(i * 12.9898) * 43758.5453;
        drums += ((n - Math.floor(n)) * 2 - 1) * Math.exp(-stepT * 22) * 0.2;
      }
    }

    const fade = Math.min(1, t / 0.25) * Math.min(1, (durationSec - t) / 0.5);
    const sample = Math.max(-0.95, Math.min(0.95, (mel + b + drums) * fade));
    view.setInt16(44 + i * 2, Math.floor(sample * 32767), true);
  }

  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
}

const songs = [
  {
    title: "Midnight Neon Drift",
    artist: "Aria Chen",
    src: createSongAudio(116, [523, 659, 784, 659, 880, 784, 659, 587], [131, 131, 175, 175, 196, 196, 147, 196], true, 20)
  },
  {
    title: "Velvet Rain",
    artist: "Solis Quartet",
    src: createSongAudio(76, [440, 392, 349, 330, 294, 330, 392, 440], [110, 110, 87, 87, 131, 131, 98, 98], true, 20)
  },
  {
    title: "Golden Hour Horizon",
    artist: "Mateo Vega",
    src: createSongAudio(106, [330, 0, 392, 440, 494, 0, 440, 392], [82, 165, 82, 98, 110, 110, 98, 82], true, 20)
  },
  {
    title: "Glass Canopy",
    artist: "Kaito Mori",
    src: createSongAudio(68, [587, 440, 523, 440, 659, 523, 440, 392], [147, 147, 110, 110, 131, 131, 98, 98], false, 20)
  }
];

const audio = document.getElementById("audio");
const titleEl = document.getElementById("title");
const artistEl = document.getElementById("artist");
const cover = document.getElementById("cover");
const progress = document.getElementById("progress");
const currentTimeEl = document.getElementById("current-time");
const durationEl = document.getElementById("duration");
const playBtn = document.getElementById("play");
const prevBtn = document.getElementById("prev");
const nextBtn = document.getElementById("next");
const volumeSlider = document.getElementById("volume");
const volText = document.getElementById("vol-text");
const muteBtn = document.getElementById("mute");
const autoplayBtn = document.getElementById("autoplay");
const playlistEl = document.getElementById("playlist");
const fileInput = document.getElementById("file-input");

let index = 0;
let isPlaying = false;
let isAutoplay = true;
let lastVolume = 0.8;

audio.volume = 0.8;

function formatTime(sec) {
  if (!isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return m + ":" + (s < 10 ? "0" + s : s);
}

function loadSong(i) {
  index = i;
  audio.src = songs[index].src;
  titleEl.textContent = songs[index].title;
  artistEl.textContent = songs[index].artist;
  progress.value = 0;
  currentTimeEl.textContent = "0:00";
  durationEl.textContent = "0:00";
  showPlaylist();
}

function playSong() {
  audio.play()
    .then(() => {
      isPlaying = true;
      playBtn.innerHTML = "&#10074;&#10074;";
      cover.classList.add("spin");
    })
    .catch(() => {
      isPlaying = false;
      playBtn.innerHTML = "&#9654;";
      cover.classList.remove("spin");
    });
}

function pauseSong() {
  audio.pause();
  isPlaying = false;
  playBtn.innerHTML = "&#9654;";
  cover.classList.remove("spin");
}

playBtn.addEventListener("click", () => {
  if (isPlaying) pauseSong();
  else playSong();
});

nextBtn.addEventListener("click", () => {
  index = (index + 1) % songs.length;
  loadSong(index);
  playSong();
});

prevBtn.addEventListener("click", () => {
  index = (index - 1 + songs.length) % songs.length;
  loadSong(index);
  playSong();
});

audio.addEventListener("loadedmetadata", () => {
  durationEl.textContent = formatTime(audio.duration);
});

audio.addEventListener("timeupdate", () => {
  if (!audio.duration) return;
  progress.value = (audio.currentTime / audio.duration) * 100;
  currentTimeEl.textContent = formatTime(audio.currentTime);
});

audio.addEventListener("ended", () => {
  if (isAutoplay) {
    index = (index + 1) % songs.length;
    loadSong(index);
    playSong();
  } else {
    pauseSong();
  }
});

progress.addEventListener("input", () => {
  if (!audio.duration) return;
  audio.currentTime = (progress.value / 100) * audio.duration;
});

volumeSlider.addEventListener("input", () => {
  const v = parseFloat(volumeSlider.value);
  audio.volume = v;
  audio.muted = v === 0;
  if (v > 0) lastVolume = v;
  volText.textContent = Math.round(v * 100) + "%";
  muteBtn.textContent = v === 0 ? "Muted" : "Vol";
});

muteBtn.addEventListener("click", () => {
  if (audio.muted || audio.volume === 0) {
    audio.muted = false;
    audio.volume = lastVolume || 0.8;
    volumeSlider.value = audio.volume;
    muteBtn.textContent = "Vol";
  } else {
    lastVolume = audio.volume;
    audio.muted = true;
    volumeSlider.value = 0;
    muteBtn.textContent = "Muted";
  }
  volText.textContent = Math.round(volumeSlider.value * 100) + "%";
});

autoplayBtn.addEventListener("click", () => {
  isAutoplay = !isAutoplay;
  autoplayBtn.classList.toggle("active", isAutoplay);
  autoplayBtn.textContent = "Autoplay: " + (isAutoplay ? "ON" : "OFF");
});

fileInput.addEventListener("change", (e) => {
  const files = Array.from(e.target.files || []);
  if (files.length === 0) return;

  const firstNew = songs.length;
  files.forEach((file) => {
    songs.push({
      title: file.name.replace(/\.[^/.]+$/, ""),
      artist: "My MP3",
      src: URL.createObjectURL(file)
    });
  });

  loadSong(firstNew);
  playSong();
});

function showPlaylist() {
  playlistEl.innerHTML = "";
  songs.forEach((song, i) => {
    const li = document.createElement("li");
    li.className = i === index ? "active" : "";
    li.innerHTML = "<span>" + (i + 1) + ". " + song.title + "</span><span>" + song.artist + "</span>";
    li.addEventListener("click", () => {
      loadSong(i);
      playSong();
    });
    playlistEl.appendChild(li);
  });
}

loadSong(0);