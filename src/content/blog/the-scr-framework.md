---
title: The SCR framework
note: how McKinsey structures a pitch
date: 2025-10-22
category: Product Management
thumbnail: /assets/images/blog/wave.jpg
description: "A methodology that McKinsey uses to structure business pitches. The letters S-C-R stand for Situation-Complication-Resolution."
---

The SCR framework is a methodology that McKinsey uses to structure business pitches. The letters S-C-R stand for Situation-Complication-Resolution, which are the three steps this framework follows.

The idea for the SCR framework comes from the classic storytelling arc of:

- **Exposition**: letting you meet the main characters and what their problems are.
- **Climax**: the action rises to a point where the situation starts exploding.
- **Resolution**: the characters find a way to solve the problem and everyone is happy and the story ends.

<figure class="figure arc" data-stage="exposition">
  <div class="figure__plot">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 80 L26 80 L60 12 L72 62 L100 62"></path>
      <path class="figure__ink" d="M0 80 L26 80 L60 12 L72 62 L100 62"></path>
    </svg>
    <span class="arc__label arc__label--exposition">Exposition</span>
    <span class="arc__label arc__label--rising">Rising action</span>
    <span class="arc__label arc__label--climax">Climax</span>
    <span class="arc__label arc__label--falling">Falling action</span>
    <span class="arc__label arc__label--resolution">Resolution</span>
    <span class="figure__dot"></span>
    <input class="figure__range" type="range" min="0" max="100" step="0.1" value="0" autocomplete="off" aria-label="Move through the story" />
  </div>
</figure>

Similarly, SCR uses a three-part structure to build a narrative:

- **Situation:** description of the current situation the business is in.
- **Complication:** why the situation requires action. What is the problem (or opportunity)?
- **Resolution:** how can we resolve this situation or benefit from it?

<figure class="figure scr">
  <div class="figure__plot">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 80 L26 80 L60 12 L72 62 L100 62"></path>
      <path class="figure__ink" d="M0 80 L26 80 L60 12 L72 62 L100 62"></path>
    </svg>
  </div>
  <fieldset class="figure__stages" aria-label="Stage">
    <label><input type="radio" name="scr" value="situation" autocomplete="off" checked />Situation</label>
    <label><input type="radio" name="scr" value="complication" autocomplete="off" />Complication</label>
    <label><input type="radio" name="scr" value="resolution" autocomplete="off" />Resolution</label>
  </fieldset>
  <figcaption class="scr__lines" aria-live="polite">
    <span>Onboarding takes new users 45 minutes.</span>
    <span>So 25% of them drop off.</span>
    <span>Let's make it one form, under 15 minutes.</span>
  </figcaption>
</figure>

This framework can also be applied to Product Management, to describe a pain that clients have or a situation that could be improved in the product and how to solve it.

An example:

- **Situation**: Our SaaS onboarding process for new users requires filling out 15 separate forms across 3 different screens, leading to an average onboarding time of 45 minutes.
- **Complication**: This lengthy and fragmented flow causes a 25% drop-off rate during onboarding, resulting in lost potential customers and increased support requests.
- **Resolution**: Redesign the onboarding flow to consolidate forms into a single, progressive interface with inline validation, targeting to reduce onboarding time to under 15 minutes and cut drop-off rates by half within the next quarter.

I like using this structure for defining tasks in product-driven teams because it focuses on providing context, not instructions. By clearly laying out the situation and the problem, it lets developers and designers bring their own creative solutions rather than following a prescribed step-by-step path.
