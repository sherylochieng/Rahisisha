# storyArt.js

**FILE: apps/web/src/lib/storyArt.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/storyArt.js](../../../src/lib/storyArt.js) : the code itself.
- [apps/web/docs/src/lib/storyArt.md](storyArt.md) : .. the guide for this file
- [apps/web/src/components/site/HeroStory.js](../../../src/components/site/HeroStory.js) : .. draws the current scene from here
- [apps/web/src/lib/sellContent.js](../../../src/lib/sellContent.js) : .. HERO_SCENES ids match SCENE_BUILDERS keys
- [apps/web/tests/sellContent.test.mjs](../../../tests/sellContent.test.mjs) : .. checks every scene has a drawing and the names are written in full
- [apps/web/src/components/site/cartoons.js](../../../src/components/site/cartoons.js) : .. only the small problem icons are left there

## WHY THIS FILE EXISTS

All eleven hero story pictures, drawn as text (SVG) in a soft 3D clay style: Mama Achieng, the children, the Rahisisha Biashara helper, phones, cards, a smiling house and car.

## WHY IMPORTANT

The hero story is the first thing a visitor sees. Drawing it in code keeps the whole story near 30 KB and sharp on every phone, with no image files.

## DANGER

A scene id in sellContent with no builder here shows an empty picture; the test checks every id. Also never put visitor-typed text into these strings: they are inserted into the page as markup.

## WHAT IT SOLVES

Real life: the together scene shows Seller + Rahisisha Biashara with both names written in full, so a first-time visitor knows who is who.

## SYSTEM DESIGN PRINCIPLE

Functional core (pure functions returning text), DRY (one helper per shape), separation of concerns (drawing apart from timing).

## SYSTEM DESIGN

Layer: lib (pure data or rules).
  Flow: HeroStory -> [sceneMarkup(id)] -> SVG text -> browser draws it.
  It must never fetch private data or change anything.

## RULES

- Only gradients, shapes and text: no blur filters, no images, no scripts.
  - Names are written in full (Seller, Rahisisha Biashara).
  - Each scene fits a 320 by 200 picture.
  - Strings are written by us, never by a visitor.

## WHY IT IS USED

Used by HeroStory.js (only the scene on screen is drawn).

## PRACTICAL EXAMPLE

sceneMarkup("together") gives the markup of the plus-sign scene.

## DECISIONS

SVG text instead of PNG or a 3D engine: the page stays light for cheap phones, and the pictures can be changed by editing words and numbers.

## WHERE USED

HeroStory.js (only the scene on screen is drawn).

## TRADEOFFS

Gain: tiny, sharp, no extra downloads. Cost: changing a drawing means editing coordinates; for real photos use image files later.

## HOW TO USE

Call sceneMarkup(id) and put the result inside an <svg viewBox="0 0 320 200">; use STORY_IDS to list the scenes.

## REUSE IN FUTURE PROJECTS

1. Salon app: the same helpers (face, tag, card, row) draw a stylist, a booking card and a happy customer.
  2. School fee tracker: a parent, a receipt card with Paid rows and a smiling school building.
  Copy checklist: file only (no packages). No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: a scene is blank. Cause: its id is missing from SCENE_BUILDERS. Symptom: pictures look flat. Cause: STORY_DEFS (the gradients) were not added before the scene.

## EXPLAINED PIECE BY PIECE

