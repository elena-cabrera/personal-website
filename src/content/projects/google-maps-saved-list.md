---
title: Google Maps saved list
note: ask your AI about the places you saved
description: "A skill that lets Claude, Cursor and other AI agents search the places you saved on Google Maps."
---

I save places on Google Maps and then never find them again. This lets Claude, Cursor or any other agent look through your list, so you can just ask "where was that place with the good tortilla?"

<figure class="figure places">
  <div class="places__card">
    <input class="places__search" type="text" placeholder="Try “tortilla”" aria-label="Search the sample list" autocomplete="off" autocapitalize="off" spellcheck="false" />
    <ul class="places__list" aria-live="polite">
      <li><span>Casa Dani</span> <span>Mercado de la Paz, Salamanca</span> <span>tortilla, go early</span></li>
      <li><span>Bodega de la Ardosa</span> <span>Calle de Colón, Malasaña</span> <span>tortilla and vermouth</span></li>
      <li><span>Sala de Despiece</span> <span>Calle de Ponzano, Chamberí</span> <span>dinner at the bar</span></li>
      <li><span>Toma Café</span> <span>Calle de la Palma, Malasaña</span> <span>coffee</span></li>
      <li><span>Casa Revuelta</span> <span>Calle de Latoneros, La Latina</span> <span>fried cod</span></li>
      <li><span>Chocolatería San Ginés</span> <span>Pasadizo de San Ginés, Sol</span> <span>churros at any hour</span></li>
    </ul>
  </div>
  <figcaption>A sample list. It searches names, addresses and your own notes, with or without accents.</figcaption>
</figure>

## How to get it

<p class="command"><code>npx skills add elena-cabrera/google-maps-saved-list</code><button type="button" data-copy>copy</button></p>

1. In Google Maps, open your list, share it with anyone who has the link, and copy that link.
2. Paste it to your agent and tell it what to call the list.
3. Ask away.

It needs Python 3, which most Macs with developer tools already have. If your app uses MCP servers instead of skills, there's one in [the repo](https://github.com/elena-cabrera/google-maps-saved-list).

Google has no official way to read saved lists, so this uses the same address its own website does. If Google changes it, this will stop working until I fix it.
