import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SAMPLE_RATE = 22050;
const PEAKS_COUNT = 96;

const TRACK_SPECS = [
  // House (6)
  { id: "cue-01", title: "Glass Atrium", artist: "Kora Vance", language: "Instrumental", genre: "House", mood: ["Warm", "Euphoric"], energy: 3, bpm: 122, duration: 68, rootHz: 110 },
  { id: "cue-02", title: "Neon Terrace", artist: "Nils Rourke", language: "English", genre: "House", mood: ["Euphoric", "Driving"], energy: 4, bpm: 124, duration: 72, rootHz: 123.47 },
  { id: "cue-03", title: "Noche Roja", artist: "Valeria Cruz", language: "Spanish", genre: "House", mood: ["Warm", "Hypnotic"], energy: 3, bpm: 120, duration: 64, rootHz: 98 },
  { id: "cue-04", title: "Velvet Subway", artist: "Maren Sol", language: "English", genre: "House", mood: ["Chill", "Warm"], energy: 2, bpm: 116, duration: 70, rootHz: 87.31 },
  { id: "cue-05", title: "Shibuya Dawn", artist: "Ren Takahashi", language: "Japanese", genre: "House", mood: ["Euphoric", "Chill"], energy: 2, bpm: 118, duration: 66, rootHz: 130.81 },
  { id: "cue-06", title: "Chrome Strobe", artist: "Hector Vale", language: "Instrumental", genre: "House", mood: ["Driving", "Dark"], energy: 5, bpm: 127, duration: 74, rootHz: 103.83 },

  // Techno (6)
  { id: "cue-07", title: "Concrete Vault", artist: "Osei Brandt", language: "Instrumental", genre: "Techno", mood: ["Dark", "Driving"], energy: 5, bpm: 134, duration: 76, rootHz: 73.42 },
  { id: "cue-08", title: "Signal Decay", artist: "Talia Chen", language: "Instrumental", genre: "Techno", mood: ["Hypnotic", "Dark"], energy: 4, bpm: 130, duration: 70, rootHz: 82.41 },
  { id: "cue-09", title: "Sombra Motor", artist: "Mateo Ibarra", language: "Spanish", genre: "Techno", mood: ["Driving", "Hypnotic"], energy: 4, bpm: 132, duration: 68, rootHz: 69.3 },
  { id: "cue-10", title: "Kuro Loop", artist: "Haruka Sato", language: "Japanese", genre: "Techno", mood: ["Dark", "Hypnotic"], energy: 3, bpm: 128, duration: 65, rootHz: 77.78 },
  { id: "cue-11", title: "Voltage Gate", artist: "Dario Kestrel", language: "English", genre: "Techno", mood: ["Driving", "Euphoric"], energy: 5, bpm: 136, duration: 72, rootHz: 92.5 },
  { id: "cue-12", title: "Subway Tunnel 09", artist: "Kora Vance", language: "Instrumental", genre: "Techno", mood: ["Dark", "Chill"], energy: 2, bpm: 124, duration: 63, rootHz: 65.41 },

  // Breaks (4)
  { id: "cue-13", title: "Broken Grid", artist: "Rami Okafor", language: "English", genre: "Breaks", mood: ["Driving", "Euphoric"], energy: 4, bpm: 129, duration: 67, rootHz: 98 },
  { id: "cue-14", title: "Amber Static", artist: "Sora Lindqvist", language: "Instrumental", genre: "Breaks", mood: ["Hypnotic", "Warm"], energy: 3, bpm: 125, duration: 64, rootHz: 110 },
  { id: "cue-15", title: "Calle Pulse", artist: "Valeria Cruz", language: "Spanish", genre: "Breaks", mood: ["Warm", "Driving"], energy: 3, bpm: 126, duration: 69, rootHz: 116.54 },
  { id: "cue-16", title: "Ghost Shutter", artist: "Nils Rourke", language: "Instrumental", genre: "Breaks", mood: ["Dark", "Hypnotic"], energy: 4, bpm: 131, duration: 71, rootHz: 87.31 },

  // Ambient (4)
  { id: "cue-17", title: "Horizon Tape", artist: "Sora Lindqvist", language: "Instrumental", genre: "Ambient", mood: ["Chill", "Warm"], energy: 1, bpm: 92, duration: 82, rootHz: 65.41 },
  { id: "cue-18", title: "Rain on Cedar", artist: "Ren Takahashi", language: "Japanese", genre: "Ambient", mood: ["Chill", "Hypnotic"], energy: 1, bpm: 94, duration: 78, rootHz: 73.42 },
  { id: "cue-19", title: "Low Orbit", artist: "Maren Sol", language: "Instrumental", genre: "Ambient", mood: ["Dark", "Chill"], energy: 1, bpm: 90, duration: 84, rootHz: 61.74 },
  { id: "cue-20", title: "Morning Filter", artist: "Talia Chen", language: "English", genre: "Ambient", mood: ["Warm", "Euphoric"], energy: 2, bpm: 98, duration: 75, rootHz: 82.41 },

  // Electro (4)
  { id: "cue-21", title: "Laser Lattice", artist: "Osei Brandt", language: "Instrumental", genre: "Electro", mood: ["Driving", "Dark"], energy: 5, bpm: 133, duration: 66, rootHz: 82.41 },
  { id: "cue-22", title: "Midnight Signal", artist: "Dario Kestrel", language: "English", genre: "Electro", mood: ["Hypnotic", "Euphoric"], energy: 3, bpm: 124, duration: 68, rootHz: 98 },
  { id: "cue-23", title: "Luz Digital", artist: "Mateo Ibarra", language: "Spanish", genre: "Electro", mood: ["Euphoric", "Warm"], energy: 2, bpm: 118, duration: 62, rootHz: 110 },
  { id: "cue-24", title: "Tokyo Arc", artist: "Haruka Sato", language: "Japanese", genre: "Electro", mood: ["Hypnotic", "Driving"], energy: 3, bpm: 126, duration: 73, rootHz: 92.5 },
];