STORY_DEFS holds the gradients; small helper functions draw a shape each; SCENE_BUILDERS has one function per scene; sceneMarkup joins the gradients and a scene.
The gradients every drawing uses (skin, dress, navy, gold, orange orb, phone, stage). Drawn once at the top of the picture, then referenced by id.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export const STORY_DEFS = '<defs><radialGradient id="skin" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#c98a63"/><stop offset=".55" stop-color="#8d5a3b"/><stop offset="1" stop-color="#5a3520"/></radialGradient><radialGradient id="skin2" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#d49a73"/><stop offset=".55" stop-color="#a0653f"/><stop offset="1" stop-color="#6a4025"/></radialGradient><linearGradient id="dress" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdba74"/><stop offset=".5" stop-color="#f97316"/><stop offset="1" stop-color="#b9500a"/></linearGradient><linearGradient id="blue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#93c5fd"/><stop offset=".5" stop-color="#3b82f6"/><stop offset="1" stop-color="#1e40af"/></linearGradient><linearGradient id="navy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#475569"/><stop offset=".45" stop-color="#1e293b"/><stop offset="1" stop-color="#020617"/></linearGradient><linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#d9a40a"/></linearGradient><radialGradient id="orb" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fed7aa"/><stop offset=".5" stop-color="#f97316"/><stop offset="1" stop-color="#9a3d05"/></radialGradient><linearGradient id="hair" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b4658"/><stop offset="1" stop-color="#050a14"/></linearGradient><radialGradient id="stage" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#f8fafc"/><stop offset="1" stop-color="#cbd5e1"/></radialGradient><linearGradient id="phone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#64748b"/><stop offset="1" stop-color="#0f172a"/></linearGradient><linearGradient id="hbody" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbeb"/><stop offset=".6" stop-color="#fde68a"/><stop offset="1" stop-color="#d9a40a"/></linearGradient><radialGradient id="glove" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#e2e8f0"/><stop offset="1" stop-color="#94a3b8"/></radialGradient></defs>';
// shadow(x, y, w) -> a soft oval under a character or object, made of two see-through ovals (no blur filter, so it is cheap to draw). Real life: it stops figures from floating.
function shadow(x,y,w){return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+(w*0.18)+'" fill="#0f172a" opacity=".08"/><ellipse cx="'+x+'" cy="'+y+'" rx="'+(w*0.75)+'" ry="'+(w*0.13)+'" fill="#0f172a" opacity=".12"/>';}
// floor() -> the pale oval stage every scene stands on.
function floor(){return '<ellipse cx="160" cy="186" rx="150" ry="20" fill="url(#stage)"/>';}
// face(r, mood, gradientId) -> a round clay face of radius r: shine, rosy cheeks, big eyes. mood 'sad' gives worried eyebrows and a small frown; anything else gives a smile.
function face(r,mood,g){var s='';
 s+='<circle r="'+r+'" fill="url(#'+g+')"/>';
 s+='<ellipse cx="'+(-r*.35)+'" cy="'+(-r*.45)+'" rx="'+(r*.28)+'" ry="'+(r*.16)+'" fill="#fff" opacity=".35" transform="rotate(-25 '+(-r*.35)+' '+(-r*.45)+')"/>';
 s+='<circle cx="'+(-r*.55)+'" cy="'+(r*.2)+'" r="'+(r*.15)+'" fill="#f472b6" opacity=".35"/><circle cx="'+(r*.55)+'" cy="'+(r*.2)+'" r="'+(r*.15)+'" fill="#f472b6" opacity=".35"/>';
 [-1,1].forEach(function(d){s+='<ellipse cx="'+(d*r*.36)+'" cy="'+(-r*.08)+'" rx="'+(r*.15)+'" ry="'+(r*.19)+'" fill="#fff"/><circle cx="'+(d*r*.36)+'" cy="'+(-r*.06)+'" r="'+(r*.1)+'" fill="#0f172a"/><circle cx="'+(d*r*.36+r*.03)+'" cy="'+(-r*.1)+'" r="'+(r*.035)+'" fill="#fff"/>';});
 if(mood=='sad')s+='<path d="M'+(-r*.25)+' '+(r*.5)+' Q0 '+(r*.32)+' '+(r*.25)+' '+(r*.5)+'" stroke="#2b140a" stroke-width="'+(r*.1)+'" fill="none" stroke-linecap="round"/><path d="M'+(-r*.55)+' '+(-r*.3)+' L'+(-r*.2)+' '+(-r*.42)+'M'+(r*.55)+' '+(-r*.3)+' L'+(r*.2)+' '+(-r*.42)+'" stroke="#2b140a" stroke-width="'+(r*.07)+'" stroke-linecap="round"/>';
 else s+='<path d="M'+(-r*.3)+' '+(r*.28)+' Q0 '+(r*.62)+' '+(r*.3)+' '+(r*.28)+'Z" fill="#5b1d12"/><path d="M'+(-r*.16)+' '+(r*.42)+' Q0 '+(r*.54)+' '+(r*.16)+' '+(r*.42)+'" fill="#f87171"/>';
 return s;}
