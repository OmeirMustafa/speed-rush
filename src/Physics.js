import * as THREE from 'three';

export class Physics {
  constructor() {
    this.playerBox = new THREE.Box3();
    this.obstacleBox = new THREE.Box3();
  }

  // Returns collision state: 0 = no collision, 1 = near miss, 2 = crash
  checkCollision(playerMesh, obstacleMesh) {
    this.playerBox.setFromObject(playerMesh);
    
    // Slight padding to the player hitbox to make it fair
    this.playerBox.expandByScalar(-0.1);

    this.obstacleBox.setFromObject(obstacleMesh);

    if (this.playerBox.intersectsBox(this.obstacleBox)) {
      return 2; // Crash
    }

    // Near miss check: expand obstacle box slightly
    this.obstacleBox.expandByScalar(1.5);
    if (this.playerBox.intersectsBox(this.obstacleBox)) {
      // It's in the near miss zone. We also ensure it's roughly passing the player on Z axis
      const playerZ = playerMesh.position.z;
      const obsZ = obstacleMesh.position.z;
      
      // Only count as near miss if it's currently passing alongside
      if (Math.abs(playerZ - obsZ) < 1.0) {
        return 1; // Near miss
      }
    }

    return 0; // Safe
  }
}
