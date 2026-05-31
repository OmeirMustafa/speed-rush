import * as THREE from 'three';
import { Player } from './Player.js';
import { World } from './World.js';
import { Physics } from './Physics.js';
import { Renderer } from './Renderer.js';
import { ShopItems, SaveSystem } from './Store.js';
import { AdManager } from './AdManager.js';

export class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new Renderer(this.canvas);
    
    this.player = new Player(this.renderer.scene);
    this.world = new World(this.renderer.scene);
    this.physics = new Physics();

    this.clock = new THREE.Clock();
    
    this.state = 'MENU'; // MENU, PLAYING, REVIVE, GAMEOVER, GARAGE
    
    this.baseSpeed = 20;
    this.currentSpeed = this.baseSpeed;
    this.speedMultiplier = 1.0;
    this.maxMultiplier = 3.0; 
    
    this.score = 0;
    this.hyperEnergy = 0;
    this.maxHyperEnergy = 100;
    
    this.saveData = SaveSystem.load();
    this.nearMissesThisRun = 0;
    this.hasRevived = false;
    
    this.initUI();
    this.applyEquippedCosmetics();
    
    this.loop();
  }

  initUI() {
    this.screens = {
      menu: document.getElementById('screen-main-menu'),
      game: document.getElementById('screen-game'),
      gameover: document.getElementById('screen-game-over'),
      garage: document.getElementById('screen-garage'),
      revive: document.getElementById('screen-revive'),
      mockad: document.getElementById('screen-mock-ad')
    };

    document.getElementById('main-high-score').textContent = Math.floor(this.saveData.highScore);
    document.getElementById('main-credits').textContent = Math.floor(this.saveData.credits);

    document.getElementById('btn-start').addEventListener('click', () => this.startGame());
    document.getElementById('btn-restart').addEventListener('click', () => this.startGame());
    
    document.getElementById('btn-garage').addEventListener('click', () => this.openGarage());
    document.getElementById('btn-garage-back').addEventListener('click', () => {
      this.saveGame();
      this.showScreen('menu');
      this.applyEquippedCosmetics();
    });
    document.getElementById('btn-menu').addEventListener('click', () => {
      this.showScreen('menu');
      document.getElementById('main-credits').textContent = Math.floor(this.saveData.credits);
    });

    // Revive UI
    document.getElementById('btn-watch-ad').addEventListener('click', () => this.handleReviveAd());
    document.getElementById('btn-skip-revive').addEventListener('click', () => this.endGame());

    this.uiScore = document.getElementById('hud-score');
    this.uiSpeed = document.getElementById('hud-speed');
    this.uiEnergyFill = document.getElementById('hyper-energy-fill');
    this.uiHyperText = document.getElementById('hyper-text');
    this.uiGameOverScore = document.getElementById('go-score');
    this.uiGameOverCredits = document.getElementById('go-credits');
    this.uiReviveScore = document.getElementById('revive-score');
    
    this.initGarageUI();
  }
  
  initGarageUI() {
    this.currentTab = 'skins';
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        tabBtns.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        this.currentTab = e.target.dataset.tab;
        this.renderGarageList();
      });
    });
  }

  openGarage() {
    this.state = 'GARAGE';
    document.getElementById('garage-credits').textContent = Math.floor(this.saveData.credits);
    this.renderGarageList();
    this.showScreen('garage');
  }

  renderGarageList() {
    const grid = document.getElementById('shop-grid');
    grid.innerHTML = '';
    
    const items = ShopItems[this.currentTab];
    items.forEach(item => {
      const isOwned = this.saveData.unlocked.includes(item.id);
      const isEquipped = this.saveData.equipped[this.currentTab.slice(0, -1)] === item.id;
      
      const el = document.createElement('div');
      el.className = 'shop-item';
      
      let buttonHTML = '';
      if (isEquipped) {
        buttonHTML = `<button class="btn-equip equipped" disabled>EQUIPPED</button>`;
      } else if (isOwned) {
        buttonHTML = `<button class="btn-equip" data-id="${item.id}">EQUIP</button>`;
      } else {
        const canAfford = this.saveData.credits >= item.cost;
        buttonHTML = `<button class="btn-buy ${canAfford ? '' : 'disabled'}" data-id="${item.id}" data-cost="${item.cost}">BUY ${item.cost}C</button>`;
      }

      el.innerHTML = `
        <div class="shop-item-info">
          <h3>${item.name}</h3>
        </div>
        ${buttonHTML}
      `;
      grid.appendChild(el);
    });
    
    grid.querySelectorAll('.btn-buy:not(.disabled)').forEach(btn => {
      btn.addEventListener('click', (e) => this.buyItem(e.target.dataset.id, parseInt(e.target.dataset.cost)));
    });
    grid.querySelectorAll('.btn-equip:not(.equipped)').forEach(btn => {
      btn.addEventListener('click', (e) => this.equipItem(e.target.dataset.id));
    });
  }

  buyItem(id, cost) {
    if (this.saveData.credits >= cost) {
      this.saveData.credits -= cost;
      this.saveData.unlocked.push(id);
      document.getElementById('garage-credits').textContent = Math.floor(this.saveData.credits);
      this.saveGame();
      this.renderGarageList();
    }
  }

  equipItem(id) {
    const cat = this.currentTab.slice(0, -1);
    this.saveData.equipped[cat] = id;
    this.saveGame();
    this.renderGarageList();
    this.applyEquippedCosmetics();
  }

  applyEquippedCosmetics() {
    const skin = ShopItems.skins.find(s => s.id === this.saveData.equipped.skin);
    const trail = ShopItems.trails.find(t => t.id === this.saveData.equipped.trail);
    const theme = ShopItems.themes.find(t => t.id === this.saveData.equipped.theme);
    
    this.player.setSkin(skin.type);
    this.player.setTrail(trail.id);
    
    this.renderer.applyTheme(theme);
    this.world.applyTheme(theme);
  }

  saveGame() {
    SaveSystem.save(this.saveData);
  }

  showScreen(name) {
    Object.values(this.screens).forEach(s => s.classList.remove('active'));
    this.screens[name].classList.add('active');
  }

  startGame() {
    this.state = 'PLAYING';
    this.score = 0;
    this.hyperEnergy = 0;
    this.speedMultiplier = 1.0;
    this.currentSpeed = this.baseSpeed;
    this.nearMissesThisRun = 0;
    this.hasRevived = false;
    
    this.player.reset();
    this.world.reset();
    
    this.showScreen('game');
  }

  handleCrash() {
    if (!this.hasRevived) {
      this.state = 'REVIVE';
      this.uiReviveScore.textContent = Math.floor(this.score);
      this.showScreen('revive');
    } else {
      this.endGame();
    }
  }
  
  handleReviveAd() {
    AdManager.showRewardedAd((screenId) => {
      this.showScreen(screenId);
    }).then(() => {
      this.executeRevive();
    });
  }

  executeRevive() {
    this.hasRevived = true;
    
    // Reset player position to center
    this.player.reset();
    
    // Clear obstacles immediately in front to prevent instant death again
    this.world.clearObstacles(30);
    
    // Reset speed multiplier to give them a breather
    this.hyperEnergy = 0;
    this.speedMultiplier = 1.0;
    
    this.state = 'PLAYING';
    this.showScreen('game');
  }

  endGame() {
    this.state = 'GAMEOVER';
    
    if (this.score > this.saveData.highScore) {
      this.saveData.highScore = this.score;
      document.getElementById('main-high-score').textContent = Math.floor(this.saveData.highScore);
    }
    
    const earnedCredits = Math.floor((this.score * 0.1) + (this.nearMissesThisRun * 5));
    this.saveData.credits += earnedCredits;
    this.saveGame();
    
    this.uiGameOverScore.textContent = Math.floor(this.score);
    this.uiGameOverCredits.textContent = `+${earnedCredits}`;
    this.showScreen('gameover');
  }

  triggerNearMiss() {
    this.nearMissesThisRun++;
    this.hyperEnergy += 20;
    if (this.hyperEnergy > this.maxHyperEnergy) {
      this.hyperEnergy = this.maxHyperEnergy;
    }
    
    this.speedMultiplier = 1.0 + ((this.hyperEnergy / this.maxHyperEnergy) * (this.maxMultiplier - 1.0));
    
    this.uiHyperText.classList.add('show');
    setTimeout(() => {
      this.uiHyperText.classList.remove('show');
    }, 500);
  }

  update(dt) {
    if (this.state !== 'PLAYING') {
      this.player.update(dt, 0);
      this.renderer.setDistortion(0, dt);
      return;
    }

    this.baseSpeed += dt * 0.5;
    this.currentSpeed = this.baseSpeed * this.speedMultiplier;

    if (this.hyperEnergy > 0) {
      this.hyperEnergy -= dt * 5; // Decay
      if (this.hyperEnergy < 0) this.hyperEnergy = 0;
      this.speedMultiplier = 1.0 + ((this.hyperEnergy / this.maxHyperEnergy) * (this.maxMultiplier - 1.0));
    }

    this.score += this.currentSpeed * dt * 0.1;

    this.player.update(dt, this.currentSpeed);
    this.world.update(dt, this.currentSpeed);

    for (let obs of this.world.obstacles) {
      const colState = this.physics.checkCollision(this.player.mesh, obs.mesh);
      
      if (colState === 2) {
        this.handleCrash();
        break;
      } else if (colState === 1 && !obs.passed) {
        obs.passed = true;
        this.triggerNearMiss();
      }
    }

    this.updateUI();
  }

  updateUI() {
    this.uiScore.textContent = Math.floor(this.score);
    this.uiSpeed.textContent = this.speedMultiplier.toFixed(1) + 'x';
    this.uiEnergyFill.style.width = (this.hyperEnergy / this.maxHyperEnergy * 100) + '%';
  }

  loop() {
    requestAnimationFrame(this.loop.bind(this));
    
    const dt = this.clock.getDelta();
    const safeDt = Math.min(dt, 0.1);

    this.update(safeDt);
    
    if (this.state === 'PLAYING') {
      const distortionLevel = (this.speedMultiplier - 1.0) / (this.maxMultiplier - 1.0);
      this.renderer.setDistortion(distortionLevel, safeDt);
      
      const shake = distortionLevel * 0.3;
      this.renderer.camera.position.x = (Math.random() - 0.5) * shake;
      this.renderer.camera.position.y = 4 + (Math.random() - 0.5) * shake;
    } else {
      this.renderer.camera.position.x = 0;
      this.renderer.camera.position.y = 4;
    }

    this.renderer.render();
  }
}