// mama(x, y, mood, cheer) -> Mama Achieng the seller: orange kitenge dress, bead collar, gold headband. cheer = true raises both fists (jumping for joy).
function mama(x,y,mood,cheer){var s='<g transform="translate('+x+' '+y+')">';
 s+=shadow(0,92,38);
 if(cheer)s+='<path d="M-24 40 Q-52 20 -44 -14M24 40 Q52 20 44 -14" stroke="url(#skin)" stroke-width="12" fill="none" stroke-linecap="round"/><circle cx="-44" cy="-16" r="8" fill="url(#skin)"/><circle cx="44" cy="-16" r="8" fill="url(#skin)"/>';
 s+='<rect x="-30" y="26" width="60" height="62" rx="24" fill="url(#dress)"/><ellipse cx="-14" cy="44" rx="6" ry="14" fill="#fff" opacity=".22"/>';
 s+='<circle cx="-12" cy="58" r="3.5" fill="#fff"/><circle cx="6" cy="68" r="3.5" fill="#fff"/><circle cx="16" cy="54" r="3.5" fill="#fff"/><circle cx="-2" cy="48" r="3" fill="#0f172a"/>';
 s+='<path d="M-16 30 Q0 44 16 30" stroke="url(#gold)" stroke-width="5" fill="none" stroke-dasharray="1 6" stroke-linecap="round"/>';
 s+='<g transform="translate(0 -6)"><path d="M-36 -18 Q0 -64 36 -18 Q18 -36 0 -37 Q-18 -36 -36 -18Z" fill="url(#hair)"/>'+face(34,mood,'skin')+'<path d="M-35 -20 Q0 -52 35 -20 L33 -10 Q0 -40 -33 -10Z" fill="url(#gold)"/><path d="M-26 -34 Q0 -46 22 -38" stroke="#fff" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/></g>';
 return s+'</g>';}
// kid(x, y, topGradientId, skinGradientId) -> a child with fists up, in bright clothes.
function kid(x,y,top,sk){var s='<g transform="translate('+x+' '+y+')">'+shadow(0,70,26);
 s+='<path d="M-14 26 Q-36 10 -30 -14M14 26 Q36 10 30 -14" stroke="url(#'+sk+')" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="-30" cy="-16" r="6" fill="url(#'+sk+')"/><circle cx="30" cy="-16" r="6" fill="url(#'+sk+')"/>';
 s+='<path d="M-6 50 L-10 70M6 50 L10 70" stroke="url(#'+sk+')" stroke-width="9" stroke-linecap="round"/>';
 s+='<rect x="-18" y="22" width="36" height="34" rx="14" fill="url(#'+top+')"/><ellipse cx="-8" cy="34" rx="4" ry="9" fill="#fff" opacity=".25"/><circle cx="6" cy="40" r="2.6" fill="#fff"/><circle cx="-4" cy="47" r="2.6" fill="#fde68a"/>';
 s+='<g transform="translate(0 -2)"><path d="M-23 -9 Q0 -40 23 -9 Q10 -22 0 -22 Q-10 -22 -23 -9Z" fill="url(#hair)"/>'+face(21,'happy',sk)+'</g></g>';return s;}
// mascot(x, y) -> the Rahisisha Biashara helper: a friendly navy robot with an orange R badge and antenna.
function mascot(x,y){var s='<g transform="translate('+x+' '+y+')">'+shadow(0,86,38);
 s+='<rect x="-34" y="-8" width="68" height="84" rx="24" fill="url(#navy)"/><ellipse cx="-18" cy="14" rx="6" ry="16" fill="#fff" opacity=".16"/>';
 s+='<circle cx="0" cy="58" r="13" fill="url(#orb)"/><text x="0" y="63" font-size="15" fill="#fff" text-anchor="middle" font-weight="500">R</text>';
 s+='<rect x="-26" y="-34" width="52" height="40" rx="16" fill="url(#navy)"/><rect x="-19" y="-27" width="38" height="26" rx="11" fill="#0b1220"/>';
 s+='<ellipse cx="-8" cy="-16" rx="4.5" ry="5.5" fill="#fff"/><ellipse cx="8" cy="-16" rx="4.5" ry="5.5" fill="#fff"/><circle cx="-7" cy="-15" r="2" fill="#0f172a"/><circle cx="9" cy="-15" r="2" fill="#0f172a"/><path d="M-7 -6 Q0 1 7 -6" stroke="#f97316" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
 s+='<line x1="0" y1="-34" x2="0" y2="-46" stroke="#475569" stroke-width="3"/><circle cx="0" cy="-48" r="5" fill="url(#orb)"/>';
 return s+'</g>';}
