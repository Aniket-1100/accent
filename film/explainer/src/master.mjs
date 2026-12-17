// Masters the soundtrack and muxes it into the rendered video, then re-measures the ENCODED file.
//   node src/master.mjs square|vertical
// in:  out/raw-<fmt>.mp4 (HyperFrames render), assets/audio/mix-<fmt>.wav (src/audio.py)
// out: out/simran-explainer-<size>.mp4 (H.264 copied, AAC 192 kbps, faststart) + out/loudness-<fmt>.json
// Targets: -14 LUFS integrated (±0.5), true peak <= -2 dBTP, measured on the encoded AAC (ffmpeg ebur128).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fmt = process.argv[2] || 'square';
const size = { square: '1080x1080', vertical: '1080x1920' }[fmt];
const ff = process.env.FFMPEG || 'ffmpeg';
const p = f => path.join(root, f);
const raw = p(`out/raw-${fmt}.mp4`), mix = p(`assets/audio/mix-${fmt}.wav`), master = p(`out/master-${fmt}.wav`), final = p(`out/simran-explainer-${size}.mp4`);
// ffmpeg prints its measurements on stderr: return both streams
const runErr = args => { const r = spawnSync(ff, ['-hide_banner', '-nostats', ...args], { encoding: 'utf8' }); return (r.stdout || '') + (r.stderr || ''); };

const loudnormJson = txt => JSON.parse(txt.slice(txt.lastIndexOf('{'), txt.lastIndexOf('}') + 1));
const measureEncoded = file => {
  const t = runErr(['-i', file, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const sum = t.slice(t.lastIndexOf('Summary:'));
  const I = parseFloat(/I:\s+(-?[\d.]+) LUFS/.exec(sum)[1]);
  const TP = parseFloat(/Peak:\s+(-?[\d.]+) dBFS/.exec(sum)[1]);
  const ln = loudnormJson(runErr(['-i', file, '-map', '0:a:0', '-af', 'loudnorm=I=-14:TP=-2:LRA=11:print_format=json', '-f', 'null', '-']));
  return { I, TP, loudnorm_I: +ln.input_i, loudnorm_TP: +ln.input_tp, LRA: +ln.input_lra };
};

// One fixed gain only: two-pass loudnorm in LINEAR mode (src/audio.py gives the mix enough headroom: true peak - LUFS <= 11 dB).
// The run stops with an error if ffmpeg falls back to dynamic mode. If the encoded file lands off -14 LUFS, the same
// fixed gain is trimmed (volume) and the file re-encoded: still one constant gain over the whole film.
let trimDb = 0, result = null, log = [];
for (let pass = 1; pass <= 4; pass++) {
  const m = loudnormJson(runErr(['-i', mix, '-af', 'loudnorm=I=-14:TP=-2:LRA=20:print_format=json', '-f', 'null', '-']));
  const af = `loudnorm=I=-14:TP=-2:LRA=20:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=json,volume=${trimDb.toFixed(2)}dB`;
  const second = loudnormJson(runErr(['-y', '-i', mix, '-af', af, '-ar', '48000', '-c:a', 'pcm_s24le', master]));
  if (second.normalization_type !== 'linear') { console.error(`loudnorm fell back to ${second.normalization_type}: the mix needs more headroom (input TP ${m.input_tp}, I ${m.input_i})`); process.exit(1); }
  runErr(['-y', '-i', raw, '-i', master, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', '15', '-movflags', '+faststart', final]);
  result = measureEncoded(final);
  const fixedGain = (-14 - +m.input_i) + trimDb;
  log.push({ pass, normalization: second.normalization_type, premaster: { I: +m.input_i, TP: +m.input_tp }, fixed_gain_db: +fixedGain.toFixed(2), encoded: result });
  console.log(`pass ${pass}: loudnorm ${second.normalization_type}, fixed gain ${fixedGain.toFixed(2)} dB -> encoded I ${result.I} LUFS, TP ${result.TP} dBTP`);
  if (Math.abs(result.I + 14) <= 0.2 && result.TP <= -2.0) break;
  if (result.TP > -2.0 && Math.abs(result.I + 14) <= 0.2) { console.error('true peak above -2 dBTP after a linear gain: give the mix more headroom'); process.exit(1); }
  trimDb += -14 - result.I;
}
fs.writeFileSync(p(`out/loudness-${fmt}.json`), JSON.stringify({ file: path.basename(final), target: { I: -14, TP: -2 }, final: result, passes: log }, null, 1));
console.log('final', path.basename(final), JSON.stringify(result));
