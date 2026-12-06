import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SAMPLE_RATE = 22050;
const PEAKS_COUNT = 96;

// 24 original synthesized test stems covering every language (10), genre (10), occasion (8), and energy (1-5).
// All artist names and titles are fictional placeholders for testing only.
const TRACK_SPECS = [
  { id: "cue-01", title: "Midnight Chowk", artist: "CUE01 Lab", language: "hindi", genre: "bollywood-dance", occasion: ["house-party", "sangeet", "college-fest"], mood: ["Upbeat", "Festive"], energy: 4, bpm: 126, duration: 68, rootHz: 110 },
  { id: "cue-02", title: "Amber Haveli", artist: "Aarav Synth", language: "hindi", genre: "sufi", occasion: ["chill-evening", "diwali"], mood: ["Warm", "Soulful"], energy: 2, bpm: 90, duration: 74, rootHz: 87.31 },
  { id: "cue-03", title: "Cassette Rain 84", artist: "Meera Tape", language: "hindi", genre: "retro", occasion: ["road-trip", "house-party", "diwali"], mood: ["Nostalgic", "Groovy"], energy: 3, bpm: 118, duration: 66, rootHz: 98 },
  { id: "cue-04", title: "Monsoon Chai Lo-Fi", artist: "Kabir Beats", language: "instrumental", genre: "lofi", occasion: ["chill-evening", "road-trip"], mood: ["Chill", "Warm"], energy: 1, bpm: 82, duration: 80, rootHz: 73.42 },

  { id: "cue-05", title: "Dhol Overdrive", artist: "Jaskaran Modular", language: "punjabi", genre: "bhangra", occasion: ["sangeet", "holi", "college-fest"], mood: ["Explosive", "Festive"], energy: 5, bpm: 138, duration: 72, rootHz: 123.47 },
  { id: "cue-06", title: "Pind Bassline", artist: "Simran Keys", language: "punjabi", genre: "desi-hip-hop", occasion: ["house-party", "road-trip", "college-fest"], mood: ["Heavy", "Confident"], energy: 4, bpm: 98, duration: 65, rootHz: 82.41 },
  { id: "cue-07", title: "Mustard Field Bounce", artist: "CUE01 Lab", language: "punjabi", genre: "bhangra", occasion: ["sangeet", "house-party", "holi"], mood: ["Upbeat", "Driving"], energy: 5, bpm: 142, duration: 70, rootHz: 116.54 },

  { id: "cue-08", title: "Rohtak 808", artist: "Vikas Pulse", language: "haryanvi", genre: "desi-hip-hop", occasion: ["road-trip", "college-fest", "house-party"], mood: ["Heavy", "Driving"], energy: 4, bpm: 102, duration: 64, rootHz: 77.78 },
  { id: "cue-09", title: "Khet Groove", artist: "Vikas Pulse", language: "haryanvi", genre: "bhangra", occasion: ["holi", "sangeet"], mood: ["Festive", "Upbeat"], energy: 4, bpm: 132, duration: 67, rootHz: 103.83 },

  { id: "cue-10", title: "Ganga Ferry Bounce", artist: "Rohan Echo", language: "bhojpuri", genre: "bollywood-dance", occasion: ["holi", "sangeet", "house-party"], mood: ["Festive", "Playful"], energy: 4, bpm: 128, duration: 66, rootHz: 110 },
  { id: "cue-11", title: "Sawan Street Mix", artist: "Dev Modular", language: "bhojpuri", genre: "indie-pop", occasion: ["holi", "road-trip"], mood: ["Bright", "Warm"], energy: 3, bpm: 114, duration: 63, rootHz: 98 },

  { id: "cue-12", title: "Sahyadri Drive", artist: "Tanvi Wave", language: "marathi", genre: "indie-pop", occasion: ["road-trip", "chill-evening"], mood: ["Warm", "Breezy"], energy: 3, bpm: 112, duration: 69, rootHz: 130.81 },
  { id: "cue-13", title: "Wada Aarti Drift", artist: "Tanvi Wave", language: "marathi", genre: "devotional", occasion: ["diwali", "chill-evening"], mood: ["Serene", "Warm"], energy: 1, bpm: 84, duration: 78, rootHz: 65.41 },

  { id: "cue-14", title: "Navratri Dandiya Spin", artist: "Parth Rhythm", language: "gujarati", genre: "garba", occasion: ["garba-night", "sangeet", "college-fest"], mood: ["Festive", "Driving"], energy: 5, bpm: 136, duration: 74, rootHz: 123.47 },
  { id: "cue-15", title: "Sabarmati Circle", artist: "Neha Loop", language: "gujarati", genre: "garba", occasion: ["garba-night", "diwali"], mood: ["Upbeat", "Festive"], energy: 4, bpm: 130, duration: 68, rootHz: 110 },

  { id: "cue-16", title: "Marina Breeze", artist: "Karthik Synth", language: "tamil", genre: "classical-fusion", occasion: ["chill-evening", "diwali"], mood: ["Hypnotic", "Warm"], energy: 2, bpm: 100, duration: 75, rootHz: 82.41 },
  { id: "cue-17", title: "Mylapore Dawn", artist: "Karthik Synth", language: "tamil", genre: "devotional", occasion: ["diwali", "chill-evening"], mood: ["Serene", "Soulful"], energy: 1, bpm: 80, duration: 82, rootHz: 69.3 },
  { id: "cue-18", title: "ECR Fast Lane", artist: "Ananya Drift", language: "tamil", genre: "bollywood-dance", occasion: ["college-fest", "house-party", "road-trip"], mood: ["Driving", "Upbeat"], energy: 5, bpm: 130, duration: 67, rootHz: 98 },

  { id: "cue-19", title: "Banjara Neon", artist: "Siddharth Sub", language: "telugu", genre: "bollywood-dance", occasion: ["house-party", "college-fest", "sangeet"], mood: ["Explosive", "Upbeat"], energy: 5, bpm: 129, duration: 71, rootHz: 116.54 },
  { id: "cue-20", title: "Charminar Dusk", artist: "Zoya Keys", language: "telugu", genre: "sufi", occasion: ["chill-evening", "road-trip"], mood: ["Soulful", "Chill"], energy: 2, bpm: 94, duration: 72, rootHz: 87.31 },

  { id: "cue-21", title: "Hooghly Mist", artist: "Arjun Analog", language: "bengali", genre: "indie-pop", occasion: ["chill-evening", "road-trip", "diwali"], mood: ["Warm", "Nostalgic"], energy: 2, bpm: 106, duration: 70, rootHz: 92.5 },
  { id: "cue-22", title: "Park Street 79", artist: "Arjun Analog", language: "bengali", genre: "retro", occasion: ["house-party", "diwali"], mood: ["Groovy", "Warm"], energy: 3, bpm: 116, duration: 65, rootHz: 103.83 },

  { id: "cue-23", title: "Sitar & Sub 01", artist: "Dev Modular", language: "instrumental", genre: "classical-fusion", occasion: ["chill-evening", "diwali", "garba-night"], mood: ["Hypnotic", "Warm"], energy: 3, bpm: 108, duration: 76, rootHz: 73.42 },
  { id: "cue-24", title: "Late Terraces", artist: "Kabir Beats", language: "instrumental", genre: "lofi", occasion: ["chill-evening", "road-trip", "house-party"], mood: ["Chill", "Soulful"], energy: 1, bpm: 84, duration: 79, rootHz: 65.41 },
];

