---
title: Mirror
note: check your face in the menu bar before a call
description: "A tiny Mac app that puts a mirror in your menu bar. Click it before a call, check your face, click anywhere to close it."
download:
  file: Mirror.dmg
  size: 0.5 MB
  macos: 14
---

A mirror in your menu bar. Click it before a call, check there's nothing in your teeth, and click anywhere to close it.

<figure class="figure mirror" data-state="closed">
  <div class="mirror__screen">
    <div class="mirror__bar">
      <span class="note" data-write aria-hidden="true"><span class="wipe">try it</span></span>
      <button class="mirror__icon" type="button" aria-label="Open the mirror" aria-expanded="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6.6 8.6 8M12 18v4m3-14.5L9.5 13M7 22h10" /><circle cx="12" cy="10" r="8" /></svg>
      </button>
      <time class="mirror__clock"></time>
    </div>
    <div class="mirror__popover">
      <video muted playsinline></video>
      <p role="status"></p>
    </div>
  </div>
  <figcaption>It uses your camera, and nothing leaves your browser.</figcaption>
</figure>

The camera is only on while the mirror is open. Press space and it copies a photo of you, ready to paste.
