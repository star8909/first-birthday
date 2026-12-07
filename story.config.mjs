// Art direction and generation settings for Haon's first-birthday (dol)
// invitation.
//
// The invitation opens with one continuous film: each clip runs from one still
// to the next (Muse Video, guided by both stills), so consecutive clips meet
// on nearly the same image and the scroll does not visibly cut. Clip ids must match the
// `data-clip` attributes in index.html. A mobile invitation is read on a
// phone, so the film is rendered in portrait only; wider screens show it in a
// phone-width column.

// Appended to every still prompt so all stills share one look.
export const style =
  'cinematic fine-art family photography, photorealistic, soft warm morning light, gentle film ' +
  'grain, cream, blush pink and pale butter-yellow palette with touches of traditional Korean ' +
  'saekdong colours, shallow depth of field, tender and joyful, ' +
  'no text, no lettering, no logo, no watermark';

// Added to every still that is painted from earlier stills, so the camera and
// light stay locked while the subject changes.
export const continuity =
  'Keep the exact camera angle, lens, framing, lighting, colour palette and photographic style ' +
  'of the reference photo; change only what is described:';

export const formats = {
  portrait: {
    composition:
      'tall vertical 9:16 composition, the subject centred in the lower two thirds of the frame, ' +
      'calm uncluttered space in the top third',
    imageRatio: '9:16',
    videoRatio: '9:16',
    // Muse Video renders 720p only, so frames are not upscaled past it.
    frameWidth: 720,
  },
};

export const sourceFormat = 'portrait';

// Key moments of the film, in order. `from` lists earlier stills used as
// references (the first one sets camera and light).
export const stills = [
  {
    id: 'sealed',
    prompt:
      'Top-down view of a closed square cream cotton-paper invitation envelope with a soft ' +
      'blind-embossed pattern of tiny clouds, its pointed flap sealed with a round blush-pink wax ' +
      'seal pressed with a small star, a tiny pair of embroidered silk baby shoes beside it, ' +
      'lying on soft cream linen, warm light raking across the paper texture, the envelope ' +
      'filling most of the frame.',
  },
  {
    id: 'opened',
    from: ['sealed'],
    prompt:
      'The wax seal has split and the envelope flap is now folded open, revealing a thick cream ' +
      'invitation card inside with a soft warm glow spilling out from within the envelope.',
  },
  {
    // The joint between the envelope and the party: both clips meet on a
    // frame of plain light, so the scene changes under it instead of cutting.
    id: 'glow',
    from: ['opened'],
    prompt:
      'The warm light from inside the envelope has bloomed to fill the entire frame: an almost ' +
      'pure soft cream-gold glow, the envelope and paper barely visible as the faintest outline ' +
      'beneath the light.',
  },
  {
    id: 'table',
    prompt:
      'A one-year-old Korean toddler in a colourful saekdong striped hanbok jacket and a small ' +
      'embroidered hat, seen from behind, sitting on a silk cushion in front of a traditional ' +
      'Korean first-birthday dol table: stacked rainbow rice cakes, a tower of fruit, a bowl of ' +
      'white thread and a folding screen painted with flowers, sunlight from a window, the ' +
      "toddler's face not visible.",
  },
  {
    id: 'doljabi',
    from: ['table'],
    prompt:
      "Closer now: the toddler's tiny hand reaches out over a silk cloth laid with the doljabi " +
      'objects, a skein of white thread, a pencil, a gold coin and a small wooden stethoscope, ' +
      'the hand about to pick one, the face still not visible.',
  },
];

// Each clip animates from one still to the next. A clip that starts where an
// earlier clip ends is animated from that clip's actual last frame, so the
// film never jumps; its `to` still guides where the motion lands.
export const clips = [
  {
    id: 'opening',
    from: 'sealed',
    to: 'opened',
    motion:
      'The wax seal cracks gently and the envelope flap slowly lifts open on its own, a warm ' +
      'light glowing out from inside.',
  },
  {
    id: 'glowing',
    from: 'opened',
    to: 'glow',
    motion:
      'The camera slowly pushes in toward the open envelope as the warm light inside swells and ' +
      'brightens until the soft glow fills the whole frame.',
  },
  {
    id: 'arriving',
    from: 'glow',
    to: 'table',
    motion:
      'The bright glow slowly softens and clears like morning haze, gradually revealing the ' +
      'toddler in a hanbok sitting before the colourful first-birthday table; one continuous ' +
      'dissolve with no cut.',
  },
  {
    id: 'doljabi',
    from: 'table',
    to: 'doljabi',
    motion:
      'The camera glides slowly closer over the toddler\'s shoulder as a tiny hand reaches out ' +
      'toward the objects laid on the silk cloth.',
  },
];

const DETAIL_SHOT =
  'cinematic fine-art family photography, photorealistic, soft warm morning light, gentle film ' +
  'grain, cream, blush pink and pale butter-yellow palette, shallow depth of field, no text, ' +
  'no watermark.';

// Single images used as page decoration (not part of the film), written to
// src/assets/<id>.webp.
export const extras = [
  {
    id: 'venue',
    ratio: '3:2',
    width: 1200,
    prompt:
      'A bright private dining hall of a garden restaurant prepared for a Korean first-birthday ' +
      'party: round tables with cream linen and small vases of pink flowers, a low traditional ' +
      'dol table with rainbow rice cakes at the front, tall windows onto a green garden, no ' +
      `people, ${DETAIL_SHOT}`,
  },
  {
    id: 'gallery-shoes',
    ratio: '2:3',
    width: 900,
    prompt:
      'Close-up of a tiny pair of embroidered silk baby shoes and a small colourful silk luck ' +
      `pouch (bokjumeoni) resting on a folded saekdong striped hanbok, ${DETAIL_SHOT}`,
  },
  {
    id: 'gallery-hands',
    ratio: '2:3',
    width: 900,
    prompt:
      "A baby's tiny hand holding a parent's finger, soft cream knit blanket, faces not in " +
      `frame, ${DETAIL_SHOT}`,
  },
  {
    id: 'gallery-cake',
    ratio: '2:3',
    width: 900,
    prompt:
      'A small round first-birthday cake with cream frosting and pressed pink flowers, a single ' +
      `lit candle, on a wooden table next to stacked rainbow rice cakes, ${DETAIL_SHOT}`,
  },
];

export const imageSettings = {
  model: 'gpt-image-2',
  // 2k at 9:16 is 1152x2048.
  resolution: '2k',
  // Width of the JPEG references sent with edits and clips.
  referenceWidth: 1024,
};

export const videoSettings = {
  model: 'muse-video-ext',
  duration: 5,
  resolution: '720p',
  // Muse Video has no first- and last-frame controls; this prefix asks it to
  // open on the first reference image and settle on the second.
  framing:
    'Begin exactly on the first reference image and end exactly on the second reference image, ' +
    'one continuous shot with no cut.',
  // Appended to every clip's motion prompt. The doljabi clip shows the
  // toddler's hand, so hands are not ruled out here.
  motionStyle: 'Smooth slow cinematic motion, no text appears, faces are never shown clearly.',
};

// Scroll playback frames written to src/assets/clips/<id>/<format>/.
export const frameSettings = {
  fps: 24,
  quality: 80,
};

// APIMart list prices (December 2026, Gold tier), used only for the pre-run
// estimate. Check https://apimart.ai/pricing for current rates.
export const estimatePricing = {
  imageUsd: 0.015,
  videoUsdPerSecond: 0.0024,
};
