/* =====================================================================
   The Gallery of Kyle Fitzgerald: all site content lives in this file.
   To add a painting: put its image in /images, add an entry to `works`,
   and add its id to a room in `rooms`. Prices come from `formats`.
   Values marked SAMPLE are placeholders to confirm before selling.
   ===================================================================== */
window.KFG = window.KFG || {};

KFG.config = {
  siteName: 'The Gallery of Kyle Fitzgerald',
  artist: 'Kyle Fitzgerald',
  tagline: 'Sacred Romanticism: scripture painted in the language of the old masters',
  currency: 'USD',
  contactEmail: '',          // your public contact email, e.g. 'studio@yourdomain.com' (left blank on purpose)
  contactEndpoint: '',       // optional form service URL (e.g. Formspree) so the contact form sends without email apps
  checkoutEndpoint: '',      // URL of a server function that creates a Stripe Checkout Session (see README)
  shippingFlat: 12,          // SAMPLE flat shipping per order, in dollars
  freeShippingOver: 250      // SAMPLE free shipping threshold, in dollars
};

/* Print formats. Prices are SAMPLE prices by long edge in inches. */
KFG.formats = [
  { id: 'paper',  name: 'Fine art print', short: 'Print',
    detail: 'Giclée on 310gsm cotton rag paper with archival pigment inks. Ships rolled, unframed.',
    prices: { 12: 45, 24: 95, 36: 165 } },
  { id: 'canvas', name: 'Gallery canvas', short: 'Canvas',
    detail: 'Museum canvas stretched over 1.5" pine bars, edges wrapped, ready to hang.',
    prices: { 12: 85, 24: 165, 36: 285 } },
  { id: 'framed', name: 'Framed print', short: 'Framed',
    detail: 'Fine art print behind glass in a hand-finished antique gold frame with an ivory mat.',
    prices: { 12: 145, 24: 265, 36: 425 } }
];
KFG.sizes = [12, 24, 36];

/* The halls you walk through, in order. `works` hang along the side walls;
   `centerpiece` hangs alone on the far wall; `carved` is cut in stone above it. */
KFG.rooms = [
  { id: 'entrance', name: 'The Entrance Hall', short: 'Entrance',
    intro: 'The Word, carved in old marble, and one great painting beyond it.',
    works: [], centerpiece: 'josephs-first-message', cover: 'josephs-first-message' },
  { id: 'gospel', name: 'The Gospel Gallery', short: 'Gospel',
    intro: 'Scenes from the life and ministry of Christ: the mountain, the storm, the shepherd with his flock, the road into Jerusalem.',
    works: ['the-sermon-on-the-mount', 'the-savior', 'grand-entrance', 'good-shepherd'], centerpiece: 'peace-be-still', carved: 'PEACE, BE STILL', cover: 'peace-be-still' },
  { id: 'judgement', name: 'The Hall of Judgement', short: 'Judgement',
    intro: 'The last things, painted twice each: the binding of the adversary and every knee bowed.',
    works: ['final-judgement-portrait', 'every-knee-shall-bow-portrait', 'final-judgement-landscape', 'every-knee-shall-bow-landscape'], centerpiece: null, cover: 'final-judgement-landscape' },
  { id: 'salon', name: 'The Paris Salon', short: 'Salon',
    intro: 'Paris after dark: the Eiffel Tower in gold, Notre-Dame by lamplight and the golden shrine of its Holy Crown, and a love story told on a bridge of locks.',
    works: ['la-sainte-couronne', 'notre-dame-de-paris', 'le-cadenas-de-lamour'], centerpiece: 'la-dame-de-fer', cover: 'la-dame-de-fer' }
];

/* Paintings. w/h are the image's pixel size (used for proportions).
   `year` is a SAMPLE value: confirm each one.
   `hallFrame` is a grander frame worn only in the halls.
   `light` softens the room's lamp on a painting so it keeps its true depth. */
