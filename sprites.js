(() => {
  "use strict";

  function px(ctx, x, y, color, w = 1, h = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function makeCanvas(size, draw) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    draw(ctx);
    return c.toDataURL("image/png");
  }

  function makeSprite(draw16) {
    const low = document.createElement("canvas");
    low.width = 16;
    low.height = 16;
    const lctx = low.getContext("2d");
    lctx.imageSmoothingEnabled = false;
    draw16(lctx);

    const hi = document.createElement("canvas");
    hi.width = 64;
    hi.height = 64;
    const hctx = hi.getContext("2d");
    hctx.imageSmoothingEnabled = false;
    hctx.drawImage(low, 0, 0, 64, 64);
    return hi.toDataURL("image/png");
  }

  const SPRITES = {};

  SPRITES.rishi = makeSprite((ctx) => {
    // saffron robes, bald + topknot, karatals
    px(ctx, 5, 13, "#C47A0A", 2, 3);
    px(ctx, 9, 13, "#C47A0A", 2, 3);
    px(ctx, 4, 8, "#E8A317", 8, 5);
    px(ctx, 5, 3, "#E8C4A0", 6, 5);
    px(ctx, 7, 1, "#1A1208", 2, 2); // topknot
    px(ctx, 6, 5, "#1A1208");
    px(ctx, 9, 5, "#1A1208");
    px(ctx, 2, 9, "#F0D78C", 2, 2); // karatal L
    px(ctx, 12, 9, "#F0D78C", 2, 2); // karatal R
  });

  SPRITES.hanuman = makeSprite((ctx) => {
    // monkey brown, orange dhoti, tail, mace
    px(ctx, 5, 13, "#C45C12", 2, 3);
    px(ctx, 9, 13, "#C45C12", 2, 3);
    px(ctx, 5, 9, "#E87820", 6, 4);
    px(ctx, 5, 3, "#A56B3A", 6, 6);
    px(ctx, 4, 4, "#A56B3A", 1, 3); // ears
    px(ctx, 11, 4, "#A56B3A", 1, 3);
    px(ctx, 6, 5, "#1A1208");
    px(ctx, 9, 5, "#1A1208");
    px(ctx, 7, 7, "#5A3010", 2, 1); // snout
    px(ctx, 14, 6, "#8B5A2B", 1, 7); // mace
    px(ctx, 13, 4, "#B0B0B0", 3, 3);
    px(ctx, 2, 8, "#A56B3A", 2, 1); // tail start
    px(ctx, 1, 6, "#A56B3A", 1, 3);
  });

  SPRITES.rama = makeSprite((ctx) => {
    // blue-toned skin (traditional), gold crown, bow
    px(ctx, 5, 13, "#F0D78C", 2, 3);
    px(ctx, 9, 13, "#F0D78C", 2, 3);
    px(ctx, 5, 8, "#2E6B9E", 6, 5);
    px(ctx, 5, 3, "#5B8FBF", 6, 5);
    px(ctx, 5, 1, "#E8A317", 6, 2);
    px(ctx, 6, 0, "#E8A317");
    px(ctx, 9, 0, "#E8A317");
    px(ctx, 6, 5, "#1A1208");
    px(ctx, 9, 5, "#1A1208");
    px(ctx, 12, 3, "#8B5A2B", 1, 9);
    px(ctx, 13, 4, "#D4A017", 1, 7);
    px(ctx, 3, 8, "#5B8FBF", 2, 4);
    px(ctx, 11, 8, "#5B8FBF", 1, 3);
  });

  SPRITES.lakshmana = makeSprite((ctx) => {
    px(ctx, 5, 13, "#2D5A2D", 2, 3);
    px(ctx, 9, 13, "#2D5A2D", 2, 3);
    px(ctx, 5, 8, "#3D7A3D", 6, 5);
    px(ctx, 5, 3, "#E8C4A0", 6, 5);
    px(ctx, 5, 2, "#1A1208", 6, 2);
    px(ctx, 6, 5, "#1A1208");
    px(ctx, 9, 5, "#1A1208");
    px(ctx, 12, 4, "#D0D0D0", 1, 7);
    px(ctx, 11, 10, "#8B5A2B", 3, 1);
    px(ctx, 3, 8, "#E8C4A0", 2, 4);
  });

  SPRITES.sita = makeSprite((ctx) => {
    px(ctx, 5, 13, "#8B1A1A", 2, 3);
    px(ctx, 9, 13, "#8B1A1A", 2, 3);
    px(ctx, 4, 8, "#C43A4A", 8, 5); // sari
    px(ctx, 5, 3, "#E8C4A0", 6, 5);
    px(ctx, 4, 2, "#1A1208", 8, 2); // hair
    px(ctx, 4, 4, "#1A1208", 1, 3);
    px(ctx, 11, 4, "#1A1208", 1, 3);
    px(ctx, 6, 5, "#1A1208");
    px(ctx, 9, 5, "#1A1208");
    px(ctx, 7, 1, "#E8A317"); // bindi flower
    px(ctx, 12, 7, "#FF6A00", 2, 3); // agni flame
    px(ctx, 13, 5, "#FFD040", 1, 2);
  });

  SPRITES.sugriva = makeSprite((ctx) => {
    px(ctx, 5, 13, "#8B1A1A", 2, 3);
    px(ctx, 9, 13, "#8B1A1A", 2, 3);
    px(ctx, 5, 9, "#B03030", 6, 4);
    px(ctx, 5, 3, "#6B3A20", 6, 6);
    px(ctx, 4, 4, "#6B3A20", 1, 3);
    px(ctx, 11, 4, "#6B3A20", 1, 3);
    px(ctx, 6, 5, "#1A1208");
    px(ctx, 9, 5, "#1A1208");
    px(ctx, 7, 7, "#3A1A08", 2, 1);
    px(ctx, 12, 8, "#8B5A2B", 3, 2); // coconut
    px(ctx, 1, 7, "#6B3A20", 2, 1);
    px(ctx, 0, 5, "#6B3A20", 1, 3);
  });

  SPRITES.jambavan = makeSprite((ctx) => {
    // bear — wider body
    px(ctx, 4, 13, "#3A2010", 3, 3);
    px(ctx, 9, 13, "#3A2010", 3, 3);
    px(ctx, 3, 8, "#5A3820", 10, 5);
    px(ctx, 4, 3, "#5A3820", 8, 5);
    px(ctx, 3, 3, "#5A3820", 1, 2); // ears
    px(ctx, 12, 3, "#5A3820", 1, 2);
    px(ctx, 6, 5, "#1A1208");
    px(ctx, 9, 5, "#1A1208");
    px(ctx, 7, 7, "#2A1508", 2, 1);
    px(ctx, 5, 9, "#E8A317", 6, 2); // sash
    px(ctx, 13, 5, "#F0D78C", 2, 5); // lightning bolt
  });

  SPRITES.spirit = makeSprite((ctx) => {
    px(ctx, 5, 4, "#9B7EC8", 6, 5);
    px(ctx, 4, 9, "#7A5AA8", 8, 4);
    px(ctx, 5, 13, "#6A4A98", 2, 2);
    px(ctx, 9, 13, "#6A4A98", 2, 2);
    px(ctx, 6, 6, "#E0D0FF");
    px(ctx, 9, 6, "#E0D0FF");
    px(ctx, 6, 7, "#2A1040");
    px(ctx, 9, 7, "#2A1040");
    px(ctx, 4, 2, "#B0A0D8", 1, 2);
    px(ctx, 11, 2, "#B0A0D8", 1, 2);
  });

  SPRITES.rakshasa = makeSprite((ctx) => {
    px(ctx, 5, 13, "#4A1020", 2, 3);
    px(ctx, 9, 13, "#4A1020", 2, 3);
    px(ctx, 5, 8, "#6B2030", 6, 5);
    px(ctx, 5, 3, "#3D8B4A", 6, 5);
    px(ctx, 4, 2, "#2A6A35", 1, 3); // horns
    px(ctx, 11, 2, "#2A6A35", 1, 3);
    px(ctx, 6, 5, "#FF2020");
    px(ctx, 9, 5, "#FF2020");
    px(ctx, 6, 7, "#F0F0F0", 1, 1); // fang
    px(ctx, 9, 7, "#F0F0F0", 1, 1);
    px(ctx, 12, 7, "#8B1A1A", 2, 5); // club
  });

  SPRITES.armored = makeSprite((ctx) => {
    px(ctx, 5, 13, "#3A3A3A", 2, 3);
    px(ctx, 9, 13, "#3A3A3A", 2, 3);
    px(ctx, 5, 8, "#6A6A70", 6, 5);
    px(ctx, 5, 3, "#3D8B4A", 6, 5);
    px(ctx, 4, 1, "#A0A0A8", 8, 3); // helmet
    px(ctx, 6, 5, "#FF2020");
    px(ctx, 9, 5, "#FF2020");
    px(ctx, 12, 6, "#8B7355", 3, 6); // shield
    px(ctx, 13, 7, "#C0A060", 1, 4);
  });

  SPRITES.asura = makeSprite((ctx) => {
    // skinny red fast demon
    px(ctx, 6, 13, "#5A1010", 1, 3);
    px(ctx, 9, 13, "#5A1010", 1, 3);
    px(ctx, 6, 8, "#A02030", 4, 5);
    px(ctx, 5, 3, "#C03040", 6, 5);
    px(ctx, 5, 1, "#801020", 1, 3);
    px(ctx, 10, 1, "#801020", 1, 3);
    px(ctx, 6, 5, "#FFE080");
    px(ctx, 9, 5, "#FFE080");
    px(ctx, 4, 9, "#C03040", 1, 3);
    px(ctx, 11, 9, "#C03040", 1, 3);
  });

  SPRITES.kumbha = makeSprite((ctx) => {
    // fat giant
    px(ctx, 3, 13, "#3A2040", 4, 3);
    px(ctx, 9, 13, "#3A2040", 4, 3);
    px(ctx, 2, 7, "#6B4080", 12, 6);
    px(ctx, 4, 2, "#8B60A0", 8, 5);
    px(ctx, 6, 4, "#FF4040");
    px(ctx, 9, 4, "#FF4040");
    px(ctx, 5, 6, "#F0E0FF", 2, 1);
    px(ctx, 9, 6, "#F0E0FF", 2, 1);
    px(ctx, 7, 1, "#2A1030", 2, 1);
  });

  SPRITES.indrajit = makeSprite((ctx) => {
    px(ctx, 5, 13, "#1A2040", 2, 3);
    px(ctx, 9, 13, "#1A2040", 2, 3);
    px(ctx, 5, 8, "#2A3060", 6, 5);
    px(ctx, 5, 3, "#4A6A9A", 6, 5);
    px(ctx, 4, 1, "#E8A317", 8, 2);
    px(ctx, 7, 0, "#E8A317", 2, 1);
    px(ctx, 6, 5, "#80FFE0");
    px(ctx, 9, 5, "#80FFE0");
    px(ctx, 13, 2, "#60D0FF", 1, 10); // magic staff
    px(ctx, 12, 2, "#A0F0FF", 3, 2);
  });

  SPRITES.ravana = makeSprite((ctx) => {
    // tall demon king with multi-head suggestion
    px(ctx, 5, 13, "#4A1020", 2, 3);
    px(ctx, 9, 13, "#4A1020", 2, 3);
    px(ctx, 4, 8, "#8B1A2A", 8, 5);
    px(ctx, 5, 4, "#3D8B4A", 6, 4);
    // side heads
    px(ctx, 2, 4, "#3D8B4A", 3, 3);
    px(ctx, 11, 4, "#3D8B4A", 3, 3);
    px(ctx, 3, 1, "#E8A317", 10, 2); // crown
    px(ctx, 6, 0, "#E8A317", 4, 1);
    px(ctx, 6, 5, "#FFD000");
    px(ctx, 9, 5, "#FFD000");
    px(ctx, 3, 5, "#FF2020");
    px(ctx, 12, 5, "#FF2020");
    px(ctx, 5, 9, "#F0D78C", 6, 1); // jewelry
  });

  SPRITES.ravanaRage = makeSprite((ctx) => {
    // fiercer multi-headed Ravana in rage
    px(ctx, 4, 13, "#2A0810", 3, 3);
    px(ctx, 9, 13, "#2A0810", 3, 3);
    px(ctx, 3, 7, "#A01028", 10, 6);
    px(ctx, 4, 3, "#2A6A35", 8, 4);
    px(ctx, 1, 3, "#2A6A35", 3, 4);
    px(ctx, 12, 3, "#2A6A35", 3, 4);
    px(ctx, 0, 2, "#1A5028", 2, 3);
    px(ctx, 14, 2, "#1A5028", 2, 3);
    px(ctx, 2, 0, "#FFD000", 12, 2);
    px(ctx, 5, 0, "#FF4040", 6, 1);
    px(ctx, 5, 4, "#FFE060");
    px(ctx, 10, 4, "#FFE060");
    px(ctx, 2, 5, "#FF2020");
    px(ctx, 13, 5, "#FF2020");
    px(ctx, 6, 5, "#FF8080", 4, 1);
    px(ctx, 4, 9, "#FFD000", 8, 1);
    px(ctx, 7, 10, "#FF6000", 2, 2); // flame core
  });

  SPRITES.sandClone = makeSprite((ctx) => {
    // sandy silhouette of Ravana
    px(ctx, 5, 13, "#8B6914", 2, 3);
    px(ctx, 9, 13, "#8B6914", 2, 3);
    px(ctx, 4, 8, "#C4A35A", 8, 5);
    px(ctx, 5, 4, "#D4B86A", 6, 4);
    px(ctx, 2, 4, "#C4A35A", 3, 3);
    px(ctx, 11, 4, "#C4A35A", 3, 3);
    px(ctx, 3, 1, "#E8D090", 10, 2);
    px(ctx, 6, 5, "#6B5020");
    px(ctx, 9, 5, "#6B5020");
    px(ctx, 5, 9, "#E8D090", 6, 1);
    px(ctx, 4, 12, "#A08040", 2, 1);
    px(ctx, 10, 12, "#A08040", 2, 1);
  });

  SPRITES.boulder = makeSprite((ctx) => {
    // large rolling stone
    px(ctx, 2, 4, "#5A5A5A", 12, 10);
    px(ctx, 3, 3, "#7A7A7A", 10, 2);
    px(ctx, 4, 5, "#9A9A9A", 4, 3);
    px(ctx, 9, 9, "#3A3A3A", 3, 3);
    px(ctx, 6, 8, "#6A6A6A", 3, 2);
    px(ctx, 5, 12, "#4A4A4A", 6, 2);
  });

  SPRITES.temple = makeSprite((ctx) => {
    // chariot / sacred ram with wheels
    px(ctx, 2, 11, "#5A3A18", 3, 3); // wheel L
    px(ctx, 3, 12, "#C0A060", 1, 1);
    px(ctx, 11, 11, "#5A3A18", 3, 3); // wheel R
    px(ctx, 12, 12, "#C0A060", 1, 1);
    px(ctx, 3, 9, "#8B5A2B", 10, 3); // chassis
    px(ctx, 4, 5, "#C47A0A", 8, 5); // body
    px(ctx, 5, 7, "#1A1208", 2, 3); // door
    px(ctx, 6, 2, "#E8A317", 4, 4); // shrine
    px(ctx, 7, 0, "#FFF0C0", 2, 2); // tip
    px(ctx, 14, 7, "#F0D78C", 2, 2); // blade/horn
    px(ctx, 15, 8, "#E8A317", 1, 2);
  });

  SPRITES.arrow = makeCanvas(16, (ctx) => {
    px(ctx, 0, 7, "#C0A060", 12, 2);
    px(ctx, 11, 5, "#E8A317", 4, 1);
    px(ctx, 11, 6, "#E8A317", 5, 1);
    px(ctx, 11, 7, "#F0D78C", 5, 2);
    px(ctx, 11, 9, "#E8A317", 5, 1);
    px(ctx, 11, 10, "#E8A317", 4, 1);
  });

  SPRITES.rock = makeCanvas(16, (ctx) => {
    px(ctx, 4, 4, "#7A7A7A", 8, 8);
    px(ctx, 5, 5, "#A0A0A0", 3, 3);
    px(ctx, 9, 8, "#5A5A5A", 2, 2);
  });

  SPRITES.coconut = makeCanvas(16, (ctx) => {
    px(ctx, 4, 4, "#6B3A20", 8, 8);
    px(ctx, 5, 5, "#8B5A2B", 3, 3);
    px(ctx, 7, 3, "#3D7A3D", 2, 2);
  });

  SPRITES.bolt = makeCanvas(16, (ctx) => {
    px(ctx, 8, 1, "#F0D78C", 3, 3);
    px(ctx, 6, 4, "#E8A317", 4, 3);
    px(ctx, 4, 7, "#F0D78C", 4, 3);
    px(ctx, 3, 10, "#E8A317", 3, 4);
  });

  SPRITES.shovel = makeCanvas(32, (ctx) => {
    px(ctx, 14, 4, "#8B5A2B", 4, 18);
    px(ctx, 10, 20, "#A0A0A8", 12, 8);
    px(ctx, 12, 22, "#C0C0C8", 8, 4);
  });

  window.RAMAYANA_SPRITES = SPRITES;

  window.spriteImg = function spriteImg(id, className = "pixel-sprite") {
    const src = SPRITES[id];
    if (!src) return "";
    return `<img class="${className}" src="${src}" alt="" draggable="false" />`;
  };
})();