function synthesizeSamples(spec, idx) {
  const totalSamples = Math.floor(spec.duration * SAMPLE_RATE);
  const buf = new Float32Array(totalSamples);
  const beatSec = 60 / spec.bpm;
  const isMellow = spec.genre === "lofi" || spec.genre === "devotional" || spec.genre === "sufi";
  const isPercussive = spec.genre === "garba" || spec.genre === "bhangra";
  const scale = [1, 1.122, 1.25, 1.498, 1.682]; // warm pentatonic intervals

  let noiseState = 2026 + idx * 131;
  const nextNoise = () => {
    noiseState = (noiseState * 1664525 + 1013904223) >>> 0;
    return (noiseState / 0xffffffff) * 2 - 1;
  };

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const beatPos = (t % beatSec) / beatSec;
    const barPos = Math.floor(t / beatSec) % 16;

    const phrase = 0.72 + 0.28 * Math.sin((2 * Math.PI * t) / (beatSec * 16));
    const fadeIn = Math.min(1, t / 1.5);
    const fadeOut = Math.min(1, (spec.duration - t) / 1.8);

    // Kick / dhol thump
    let kick = 0;
    if (!isMellow || spec.energy >= 3) {
      const subBeat = isPercussive ? (beatPos * 2) % 1 : beatPos;
      if (subBeat < 0.35) {
        const pitchEnv = 48 + (isPercussive ? 135 : 110) * Math.exp(-subBeat * 24);
        kick =
          Math.sin(2 * Math.PI * pitchEnv * (subBeat * beatSec)) *
          Math.exp(-subBeat * 13) *
          (0.24 + spec.energy * 0.05);
      }
    }

    // Bass / drone
    const noteRatio = scale[(Math.floor(barPos / 2) + idx) % scale.length];
    const bassFreq = spec.rootHz * (barPos % 4 === 2 ? 1.5 : 1);
    const bass =
      Math.sin(2 * Math.PI * bassFreq * t) * 0.24 +
      Math.sin(2 * Math.PI * bassFreq * 2 * t) * 0.07;

    // Melodic pluck / pad
    const arpFreq = spec.rootHz * 2 * noteRatio;
    const arpGate = isMellow ? 0.52 : Math.exp(-((beatPos * 2) % 1) * 4.8);
    const arp =
      Math.sin(2 * Math.PI * arpFreq * t) *
      arpGate *
      (0.11 + spec.energy * 0.024);

    // Off-beat shaker/hat
    let hat = 0;
    if (spec.energy >= 2) {
      const offbeat = ((t + beatSec * 0.5) % beatSec) / beatSec;
      if (offbeat < 0.12) {
        hat = nextNoise() * Math.exp(-offbeat * 44) * 0.1;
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
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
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

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cue01-in-"));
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
    occasion: spec.occasion,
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
  `Generated ${tracks.length} Indian-localized placeholder tracks (${(totalBytes / (1024 * 1024)).toFixed(2)} MB total)`
);
