#!/usr/bin/env node
import path from "node:path";
import process from "node:process";

import {
  Input,
  Output,
  Conversion,
  ALL_FORMATS,
  FilePathSource,
  FilePathTarget,
  Mp4OutputFormat,
} from "mediabunny";

function usage() {
  console.error(
    "Usage: node compress.mjs <input-file> [output-file]\n" +
      "Defaults:\n" +
      "  video bitrate: 620 kbps\n" +
      "  audio: aac, mono, 48kHz, 96 kbps\n"
  );
}

const inputPath = process.argv[2];
if (!inputPath) {
  usage();
  process.exit(1);
}

const outputPath =
  process.argv[3] ??
  path.join(
    path.dirname(inputPath),
    `${path.basename(inputPath, path.extname(inputPath))}.compressed.mp4`
  );

// Defaults requested
const VIDEO_BITRATE_BPS = 620_000; // 620 kbps
const AUDIO_BITRATE_BPS = 96_000;  // "normal" mono bitrate
const AUDIO_SAMPLE_RATE = 48_000;
const AUDIO_CHANNELS = 1;

const input = new Input({
  formats: ALL_FORMATS,
  source: new FilePathSource(inputPath),
});

const output = new Output({
  format: new Mp4OutputFormat(),
  target: new FilePathTarget(outputPath),
});

try {
  const conversion = await Conversion.init({
    input,
    output,
    video: {
      // For MP4, AVC ("H.264") is the safest default when available
      codec: "avc",
      bitrate: VIDEO_BITRATE_BPS,
    },
    audio: {
      codec: "aac",
      bitrate: AUDIO_BITRATE_BPS,
      numberOfChannels: AUDIO_CHANNELS,
      sampleRate: AUDIO_SAMPLE_RATE,
    },
  });

  if (!conversion.isValid) {
    console.error("Conversion is not valid. Discarded tracks:");
    console.error(conversion.discardedTracks);
    process.exitCode = 2;
  } else {
    await conversion.execute();
    console.log(`Wrote: ${outputPath}`);
  }
} catch (err) {
  console.error("Compression failed:");
  console.error(err);
  process.exitCode = 3;
} finally {
  // Important for FilePathSource: frees the internal file handle :contentReference[oaicite:5]{index=5}
  input.dispose();
}