// tag(x, y, width, text, background, textColour) -> a small name pill (for example Seller or Rahisisha Biashara) so nobody has to guess who is who.
function tag(x,y,w,t,bg,fg){return '<rect x="'+(x-w/2)+'" y="'+y+'" width="'+w+'" height="19" rx="9.5" fill="'+bg+'"/><text x="'+x+'" y="'+(y+13.5)+'" font-size="11" fill="'+fg+'" text-anchor="middle" font-weight="500">'+t+'</text>';}
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
function plus(x,y){return '<circle cx="'+x+'" cy="'+(y+4)+'" r="26" fill="#0f172a" opacity=".12"/><circle cx="'+x+'" cy="'+y+'" r="26" fill="url(#orb)"/><ellipse cx="'+(x-9)+'" cy="'+(y-12)+'" rx="10" ry="5" fill="#fff" opacity=".35" transform="rotate(-25 '+(x-9)+' '+(y-12)+')"/><path d="M'+(x-12)+' '+y+'H'+(x+12)+'M'+x+' '+(y-12)+'V'+(y+12)+'" stroke="#fff" stroke-width="7" stroke-linecap="round"/>';}
// card(x, y, w, h, title) -> a white app card with an orange title bar and a soft shadow.
function card(x,y,w,h,title){return '<rect x="'+x+'" y="'+(y+4)+'" width="'+w+'" height="'+h+'" rx="14" fill="#0f172a" opacity=".1"/><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="14" fill="#fff" stroke="#e2e8f0"/><rect x="'+x+'" y="'+y+'" width="'+w+'" height="22" rx="14" fill="url(#orb)"/><rect x="'+x+'" y="'+(y+12)+'" width="'+w+'" height="10" fill="url(#orb)"/><text x="'+(x+w/2)+'" y="'+(y+15)+'" font-size="10" fill="#fff" text-anchor="middle" font-weight="500">'+title+'</text>';}
// row(x, y, w, left, right, background, textColour) -> one line inside a card, for example School fees ... Paid.
function row(x,y,w,l,r,bg,fg){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="26" rx="9" fill="'+bg+'"/><text x="'+(x+9)+'" y="'+(y+17)+'" font-size="10.5" fill="'+fg+'" font-weight="500">'+l+'</text><text x="'+(x+w-9)+'" y="'+(y+17)+'" font-size="10.5" fill="'+fg+'" text-anchor="end" font-weight="500">'+r+'</text>';}
// house(x, y) -> a cream house with an orange roof whose two windows and door curve make a smiling face.
function house(x,y){var s='<g transform="translate('+x+' '+y+')">'+shadow(0,76,56);
 s+='<rect x="-44" y="-4" width="88" height="78" rx="10" fill="url(#hbody)"/><ellipse cx="-30" cy="26" rx="5" ry="22" fill="#fff" opacity=".25"/>';
 s+='<path d="M-54 0 L0 -44 L54 0Z" fill="url(#dress)"/><path d="M-30 -14 L0 -38" stroke="#fff" stroke-width="4" opacity=".35" stroke-linecap="round"/>';
 s+='<circle cx="-18" cy="20" r="9" fill="#fff"/><circle cx="18" cy="20" r="9" fill="#fff"/><circle cx="-18" cy="21" r="4" fill="#0f172a"/><circle cx="18" cy="21" r="4" fill="#0f172a"/><circle cx="-16.5" cy="19.5" r="1.4" fill="#fff"/><circle cx="19.5" cy="19.5" r="1.4" fill="#fff"/>';
 s+='<path d="M-14 44 Q0 62 14 44" stroke="#9a3d05" stroke-width="5" fill="none" stroke-linecap="round"/>';
 s+='<rect x="20" y="-34" width="12" height="22" rx="3" fill="url(#navy)"/>';
 return s+'</g>';}
// car(x, y) -> a blue car seen from the front; its headlights and grille make a smiling face.
function car(x,y){var s='<g transform="translate('+x+' '+y+')">'+shadow(0,70,52);
 s+='<rect x="-44" y="30" width="14" height="30" rx="6" fill="url(#navy)"/><rect x="30" y="30" width="14" height="30" rx="6" fill="url(#navy)"/>';
 s+='<path d="M-34 24 L-24 0 Q-22 -6 -14 -6 L14 -6 Q22 -6 24 0 L34 24Z" fill="url(#blue)"/><path d="M-26 20 L-18 2 L18 2 L26 20Z" fill="#dbeafe"/><ellipse cx="-10" cy="6" rx="8" ry="3" fill="#fff" opacity=".6"/>';
 s+='<rect x="-46" y="20" width="92" height="48" rx="16" fill="url(#blue)"/><ellipse cx="-28" cy="34" rx="5" ry="10" fill="#fff" opacity=".3"/>';
 s+='<circle cx="-22" cy="38" r="9" fill="#fff"/><circle cx="22" cy="38" r="9" fill="#fff"/><circle cx="-22" cy="39" r="4" fill="#0f172a"/><circle cx="22" cy="39" r="4" fill="#0f172a"/><circle cx="-20.5" cy="37.5" r="1.4" fill="#fff"/><circle cx="23.5" cy="37.5" r="1.4" fill="#fff"/>';
 s+='<path d="M-16 54 Q0 66 16 54" stroke="#0f172a" stroke-width="4.5" fill="none" stroke-linecap="round"/>';
 return s+'</g>';}
// sun(x, y, r) -> a small yellow sun with a very simple smiley face.
function sun(x,y,r){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="url(#gold)"/><circle cx="'+(x-r*.32)+'" cy="'+(y-r*.15)+'" r="'+(r*.1)+'" fill="#7c2d12"/><circle cx="'+(x+r*.32)+'" cy="'+(y-r*.15)+'" r="'+(r*.1)+'" fill="#7c2d12"/><path d="M'+(x-r*.4)+' '+(y+r*.2)+' Q'+x+' '+(y+r*.62)+' '+(x+r*.4)+' '+(y+r*.2)+'" stroke="#7c2d12" stroke-width="'+(r*.1)+'" fill="none" stroke-linecap="round"/>';}
// SELLER(x) -> the Seller name pill under Mama Achieng, centred at x.
const SELLER = (x) => tag(x, 166, 86, 'Seller', '#fff7ed', '#9a3412');
```

plus(x, y) -> a glossy orange ball with a white plus sign: Seller + Rahisisha Biashara.

```js
const PHONE_W = '<rect x="174" y="20" width="112" height="158" rx="20" fill="url(#phone)"/><rect x="181" y="32" width="98" height="134" rx="12" fill="#fff"/>';
// SCENE_BUILDERS -> one function per story scene id (the ids in HERO_SCENES). Each returns the SVG parts for a 320 by 200 picture.
export const SCENE_BUILDERS = {
  // A friend's tip appears on the chat: Jaribu Rahisisha Biashara. Mama Achieng is still worried.
  tip: () => floor()+mama(70,56,'sad')+shadow(230,180,40)+PHONE_W+'<rect x="187" y="40" width="56" height="14" rx="7" fill="#f1f5f9"/><rect x="216" y="60" width="56" height="14" rx="7" fill="#e2e8f0"/><rect x="187" y="80" width="86" height="54" rx="12" fill="#fff7ed" stroke="#f97316" stroke-width="2"/><text x="230" y="96" font-size="9" fill="#0f172a" text-anchor="middle" font-weight="500">Wanjiku:</text><text x="230" y="110" font-size="9.5" fill="#c2410c" text-anchor="middle" font-weight="500">Jaribu Rahisisha</text><text x="230" y="123" font-size="9.5" fill="#c2410c" text-anchor="middle" font-weight="500">Biashara!</text>'+SELLER(70),
  // Problem one: messages pile up and get lost (99+ badge).
  lost: () => floor()+mama(70,56,'sad')+shadow(230,180,40)+PHONE_W+'<rect x="187" y="40" width="60" height="14" rx="7" fill="#dcfce7"/><rect x="214" y="58" width="58" height="14" rx="7" fill="#e2e8f0"/><rect x="187" y="76" width="52" height="14" rx="7" fill="#dcfce7"/><rect x="216" y="94" width="56" height="14" rx="7" fill="#e2e8f0"/><rect x="187" y="112" width="64" height="14" rx="7" fill="#dcfce7"/><rect x="216" y="130" width="50" height="14" rx="7" fill="#e2e8f0"/><circle cx="276" cy="30" r="17" fill="url(#orb)"/><text x="276" y="35" font-size="12" fill="#fff" text-anchor="middle" font-weight="500">99+</text>'+SELLER(70),
  // Problem two: no track of sales, KES ??? and question marks.
  track: () => floor()+mama(70,56,'sad')+shadow(236,180,50)+'<rect x="170" y="26" width="120" height="146" rx="12" fill="#fff" stroke="#94a3b8" stroke-width="2"/><path d="M184 54h92M184 74h70M184 94h92M184 114h52" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/><text x="262" y="50" font-size="24" fill="#64748b" font-weight="500">?</text><rect x="184" y="126" width="92" height="30" rx="9" fill="#f1f5f9"/><text x="230" y="146" font-size="12" fill="#64748b" text-anchor="middle" font-weight="500">Sales: KES ???</text>'+SELLER(70),
  // She signs up: a Create your shop form with a Start free button.
  signup: () => floor()+mama(62,56,'happy')+'<rect x="120" y="14" width="160" height="162" rx="16" fill="url(#phone)"/><rect x="127" y="26" width="146" height="140" rx="10" fill="#fff"/><rect x="127" y="26" width="146" height="22" rx="10" fill="#f97316"/><text x="200" y="41" font-size="10" fill="#fff" text-anchor="middle" font-weight="500">Create your shop</text><rect x="139" y="58" width="122" height="22" rx="7" fill="#f1f5f9"/><text x="147" y="73" font-size="9.5" fill="#475569">Shop name</text><rect x="139" y="88" width="122" height="22" rx="7" fill="#f1f5f9"/><text x="147" y="103" font-size="9.5" fill="#475569">Phone number</text><rect x="139" y="122" width="122" height="28" rx="9" fill="url(#orb)"/><text x="200" y="140" font-size="11.5" fill="#fff" text-anchor="middle" font-weight="500">Start free</text>'+SELLER(62),
  // Seller + Rahisisha Biashara: the plus sign between Mama Achieng and the helper, both named in full.
  together: () => floor()+mama(64,52,'happy')+mascot(256,52)+plus(160,112)+SELLER(64)+tag(252,166,124,'Rahisisha Biashara','#0f172a','#ffffff'),
  // Her website with four products.
  website: () => floor()+mama(58,56,'happy')+'<rect x="112" y="14" width="190" height="160" rx="14" fill="url(#phone)"/><rect x="119" y="22" width="176" height="146" rx="9" fill="#fff"/><rect x="119" y="22" width="176" height="20" rx="9" fill="#f97316"/><text x="207" y="36" font-size="9" fill="#fff" text-anchor="middle">rahisishabiashara.com/shop/achieng</text><rect x="129" y="50" width="76" height="52" rx="9" fill="#fed7aa"/><rect x="211" y="50" width="76" height="52" rx="9" fill="#bfdbfe"/><rect x="129" y="110" width="76" height="52" rx="9" fill="#fbcfe8"/><rect x="211" y="110" width="76" height="52" rx="9" fill="#bbf7d0"/>'+SELLER(58),
  // A customer orders on his phone; the shop card shows Order placed and Paid.
  order: () => floor()+kid(56,56,'blue','skin2')+'<rect x="94" y="64" width="26" height="40" rx="7" fill="url(#phone)"/><rect x="97" y="69" width="20" height="30" rx="3" fill="#fff"/><path d="M124 84 H146" stroke="#f97316" stroke-width="5" stroke-linecap="round"/><path d="M138 76 L148 84 L138 92" stroke="#f97316" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'+card(156,34,136,126,'Mama Achieng shop')+row(166,66,116,'Order placed','1','#fff7ed','#0f172a')+row(166,98,116,'Payment','Paid','#16a34a','#ffffff')+row(166,130,116,'Packed','Next','#f1f5f9','#475569')+tag(56,166,76,'Customer','#eff6ff','#1e40af'),
  // The dashboard: money in, orders to pack, profit.
  dashboard: () => floor()+mama(56,56,'happy')+card(112,22,180,148,'Your dashboard')+'<rect x="122" y="52" width="76" height="42" rx="10" fill="#f8fafc"/><text x="160" y="68" font-size="9" fill="#64748b" text-anchor="middle">Money in</text><text x="160" y="85" font-size="12" fill="#0f172a" text-anchor="middle" font-weight="500">KES 48,200</text><rect x="206" y="52" width="76" height="42" rx="10" fill="#f8fafc"/><text x="244" y="68" font-size="9" fill="#64748b" text-anchor="middle">To pack</text><text x="244" y="85" font-size="12" fill="#0f172a" text-anchor="middle" font-weight="500">6 orders</text><rect x="122" y="102" width="160" height="30" rx="10" fill="#dcfce7"/><text x="202" y="122" font-size="12.5" fill="#166534" text-anchor="middle" font-weight="500">Profit KES 16,900</text><path d="M128 156 l28-14 26 8 30-18 34 10 30-14" stroke="#16a34a" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'+SELLER(56),
  // With real profit: school fees, rent and shopping all Paid.
  fees: () => floor()+mama(52,56,'happy')+kid(112,60,'blue','skin2')+card(152,26,140,140,'Paid from my shop')+row(162,58,120,'School fees','Paid','#dcfce7','#166534')+row(162,90,120,'Rent','Paid','#dcfce7','#166534')+row(162,122,120,'Shopping','Paid','#dcfce7','#166534')+SELLER(52),
  // Nimetajirika: a smiling house and a smiling car under a smiling sun.
  rich: () => floor()+sun(160,30,20)+house(78,64)+car(250,64)+'<rect x="14" y="20" width="9" height="9" rx="2" fill="#f97316"/><rect x="298" y="20" width="9" height="9" rx="2" fill="#22c55e"/><circle cx="20" cy="110" r="5" fill="#3b82f6"/><circle cx="302" cy="110" r="5" fill="#facc15"/>'+tag(160,160,236,'Nimetajirika na Rahisisha Biashara!','#0f172a','#ffffff'),
  // The thank you: Mama Achieng and the children jump for joy under Asante, Rahisisha Biashara!
  thanks: () => floor()+'<rect x="14" y="20" width="9" height="9" rx="2" fill="#f97316"/><rect x="298" y="24" width="9" height="9" rx="2" fill="#22c55e"/><circle cx="20" cy="120" r="5" fill="#3b82f6"/><circle cx="302" cy="124" r="5" fill="#facc15"/>'+kid(70,48,'blue','skin2')+mama(160,50,'happy',true)+kid(250,48,'dress','skin')+'<rect x="66" y="164" width="188" height="24" rx="12" fill="url(#navy)"/><text x="160" y="180" font-size="12" fill="#fff" text-anchor="middle" font-weight="500">Asante, Rahisisha Biashara!</text>',
};
// sceneMarkup(id) -> the SVG parts for one scene as a string. An unknown id gives an empty string (an empty picture, nothing crashes).
// The strings are written in this file by us (never typed by a visitor), so putting them into the page is safe.
export function sceneMarkup(id) {
  const build = SCENE_BUILDERS[id];
  return build ? STORY_DEFS + build() : '';
}
```

PHONE_W -> the dark phone with a white screen, used by the first three scenes (the right-hand side of the picture).

```js
export const STORY_IDS = Object.keys(SCENE_BUILDERS);
```

STORY_IDS -> the scene ids in order, so a test can compare them with HERO_SCENES.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: a scene is blank. Cause: its id is missing from SCENE_BUILDERS. Symptom: pictures look flat. Cause: STORY_DEFS (the gradients) were not added before the scene.

## If you only read this part

- **Why This File Exists:**   All eleven hero story pictures, drawn as text (SVG) in a soft 3D clay style: Mama Achieng, the children, the Rahisisha Biashara helper, phones, cards, a smiling house and car.
- **What It Solves:**   Real life: the together scene shows Seller + Rahisisha Biashara with both names written in full, so a first-time visitor knows who is who.
- **How To Use:**   Call sceneMarkup(id) and put the result inside an <svg viewBox="0 0 320 200">; use STORY_IDS to list the scenes.
