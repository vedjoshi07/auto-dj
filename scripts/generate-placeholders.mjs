import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SAMPLE_RATE = 22050;
const PEAKS_COUNT = 96;

// 30 original Indian-themed synthesized placeholder stems:
// Exactly 3 per language (10 languages) and 3 per genre (10 genres), covering all 8 occasions and 6 moods.
// All track titles and artist names are fictional placeholders for testing only.
const TRACK_SPECS = [
  // Hindi (3)
  { id: "mehfil-01", title: "Mehendi Night", artist: "Aarav Kapoor", language: "hindi", genre: "bollywood-dance", occasion: ["sangeet", "house-party", "college-fest"], mood: ["masti", "josh"], energy: 4, bpm: 124, duration: 66, rootHz: 110 },
  { id: "mehfil-02", title: "Chai Aur Chandni", artist: "Meera Sen", language: "hindi", genre: "sufi", occasion: ["chill-evening", "diwali", "road-trip"], mood: ["romantic", "emotional"], energy: 2, bpm: 88, duration: 72, rootHz: 87.31 },
  { id: "mehfil-03", title: "Purani Reel 78", artist: "Rohan Kulkarni", language: "hindi", genre: "retro", occasion: ["house-party", "diwali", "road-trip"], mood: ["nostalgic", "romantic"], energy: 3, bpm: 116, duration: 64, rootHz: 98 },

  // Punjabi (3)
  { id: "mehfil-04", title: "Punjabi Pulse", artist: "Harpreet Sandhu", language: "punjabi", genre: "bhangra", occasion: ["sangeet", "holi", "college-fest"], mood: ["josh", "masti"], energy: 5, bpm: 196, duration: 68, rootHz: 123.47 },
  { id: "mehfil-05", title: "Dhol Sunrise", artist: "Kabir Gill", language: "punjabi", genre: "bhangra", occasion: ["sangeet", "house-party", "holi"], mood: ["masti", "josh"], energy: 4, bpm: 106, duration: 66, rootHz: 116.54 },
  { id: "mehfil-06", title: "Mohali Bars", artist: "Simran Grewal", language: "punjabi", genre: "desi-hip-hop", occasion: ["road-trip", "house-party", "college-fest"], mood: ["josh", "masti"], energy: 4, bpm: 98, duration: 64, rootHz: 82.41 },

  // Haryanvi (3)
  { id: "mehfil-07", title: "Rohtak Bassline", artist: "Vikas Hooda", language: "haryanvi", genre: "desi-hip-hop", occasion: ["road-trip", "college-fest", "house-party"], mood: ["josh", "masti"], energy: 5, bpm: 102, duration: 63, rootHz: 77.78 },
  { id: "mehfil-08", title: "Khet Mein Dholak", artist: "Vikas Hooda", language: "haryanvi", genre: "bhangra", occasion: ["holi", "sangeet", "house-party"], mood: ["masti", "josh"], energy: 5, bpm: 202, duration: 67, rootHz: 103.83 },
  { id: "mehfil-09", title: "Bhiwani Breeze", artist: "Ankit Ahlawat", language: "haryanvi", genre: "indie-pop", occasion: ["road-trip", "chill-evening"], mood: ["chill", "nostalgic"], energy: 3, bpm: 108, duration: 65, rootHz: 92.5 },

  // Bhojpuri (3)
  { id: "mehfil-10", title: "Sangeet Sparkle", artist: "Prakash Tiwari", language: "bhojpuri", genre: "bollywood-dance", occasion: ["sangeet", "holi", "house-party"], mood: ["masti", "josh"], energy: 4, bpm: 126, duration: 66, rootHz: 110 },
  { id: "mehfil-11", title: "Ghat Ki Shaam", artist: "Nidhi Verma", language: "bhojpuri", genre: "devotional", occasion: ["diwali", "chill-evening"], mood: ["emotional", "chill"], energy: 1, bpm: 80, duration: 74, rootHz: 65.41 },
  { id: "mehfil-12", title: "Phagun Rang", artist: "Prakash Tiwari", language: "bhojpuri", genre: "retro", occasion: ["holi", "sangeet", "house-party"], mood: ["nostalgic", "masti"], energy: 3, bpm: 114, duration: 65, rootHz: 98 },

  // Marathi (3)
  { id: "mehfil-13", title: "Sahyadri Sunset", artist: "Tanvi Deshmukh", language: "marathi", genre: "indie-pop", occasion: ["road-trip", "chill-evening"], mood: ["romantic", "chill"], energy: 3, bpm: 104, duration: 68, rootHz: 130.81 },
  { id: "mehfil-14", title: "Wada Aarti Echo", artist: "Rohan Kulkarni", language: "marathi", genre: "devotional", occasion: ["diwali", "chill-evening"], mood: ["emotional", "chill"], energy: 1, bpm: 82, duration: 75, rootHz: 69.3 },
  { id: "mehfil-15", title: "Pune Chowk Jam", artist: "Tanvi Deshmukh", language: "marathi", genre: "desi-hip-hop", occasion: ["college-fest", "house-party", "road-trip"], mood: ["josh", "masti"], energy: 4, bpm: 96, duration: 63, rootHz: 87.31 },

  // Gujarati (3)
  { id: "mehfil-16", title: "Garba Groove 01", artist: "Devansh Patel", language: "gujarati", genre: "garba", occasion: ["garba-night", "sangeet", "college-fest"], mood: ["masti", "josh"], energy: 5, bpm: 136, duration: 70, rootHz: 123.47 },
  { id: "mehfil-17", title: "Dandiya Taal", artist: "Kajal Mehta", language: "gujarati", genre: "garba", occasion: ["garba-night", "diwali", "sangeet"], mood: ["masti", "josh"], energy: 4, bpm: 128, duration: 67, rootHz: 110 },
  { id: "mehfil-18", title: "Navratri Midnight", artist: "Devansh Patel", language: "gujarati", genre: "garba", occasion: ["garba-night", "holi"], mood: ["josh", "nostalgic"], energy: 5, bpm: 132, duration: 69, rootHz: 116.54 },

  // Tamil (3)
  { id: "mehfil-19", title: "Marina Twilight", artist: "Ananya Iyer", language: "tamil", genre: "classical-fusion", occasion: ["chill-evening", "diwali"], mood: ["emotional", "chill"], energy: 2, bpm: 98, duration: 72, rootHz: 82.41 },
  { id: "mehfil-20", title: "Mylapore Bell", artist: "Karthik Subramanian", language: "tamil", genre: "devotional", occasion: ["diwali", "chill-evening"], mood: ["emotional", "romantic"], energy: 1, bpm: 78, duration: 76, rootHz: 65.41 },
  { id: "mehfil-21", title: "Adyar Beatbox", artist: "Ananya Iyer", language: "tamil", genre: "bollywood-dance", occasion: ["college-fest", "house-party", "road-trip"], mood: ["josh", "masti"], energy: 5, bpm: 122, duration: 65, rootHz: 98 },

  // Telugu (3)
  { id: "mehfil-22", title: "Banjara Lights", artist: "Nandini Rao", language: "telugu", genre: "indie-pop", occasion: ["house-party", "road-trip", "college-fest"], mood: ["romantic", "masti"], energy: 3, bpm: 112, duration: 67, rootHz: 103.83 },
  { id: "mehfil-23", title: "Charminar Sufi", artist: "Zoya Siddiqui", language: "telugu", genre: "sufi", occasion: ["chill-evening", "diwali"], mood: ["emotional", "romantic"], energy: 2, bpm: 92, duration: 71, rootHz: 87.31 },
  { id: "mehfil-24", title: "Golconda Tape", artist: "Nandini Rao", language: "telugu", genre: "lofi", occasion: ["chill-evening", "road-trip"], mood: ["chill", "nostalgic"], energy: 1, bpm: 76, duration: 74, rootHz: 73.42 },

  // Bengali (3)
  { id: "mehfil-25", title: "Hooghly Rain", artist: "Meera Sen", language: "bengali", genre: "lofi", occasion: ["chill-evening", "road-trip"], mood: ["chill", "nostalgic"], energy: 1, bpm: 80, duration: 73, rootHz: 77.78 },
  { id: "mehfil-26", title: "Park Street 1979", artist: "Arjun Chatterjee", language: "bengali", genre: "retro", occasion: ["house-party", "diwali"], mood: ["nostalgic", "romantic"], energy: 3, bpm: 118, duration: 64, rootHz: 103.83 },
  { id: "mehfil-27", title: "Baul Caravan", artist: "Arjun Chatterjee", language: "bengali", genre: "sufi", occasion: ["chill-evening", "diwali", "road-trip"], mood: ["emotional", "chill"], energy: 2, bpm: 94, duration: 70, rootHz: 92.5 },

  // Instrumental (3)
  { id: "mehfil-28", title: "Monsoon Tabla 01", artist: "Pranav Joshi", language: "instrumental", genre: "classical-fusion", occasion: ["chill-evening", "diwali", "garba-night"], mood: ["emotional", "chill"], energy: 2, bpm: 104, duration: 72, rootHz: 73.42 },
  { id: "mehfil-29", title: "Jaipur Rooftop Lo-Fi", artist: "Kabir Gill", language: "instrumental", genre: "lofi", occasion: ["chill-evening", "road-trip", "house-party"], mood: ["chill", "romantic"], energy: 1, bpm: 84, duration: 76, rootHz: 65.41 },
  { id: "mehfil-30", title: "Raag Yaman Sub", artist: "Pranav Joshi", language: "instrumental", genre: "classical-fusion", occasion: ["diwali", "chill-evening", "sangeet"], mood: ["romantic", "nostalgic"], energy: 3, bpm: 110, duration: 70, rootHz: 82.41 },
];

