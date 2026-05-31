import * as THREE from 'three';

export class World {
  constructor(scene) {
    this.scene = scene;
    this.obstacles = [];
    
    this.obstacleMaterial = new THREE.MeshStandardMaterial({
      color: 0xff00ea,
      emissive: 0xff00ea,
      emissiveIntensity: 0.8,
      roughness: 0.1,
      metalness: 0.1
    });

    this.groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x111122,
      roughness: 0.9,
      metalness: 0.1
    });

    this.gridHelper = new THREE.GridHelper(100, 100, 0x00f3ff, 0x00f3ff);
    this.gridHelper.position.y = 0.01;
    this.gridHelper.material.opacity = 0.2;
    this.gridHelper.material.transparent = true;
    this.scene.add(this.gridHelper);

    const planeGeo = new THREE.PlaneGeometry(100, 200);
    const plane = new THREE.Mesh(planeGeo, this.groundMaterial);
    plane.rotation.x = -Math.PI / 2;
    this.scene.add(plane);

    this.spawnTimer = 0;
    this.zOffset = -50;
  }

  applyTheme(theme) {
    this.obstacleMaterial.color.setHex(theme.colors.obstacle);
    this.obstacleMaterial.emissive.setHex(theme.colors.obstacle);
    this.groundMaterial.color.setHex(theme.colors.ground);
    
    this.gridHelper.material.color.setHex(theme.colors.grid);
  }

  reset() {
    this.obstacles.forEach(obs => {
      this.scene.remove(obs.mesh);
    });
    this.obstacles = [];
    this.spawnTimer = 0;
  }

  clearObstacles(distance) {
    // Clear obstacles that are too close (e.g. within `distance` on Z axis)
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      if (obs.mesh.position.z > -distance) {
        this.scene.remove(obs.mesh);
        this.obstacles.splice(i, 1);
      }
    }
  }

  spawnObstacle() {
    const geo = new THREE.BoxGeometry(1.5, 2, 1.5);
    const mesh = new THREE.Mesh(geo, this.obstacleMaterial);
    
    const lane = Math.floor(Math.random() * 3) - 1;
    const laneWidth = 2.5;
    
    mesh.position.set(lane * laneWidth, 1, this.zOffset);
    
    this.scene.add(mesh);
    this.obstacles.push({ mesh, passed: false });
  }

  update(dt, currentSpeed) {
    const spawnRate = Math.max(0.2, 1.5 - (currentSpeed * 0.02));
    this.spawnTimer += dt;
    if (this.spawnTimer > spawnRate) {
      this.spawnTimer = 0;
      this.spawnObstacle();
    }

    const moveZ = currentSpeed * dt;
    
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.mesh.position.z += moveZ;

      if (obs.mesh.position.z > 5) {
        this.scene.remove(obs.mesh);
        this.obstacles.splice(i, 1);
      }
    }
  }
}