KFG.works = [
  { id: 'good-shepherd', title: 'Good Shepherd', file: 'good-shepherd.jpg', w: 1152, h: 1728,
    year: 2026, room: 'gospel', theme: 'Gospel', frame: 'meadow', light: 0.8, newest: true, featured: true,
    scripture: { ref: 'John 10:11', text: 'I am the good shepherd: the good shepherd giveth his life for the sheep.' },
    description: 'Christ walks through a meadow in flower with a lamb held close against his chest, and the flock follows at his heels. Low golden light pours over the hills, catching his robe, the olive trees and the wool of every sheep.' },
  { id: 'la-sainte-couronne', title: 'La Sainte Couronne', file: 'la-sainte-couronne.jpg', w: 1152, h: 1728,
    year: 2026, room: 'salon', theme: 'Paris', frame: 'shrine', light: 0.68, featured: true,
    scripture: { ref: 'John 19:2', text: 'And the soldiers platted a crown of thorns, and put it on his head.' },
    description: 'Gold glows out of the dark. Beneath a rim of jewelled fleurs-de-lis, the apostles stand guard around a heart of deep crimson, and below them crowned figures keep watch, one holding the cross, the other the crown of thorns. King Louis IX brought the Holy Crown to Paris in 1239, and this shrine was later made in its honour: all the splendour of kings, gathered around a crown of suffering.' },
  { id: 'notre-dame-de-paris', title: 'Notre-Dame de Paris', file: 'notre-dame-de-paris.jpg', w: 1216, h: 1616,
    year: 2026, room: 'salon', theme: 'Paris', frame: 'gothic', featured: true,
    scripture: null,
    description: 'The great west front of Notre-Dame at night, its towers and rose window warm against a dark sky. Gold light spills from the three carved doorways and runs in long reflections across the empty square.' },
  { id: 'la-dame-de-fer', title: 'La Dame de Fer', file: 'la-dame-de-fer.jpg', w: 1538, h: 2048,
    year: 2026, room: 'salon', theme: 'Romance', frame: 'black', featured: true,
    scripture: null,
    description: 'The Iron Lady, as Paris calls the Eiffel Tower, blazing gold against a heavy night sky. A single blue beam sweeps from the summit through the clouds, while far below the crowds and lamplight stream toward the great arch.' },
  { id: 'josephs-first-message', title: "Joseph's First Message", file: 'josephs-first-message.jpg', w: 1792, h: 1008,
    year: 2026, room: 'entrance', theme: 'Gospel', frame: 'gilt', light: 0.55, featured: true,
    scripture: { ref: 'Matthew 1:20', text: 'Behold, the angel of the Lord appeared unto him in a dream, saying, Joseph, thou son of David, fear not.' },
    description: 'An angel in rose and white descends through an open colonnade to Joseph the carpenter, who sits among his tools in a plain brown coat. Beside him a court in silk and brocade carries on, unaware. Heaven passes over the palace and comes to the workman.' },
  { id: 'peace-be-still', title: 'Peace, Be Still', file: 'peace-be-still.jpg', w: 1792, h: 1008,
    year: 2026, room: 'gospel', theme: 'Gospel', frame: 'walnut', hallFrame: 'sea', featured: true,
    scripture: { ref: 'Mark 4:39', text: 'And he arose, and rebuked the wind, and said unto the sea, Peace, be still. And the wind ceased, and there was a great calm.' },
    description: 'Lightning splits a black sky as Christ comes across the storm toward the disciples in their boat. The light is all his; the sea is all chaos. The painting holds the moment just before the calm.' },
  { id: 'the-sermon-on-the-mount', title: 'The Sermon on the Mount', file: 'the-sermon-on-the-mount.jpg', w: 1728, h: 1152,
    year: 2026, room: 'gospel', theme: 'Gospel', frame: 'gilt', featured: true,
    scripture: { ref: 'Matthew 5:3', text: 'Blessed are the poor in spirit: for theirs is the kingdom of heaven.' },
    description: 'Christ stands on the hilltop with arms raised, his red mantle caught by the wind, while the crowd presses up the slope toward him. A low golden horizon opens behind the teaching.' },
  { id: 'the-savior', title: 'The Savior', file: 'the-savior.jpg', w: 1792, h: 1008,
    year: 2026, room: 'gospel', theme: 'Gospel', frame: 'black',
    scripture: { ref: 'Matthew 21:9', text: 'Hosanna to the Son of David: Blessed is he that cometh in the name of the Lord; Hosanna in the highest.' },
    description: 'Robed in gold, Christ rides a white donkey through a crowd waving palm branches on the road into Jerusalem: the triumphal entry, painted close and crowded, as if you stood at the roadside.' },
  { id: 'grand-entrance', title: 'Grand Entrance', file: 'the-savior-back.jpg', w: 1792, h: 1008,
    year: 2026, room: 'gospel', theme: 'Gospel', frame: 'gilt',
    scripture: { ref: 'John 12:13', text: 'Took branches of palm trees, and went forth to meet him, and cried, Hosanna: Blessed is the King of Israel that cometh in the name of the Lord.' },
    description: 'The companion to The Savior: Christ in shining gold, lit by rays from above, among a reaching crowd. The two paintings were made to be shown back to back.' },
  { id: 'final-judgement-portrait', title: 'Final Judgement', version: 'Portrait', file: 'final-judgement-portrait.jpg', w: 1008, h: 1792,
    year: 2026, room: 'judgement', theme: 'Judgement', frame: 'silver',
    scripture: { ref: 'Revelation 20:2', text: 'And he laid hold on the dragon, that old serpent, which is the Devil, and Satan, and bound him a thousand years.' },
    description: 'Christ raises a hand from the temple steps above a chained red demon kneeling before the assembled clergy. The tall version gives the steps and the vaulted space their full height.' },
  { id: 'final-judgement-landscape', title: 'Final Judgement', version: 'Landscape', file: 'final-judgement-landscape.jpg', w: 1792, h: 1008,
    year: 2026, room: 'judgement', theme: 'Judgement', frame: 'silver',
    scripture: { ref: 'Revelation 20:2', text: 'And he laid hold on the dragon, that old serpent, which is the Devil, and Satan, and bound him a thousand years.' },
    description: 'The same judgement seen wide: the risen Christ, the bound adversary and the gathered witnesses spread across the temple court.' },
  { id: 'every-knee-shall-bow-portrait', title: 'Every Knee Shall Bow', version: 'Portrait', file: 'every-knee-portrait.jpg', w: 1008, h: 1792,
    year: 2026, room: 'judgement', theme: 'Judgement', frame: 'walnut',
    scripture: { ref: 'Philippians 2:10', text: 'That at the name of Jesus every knee should bow, of things in heaven, and things in earth, and things under the earth.' },
    description: 'A vertical meditation on Philippians 2: Christ exalted above, the multitude bowed below, the composition rising like a cathedral nave.' },
  { id: 'every-knee-shall-bow-landscape', title: 'Every Knee Shall Bow', version: 'Landscape', file: 'every-knee-landscape.jpg', w: 1792, h: 1008,
    year: 2026, room: 'judgement', theme: 'Judgement', frame: 'walnut',
    scripture: { ref: 'Philippians 2:10', text: 'That at the name of Jesus every knee should bow, of things in heaven, and things in earth, and things under the earth.' },
    description: 'The wide version: the bowed multitude stretches the full breadth of the canvas toward the light at its center.' },
  { id: 'le-cadenas-de-lamour', title: "Le Cadenas de l'Amour", version: 'Paris', file: 'pont-des-amours.jpg', w: 958, h: 1022,
    year: 2026, room: 'salon', theme: 'Romance', frame: 'gilt',
    scripture: null,
    description: 'The Lock of Love: padlocks clustered on a Paris bridge railing, each one a promise. At the center, a pink lock carries two initials, K and H.' }
];

/* ---------- Helpers ---------- */
KFG.work = (id) => KFG.works.find((w) => w.id === id) || null;
KFG.room = (id) => KFG.rooms.find((r) => r.id === id) || null;
KFG.format = (id) => KFG.formats.find((f) => f.id === id) || null;
KFG.fullTitle = (w) => w.title + (w.version ? ' (' + w.version + ')' : '');
KFG.price = (work, formatId, size) => { const f = KFG.format(formatId); return f ? f.prices[size] : 0; };
KFG.fromPrice = () => Math.min(...KFG.formats.map((f) => Math.min(...Object.values(f.prices))));
/* Print dimensions for a size (long edge in inches), keeping the painting's proportions. */
KFG.dims = (work, size) => {
  const r = work.w / work.h;
  const frac = (n) => { const q = Math.round(n * 4) / 4, whole = Math.floor(q), part = q - whole;
    return (whole || '') + (part === 0.25 ? '¼' : part === 0.5 ? '½' : part === 0.75 ? '¾' : '') || '0'; };
  return r >= 1 ? size + ' × ' + frac(size / r) + ' in' : frac(size * r) + ' × ' + size + ' in';
};
