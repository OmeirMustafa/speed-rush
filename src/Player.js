import * as THREE from 'three';

export class Player {
  constructor(scene) {
    this.scene = scene;
    
    // Default Material
    this.material = new THREE.MeshStandardMaterial({ 
      color: 0x00f3ff, 
      emissive: 0x00f3ff,
      emissiveIntensity: 0.5,
      roughness: 0.2,
      metalness: 0.8
    });
    
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.material);
    this.scene.add(this.mesh);

    // Trail setup
    this.trailType = 'trail_none';
    this.trailParticles = [];
    this.trailMaterial = new THREE.MeshBasicMaterial({ color: 0x00f3ff, transparent: true, opacity: 0.5 });
    
    // 3 Lanes: -2, 0, 2
    this.laneWidth = 2.5;
    this.currentLane = 0; // -1, 0, 1
    this.targetX = 0;
    
    this.reset();
    this.initControls();
  }

  setSkin(type) {
    let geo;
    if (type === 'box') {
      geo = new THREE.BoxGeometry(1, 1, 2);
    } else if (type === 'arrow') {
      // Custom shape
      geo = new THREE.CylinderGeometry(0, 1, 3, 3);
      geo.rotateX(Math.PI / 2);
    } else { // cone (default)
      geo = new THREE.ConeGeometry(0.5, 2, 4);
      geo.rotateX(Math.PI / 2);
    }
    this.mesh.geometry.dispose();
    this.mesh.geometry = geo;
  }

  setTrail(id) {
    this.trailType = id;
    
    // Clear old trail
    this.trailParticles.forEach(p => this.scene.remove(p.mesh));
    this.trailParticles = [];
    
    if (id === 'trail_plasma') {
      this.trailMaterial.color.setHex(0xff00ea);
    } else if (id === 'trail_glitch') {
      this.trailMaterial.color.setHex(0x00ff00);
    }
  }

  reset() {
    this.currentLane = 0;
    this.targetX = 0;
    this.mesh.position.set(0, 0.5, 0);
    this.mesh.rotation.set(0, 0, 0);
    this.trailParticles.forEach(p => this.scene.remove(p.mesh));
    this.trailParticles = [];
  }

  initControls() {
    let touchStartX = 0;
    window.addEventListener('touchstart', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: false });

    window.addEventListener('touchend', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      const touchEndX = e.changedTouches[0].screenX;
      this.handleSwipe(touchStartX, touchEndX);
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') this.moveLane(-1);
      if (e.key === 'ArrowRight' || e.key === 'd') this.moveLane(1);
    });
  }

  handleSwipe(startX, endX) {
    const threshold = 30;
    if (endX < startX - threshold) {
      this.moveLane(-1);
    } else if (endX > startX + threshold) {
      this.moveLane(1);
    }
  }

  moveLane(direction) {
    this.currentLane += direction;
    if (this.currentLane < -1) this.currentLane = -1;
    if (this.currentLane > 1) this.currentLane = 1;

    this.targetX = this.currentLane * this.laneWidth;
  }

  updateTrail(dt, currentSpeed) {
    if (this.trailType === 'trail_none') return;
    
    // Spawn new particle behind ship
    if (currentSpeed > 0 && Math.random() > 0.5) {
      const pGeo = new THREE.BoxGeometry(0.2, 0.2, 0.5);
      const pMesh = new THREE.Mesh(pGeo, this.trailMaterial);
      pMesh.position.copy(this.mesh.position);
      pMesh.position.z += 1; // slightly behind
      pMesh.position.x += (Math.random() - 0.5) * 0.5;
      this.scene.add(pMesh);
      this.trailParticles.push({ mesh: pMesh, life: 1.0 });
    }
    
    // Update existing particles
    for (let i = this.trailParticles.length - 1; i >= 0; i--) {
      const p = this.trailParticles[i];
      p.life -= dt * 2;
      p.mesh.position.z += currentSpeed * dt * 0.5; // move slower than obstacles
      p.mesh.scale.setScalar(p.life);
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.trailParticles.splice(i, 1);
      }
    }
  }

  update(dt, currentSpeed) {
    this.mesh.position.x += (this.targetX - this.mesh.position.x) * 10 * dt;

    const targetBank = (this.mesh.position.x - this.targetX) * -0.2;
    this.mesh.rotation.z += (targetBank - this.mesh.rotation.z) * 10 * dt;

    this.mesh.position.y = 0.5 + Math.sin(Date.now() * 0.005) * 0.1;
    
    this.updateTrail(dt, currentSpeed);
  }
}