function synthesizeIndianGroove(spec, idx) {
  const totalSamples = Math.floor(spec.duration * SAMPLE_RATE);
  const buf = new Float32Array(totalSamples);
  const beatSec = 60 / spec.bpm;
  const isBhangra = spec.genre === "bhangra";
  const isGarba = spec.genre === "garba";
  const isTablaMode = spec.genre === "classical-fusion" || spec.genre === "sufi" || spec.genre === "devotional";
  const isLofi = spec.genre === "lofi";

  // Raag-inspired warm scale ratios (Bhairav / Yaman / Khamaj feel)
  const scale = isTablaMode
    ? [1, 1.067, 1.25, 1.498, 1.6]
    : [1, 1.122, 1.25, 1.498, 1.682];

  let noiseState = 4096 + idx * 173;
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

    // 1. Dhol / Dholak / Tabla bayan low drum hit
    let lowDrum = 0;
    if (!isLofi || spec.energy >= 2) {
      // Bhangra chaal / Garba 3-feel / Bolly 4-on-floor
      const stepPhase = isBhangra
        ? (beatPos * (spec.bpm > 150 ? 1 : 2)) % 1
        : isGarba
          ? (beatPos * 1.5) % 1
          : beatPos;

      if (stepPhase < 0.32) {
        const startHz = isTablaMode ? 105 : 148;
        const endHz = isTablaMode ? 62 : 52;
        const f = endHz + (startHz - endHz) * Math.exp(-stepPhase * 18);
        const thump = Math.sin(2 * Math.PI * f * (stepPhase * beatSec));
        const overtone = Math.sin(2 * Math.PI * f * 1.58 * (stepPhase * beatSec)) * 0.25;
        lowDrum = (thump + overtone) * Math.exp(-stepPhase * 11) * (0.22 + spec.energy * 0.05);
      }
    }

    // 2. Tabla dayan / dholak chaanti crisp wooden rim hit on syncopations
    let highDrum = 0;
    if (isBhangra || isGarba || isTablaMode || spec.genre === "bollywood-dance") {
      const offPhase = ((t + beatSec * 0.5) % beatSec) / beatSec;
      if (offPhase < 0.16) {
        const ringHz = isTablaMode ? 440 : 340;
        const slap =
          Math.sin(2 * Math.PI * ringHz * (offPhase * beatSec)) * 0.7 +
          nextNoise() * 0.3;
        highDrum = slap * Math.exp(-offPhase * 28) * 0.15;
      }
    }

    // 3. Tanpura / warm sub drone + melodic motif
    const noteRatio = scale[(Math.floor(barPos / 2) + idx) % scale.length];
    const drone =
      Math.sin(2 * Math.PI * spec.rootHz * t) * 0.2 +
      Math.sin(2 * Math.PI * spec.rootHz * 1.5 * t) * 0.09;

    const melodyFreq = spec.rootHz * 2 * noteRatio;
    const gate = isLofi || isTablaMode ? 0.55 : Math.exp(-((beatPos * 2) % 1) * 4.5);
    const melody =
      Math.sin(2 * Math.PI * melodyFreq * t) *
      gate *
      (0.11 + spec.energy * 0.022);

    // 4. Subtle ghungroo / shaker high texture
    let shaker = 0;
    if (spec.energy >= 2) {
      const qPhase = (beatPos * 4) % 1;
      if (qPhase < 0.1) {
        shaker = nextNoise() * Math.exp(-qPhase * 42) * 0.07;
      }
    }

    const mixed = (lowDrum + highDrum + drone + melody + shaker) * phrase * fadeIn * fadeOut;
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

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mehfil-"));
const tracks = [];

for (let i = 0; i < TRACK_SPECS.length; i++) {
  const spec = TRACK_SPECS[i];
  const samples = synthesizeIndianGroove(spec, i);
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
  `Generated ${tracks.length} Mehfil placeholder tracks (${(totalBytes / (1024 * 1024)).toFixed(2)} MB total)`
);