function synthesizeSamples(spec, idx) {
  const totalSamples = Math.floor(spec.duration * SAMPLE_RATE);
  const buf = new Float32Array(totalSamples);
  const beatSec = 60 / spec.bpm;
  const isAmbient = spec.genre === "Ambient";
  const isBreaks = spec.genre === "Breaks";
  const scale = [1, 1.1892, 1.3348, 1.4983, 1.7818]; // minor pentatonic

  let noiseState = 1337 + idx * 97;
  const nextNoise = () => {
    noiseState = (noiseState * 1664525 + 1013904223) >>> 0;
    return (noiseState / 0xffffffff) * 2 - 1;
  };

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const beatPos = (t % beatSec) / beatSec;
    const barPos = Math.floor(t / beatSec) % 16;

    // Smooth track intro/outro envelope + phrasing dynamics for clear waveform peaks
    const phrase = 0.72 + 0.28 * Math.sin((2 * Math.PI * t) / (beatSec * 16));
    const fadeIn = Math.min(1, t / 1.5);
    const fadeOut = Math.min(1, (spec.duration - t) / 1.8);

    // Kick drum (skip on ambient)
    let kick = 0;
    if (!isAmbient) {
      const kickWindow = isBreaks ? (barPos % 4 === 0 || barPos % 8 === 3 ? beatPos : 1) : beatPos;
      if (kickWindow < 0.35) {
        const pitchEnv = 45 + 115 * Math.exp(-kickWindow * 26);
        kick = Math.sin(2 * Math.PI * pitchEnv * (kickWindow * beatSec)) * Math.exp(-kickWindow * 14) * (0.28 + spec.energy * 0.05);
      }
    }

    // Bass / pad
    const noteRatio = scale[(Math.floor(barPos / 2) + idx) % scale.length];
    const bassFreq = spec.rootHz * (barPos % 4 === 2 ? 1.5 : 1);
    const bass =
      Math.sin(2 * Math.PI * bassFreq * t) * 0.24 +
      Math.sin(2 * Math.PI * bassFreq * 2 * t) * 0.08;

    // Arpeggio / synth texture
    const arpFreq = spec.rootHz * 2 * noteRatio;
    const arpGate = isAmbient ? 0.5 : Math.exp(-((beatPos * 2) % 1) * 5);
    const arp = Math.sin(2 * Math.PI * arpFreq * t) * arpGate * (0.1 + spec.energy * 0.025);

    // Crisp hi-hat tick
    let hat = 0;
    if (!isAmbient && spec.energy >= 2) {
      const offbeat = ((t + beatSec * 0.5) % beatSec) / beatSec;
      if (offbeat < 0.12) {
        hat = nextNoise() * Math.exp(-offbeat * 45) * 0.11;
      }
    }

    const mixed = (kick + bass + arp + hat) * phrase * fadeIn * fadeOut;
    buf[i] = Math.max(-0.92, Math.min(0.92, mixed));
  }

  return buf;
}

