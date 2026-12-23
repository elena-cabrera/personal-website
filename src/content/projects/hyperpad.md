---
title: Hyperpad
note: volume and brightness on the edges of your trackpad
description: "A small Mac app that turns the edges and corners of your trackpad into controls for volume, brightness, desktops and music."
download:
  file: Hyperpad.dmg
  size: 1.7 MB
  macos: 15
---

The edges of your trackpad don't do much. With Hyperpad, slide a finger up the right one for volume, the left one for brightness, or along the top to switch desktops.

<figure class="figure hyperpad" data-playing="false" style="--volume: 0.5; --brightness: 0.9; --desktop: 0">
  <div class="hyperpad__pad">
    <div class="hyperpad__zone hyperpad__zone--brightness" role="slider" tabindex="0" data-zone="brightness" aria-orientation="vertical" aria-label="Brightness" aria-valuemin="0" aria-valuemax="100" aria-valuenow="90">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400" /></svg>
    </div>
    <div class="hyperpad__zone hyperpad__zone--desktop" role="slider" tabindex="0" data-zone="desktop" aria-label="Desktop" aria-valuemin="1" aria-valuemax="3" aria-valuenow="1">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3zM9 5v14M15 5v14" /></svg>
    </div>
    <button class="hyperpad__zone hyperpad__zone--play" type="button" data-zone="play" aria-label="Play or pause, double-tap" aria-pressed="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6v12l9-6zM17 6v12M21 6v12" /></svg>
    </button>
    <div class="hyperpad__zone hyperpad__zone--volume" role="slider" tabindex="0" data-zone="volume" aria-orientation="vertical" aria-label="Volume" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" /></svg>
    </div>
    <div class="hyperpad__screen" aria-hidden="true">
      <div class="hyperpad__desktops"><span></span><span></span><span></span></div>
      <div class="hyperpad__music"><i></i><i></i><i></i><i></i></div>
      <div class="hyperpad__hud"><i></i></div>
    </div>
  </div>
  <figcaption>Slide along the edges, and double-tap the top right corner to play.</figcaption>
</figure>

You can change what every edge and corner does, and give each app its own layout. It works with the built-in trackpad and with Magic Trackpads.

It doesn't need any permission for volume, brightness or music. Switching desktops and keyboard shortcuts need Accessibility access.

Apple has no official way to read the trackpad like this, so a macOS update could break it. If that happens, Hyperpad turns itself off and tells you.
