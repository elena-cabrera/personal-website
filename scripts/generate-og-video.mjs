/**
 * Render the OG unfurl card to a looping MP4 + static fallback image.
 *
 * Captures deterministic HTML/CSS frames via Playwright, then encodes with ffmpeg
 * (H.264 yuv420p +faststart, no audio). Also writes poster frames and a preview GIF
 * under /opt/cursor/artifacts when that directory exists.
 *
 * Usage:
 *   node scripts/generate-og-video.mjs
 */
import { chromium } from 'playwright';
import { mkdir, copyFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = require('sharp');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CARD_HTML = path.join(__dirname, 'og', 'og-card.html');
const PROFILE_SRC = path.join(ROOT, 'public', 'assets', 'images', 'profile', 'me.jpg');
const PROFILE_DST = path.join(__dirname, 'og', 'me.jpg');
const OUT_DIR = path.join(ROOT, 'public', 'og');
const FRAMES_DIR = path.join(__dirname, 'og', '.frames');
const ARTIFACTS_DIR = '/opt/cursor/artifacts';

const WIDTH = 1200;
const HEIGHT = 630;
const FPS = 30;
const DURATION_SEC = 7;
const FRAME_COUNT = FPS * DURATION_SEC;

/**
 * Run a shell command and reject on non-zero exit.
 *
 * Args:
 * - command (string): Executable name.
 * - args (string[]): CLI arguments.
 *
 * Returns:
 * - Promise<void>: Resolves when the process exits successfully.
 */
function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit' });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with code ${code}`));
    });
  });
}

/**
 * Whether a path exists on disk.
 *
 * Args:
 * - filePath (string): Absolute path.
 *
 * Returns:
 * - Promise<boolean>: True when the path is readable.
 */
async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Ensure the profile photo is available next to the OG HTML card.
 *
 * Args:
 * - none
 *
 * Returns:
 * - Promise<void>
 */
async function syncProfilePhoto() {
  await mkdir(path.dirname(PROFILE_DST), { recursive: true });
  await copyFile(PROFILE_SRC, PROFILE_DST);
}

/**
 * Capture every frame of one seamless loop from the animated OG card.
 *
 * Args:
 * - none
 *
 * Returns:
 * - Promise<{posterPath: string}>: Path to the mid-loop poster PNG.
 */
async function captureFrames() {
  await mkdir(FRAMES_DIR, { recursive: true });
  await mkdir(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: ['--font-render-hinting=none', '--disable-lcd-text'],
  });

  try {
    const page = await browser.newPage({
      viewport: { width: WIDTH, height: HEIGHT },
      deviceScaleFactor: 1,
    });

    const fileUrl = `file://${CARD_HTML}`;
    await page.goto(fileUrl, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      await document.fonts.ready;
      const img = document.querySelector('.photo');
      if (img && !img.complete) {
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });
      }
    });

    // Warm first paint so layout/fonts settle before the timed capture.
    await page.evaluate((t) => window.__setProgress(t), 0);
    await page.waitForTimeout(80);

    let posterPath = path.join(FRAMES_DIR, 'frame-0000.png');

    for (let i = 0; i < FRAME_COUNT; i++) {
      const t = i / FRAME_COUNT;
      await page.evaluate((progress) => window.__setProgress(progress), t);
      const framePath = path.join(
        FRAMES_DIR,
        `frame-${String(i).padStart(4, '0')}.png`
      );
      await page.screenshot({
        path: framePath,
        type: 'png',
        clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT },
      });
      if (i === Math.floor(FRAME_COUNT * 0.18)) {
        posterPath = framePath;
      }
      if (i % 30 === 0) {
        process.stdout.write(`captured frame ${i}/${FRAME_COUNT}\n`);
      }
    }

    return { posterPath };
  } finally {
    await browser.close();
  }
}

/**
 * Encode PNG frames into an H.264 MP4 suitable for OG video unfurls.
 *
 * Args:
 * - none
 *
 * Returns:
 * - Promise<string>: Absolute path to the written MP4.
 */
async function encodeMp4() {
  const outMp4 = path.join(OUT_DIR, 'og-video.mp4');
  await run('ffmpeg', [
    '-y',
    '-framerate',
    String(FPS),
    '-i',
    path.join(FRAMES_DIR, 'frame-%04d.png'),
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-profile:v',
    'high',
    '-level',
    '4.0',
    '-crf',
    '20',
    '-preset',
    'slow',
    '-movflags',
    '+faststart',
    '-an',
    outMp4,
  ]);
  return outMp4;
}

/**
 * Write the static og:image fallback (JPEG) from a poster frame.
 *
 * Args:
 * - posterPath (string): Source PNG frame.
 *
 * Returns:
 * - Promise<string>: Absolute path to og-image.jpg.
 */
async function writeStaticImage(posterPath) {
  const outJpg = path.join(OUT_DIR, 'og-image.jpg');
  await sharp(posterPath)
    .jpeg({ quality: 90, mozjpeg: true })
    .toFile(outJpg);
  return outJpg;
}

/**
 * Save walkthrough artifacts: poster PNG/JPG and a compact looping GIF.
 *
 * Args:
 * - posterPath (string): Mid-loop PNG frame.
 * - mp4Path (string): Encoded OG MP4.
 *
 * Returns:
 * - Promise<void>
 */
async function writeArtifacts(posterPath, mp4Path) {
  if (!(await exists(ARTIFACTS_DIR))) return;

  const posterPng = path.join(ARTIFACTS_DIR, 'og-poster.png');
  const posterJpg = path.join(ARTIFACTS_DIR, 'og-poster.jpg');
  const previewGif = path.join(ARTIFACTS_DIR, 'og-preview.gif');
  const prGif = path.join(OUT_DIR, 'og-preview.gif');

  await copyFile(posterPath, posterPng);
  await sharp(posterPath)
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(posterJpg);

  // Compact palette GIF for the PR description (half resolution keeps size small).
  await run('ffmpeg', [
    '-y',
    '-i',
    mp4Path,
    '-vf',
    'fps=10,scale=600:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=64[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3',
    '-loop',
    '0',
    previewGif,
  ]);
  await copyFile(previewGif, prGif);

  // Also keep a copy of the MP4 under artifacts for the handoff.
  await copyFile(mp4Path, path.join(ARTIFACTS_DIR, 'og-video.mp4'));
  await copyFile(path.join(OUT_DIR, 'og-image.jpg'), path.join(ARTIFACTS_DIR, 'og-image.jpg'));
}

/**
 * Entry point: sync assets, capture frames, encode video/image, write artifacts.
 *
 * Args:
 * - none
 *
 * Returns:
 * - Promise<void>
 */
async function main() {
  await syncProfilePhoto();
  const { posterPath } = await captureFrames();
  const mp4Path = await encodeMp4();
  const jpgPath = await writeStaticImage(posterPath);
  await writeArtifacts(posterPath, mp4Path);

  process.stdout.write(`\nWrote ${mp4Path}\n`);
  process.stdout.write(`Wrote ${jpgPath}\n`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