function computePeaks(samples) {
  const blockSize = Math.floor(samples.length / PEAKS_COUNT);
  const raw = [];
  let maxPeak = 0.01;
  for (let b = 0; b < PEAKS_COUNT; b++) {
    const start = b * blockSize;
    const end = b === PEAKS_COUNT - 1 ? samples.length : start + blockSize;
    let peak = 0;
    for (let i = start; i < end; i++) {
      const abs = Math.abs(samples[i]);
      if (abs > peak) peak = abs;
    }
    raw.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }
  return raw.map((p) => Number(Math.max(0.12, p / maxPeak).toFixed(3)));
}

function writeWav16Mono(filePath, samples) {
  const dataSize = samples.length * 2;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  const pcm = Buffer.allocUnsafe(dataSize);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    pcm.writeInt16LE(Math.round(s * 32767), i * 2);
  }
  fs.writeFileSync(filePath, Buffer.concat([header, pcm]));
}

const projectRoot = "/Users/vedjoshi/Desktop/auto-dj";
const audioDir = path.join(projectRoot, "public", "audio");
const dataDir = path.join(projectRoot, "data");
fs.mkdirSync(audioDir, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cue01-"));
const tracks = [];

for (let i = 0; i < TRACK_SPECS.length; i++) {
  const spec = TRACK_SPECS[i];
  const samples = synthesizeSamples(spec, i);
  const peaks = computePeaks(samples);

  const wavPath = path.join(tmpDir, `${spec.id}.wav`);
  const outName = `${spec.id}.m4a`;
  const outPath = path.join(audioDir, outName);

  writeWav16Mono(wavPath, samples);
  execFileSync("afconvert", [
    "-f",
    "m4af",
    "-d",
    "aac@22050",
    "-c",
    "1",
    "-b",
    "48000",
    wavPath,
    outPath,
  ]);
  fs.unlinkSync(wavPath);

  const inPoint = 4 + (i % 5) * 2;
  const outPoint = spec.duration - (10 + (i % 4) * 2);

  tracks.push({
    id: spec.id,
    title: spec.title,
    artist: spec.artist,
    language: spec.language,
    genre: spec.genre,
    mood: spec.mood,
    energy: spec.energy,
    bpm: spec.bpm,
    src: `/audio/${outName}`,
    duration: spec.duration,
    inPoint,
    outPoint,
    peaks,
    license: "CC0 / self-owned",
    placeholder: true,
  });
}

fs.rmdirSync(tmpDir);
fs.writeFileSync(
  path.join(dataDir, "tracks.json"),
  JSON.stringify(tracks, null, 2) + "\n"
);

const totalBytes = fs
  .readdirSync(audioDir)
  .reduce((sum, f) => sum + fs.statSync(path.join(audioDir, f)).size, 0);

console.log(
  `Generated ${tracks.length} tracks in ${audioDir} (${(totalBytes / (1024 * 1024)).toFixed(2)} MB total)`
);
