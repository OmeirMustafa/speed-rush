export const ShopItems = {
  skins: [
    { id: 'skin_default', name: 'AERO CORE', cost: 0, type: 'cone' },
    { id: 'skin_boxy', name: 'CYBER BLOCK', cost: 500, type: 'box' },
    { id: 'skin_arrow', name: 'NEO ARROW', cost: 1500, type: 'arrow' }
  ],
  trails: [
    { id: 'trail_none', name: 'NO TRAIL', cost: 0 },
    { id: 'trail_plasma', name: 'PLASMA TRAIL', cost: 800 },
    { id: 'trail_glitch', name: 'GLITCH ECHO', cost: 2000 }
  ],
  themes: [
    { 
      id: 'theme_default', name: 'CYAN RUSH', cost: 0,
      colors: {
        player: 0x00f3ff, obstacle: 0xff00ea, ground: 0x111122, grid: 0x00f3ff, fog: 0x050510, bloom: 0.85
      }
    },
    { 
      id: 'theme_blood', name: 'BLOOD MOON', cost: 1000,
      colors: {
        player: 0xff0044, obstacle: 0x000000, ground: 0x220000, grid: 0xff0044, fog: 0x1a0000, bloom: 0.95
      }
    },
    { 
      id: 'theme_sunset', name: 'SYNTH SUNSET', cost: 2500,
      colors: {
        player: 0xff9900, obstacle: 0x00ffff, ground: 0x2a113b, grid: 0xff00ff, fog: 0x150820, bloom: 0.75
      }
    }
  ]
};

export class SaveSystem {
  static load() {
    const data = localStorage.getItem('hyper_rush_save');
    if (data) {
      return JSON.parse(data);
    }
    return {
      credits: 0,
      highScore: 0,
      unlocked: ['skin_default', 'trail_none', 'theme_default'],
      equipped: {
        skin: 'skin_default',
        trail: 'trail_none',
        theme: 'theme_default'
      }
    };
  }

  static save(data) {
    localStorage.setItem('hyper_rush_save', JSON.stringify(data));
  }
}
