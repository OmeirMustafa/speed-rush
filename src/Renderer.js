import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { DistortionShader } from './DistortionShader.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    
    this.scene.fog = new THREE.FogExp2(0x050510, 0.015);

    this.baseFov = 75;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, window.innerWidth / window.innerHeight, 0.1, 150);
    this.camera.position.set(0, 4, 8);
    this.camera.lookAt(0, 0, -10);

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    this.composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.85, 
      0.4, 
      0.85 
    );
    this.composer.addPass(this.bloomPass);

    // Add Custom Distortion Pass
    this.distortionPass = new ShaderPass(DistortionShader);
    this.composer.addPass(this.distortionPass);

    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    this.scene.add(this.ambientLight);

    this.dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    this.dirLight.position.set(10, 20, 10);
    this.scene.add(this.dirLight);

    this.initSpeedLines();

    window.addEventListener('resize', this.onWindowResize.bind(this));
  }

  initSpeedLines() {
    const lineGeo = new THREE.BoxGeometry(0.05, 0.05, 5);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0 });
    
    this.lines = new THREE.InstancedMesh(lineGeo, lineMat, 50);
    this.lineData = [];
    
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 50; i++) {
      // Position lines around the edges of the screen
      const r = 5 + Math.random() * 5;
      const theta = Math.random() * Math.PI * 2;
      const z = -10 - Math.random() * 20;
      
      dummy.position.set(Math.cos(theta) * r, Math.sin(theta) * r, z);
      dummy.updateMatrix();
      this.lines.setMatrixAt(i, dummy.matrix);
      
      this.lineData.push({ x: dummy.position.x, y: dummy.position.y, z: dummy.position.z });
    }
    this.lines.instanceMatrix.needsUpdate = true;
    
    // Parent to camera so they always move with the view
    this.camera.add(this.lines);
    this.scene.add(this.camera);
  }

  setDistortion(level, dt) {
    // Clamp level 0 to 1
    const clampedLevel = Math.max(0, Math.min(1, level));
    
    // Update Shader Uniforms
    this.distortionPass.uniforms['distortion'].value = clampedLevel;
    this.distortionPass.uniforms['time'].value += dt;

    // Dynamic FOV
    const targetFov = this.baseFov + (clampedLevel * 45); // FOV scales up to 120
    this.camera.fov += (targetFov - this.camera.fov) * 5 * dt;
    this.camera.updateProjectionMatrix();

    // Update Speed Lines
    this.lines.material.opacity = clampedLevel * 0.8;
    const speed = 20 + (clampedLevel * 50);
    
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 50; i++) {
      const data = this.lineData[i];
      data.z += speed * dt;
      if (data.z > 5) {
        data.z = -20 - Math.random() * 10;
      }
      
      dummy.position.set(data.x, data.y, data.z);
      dummy.updateMatrix();
      this.lines.setMatrixAt(i, dummy.matrix);
    }
    this.lines.instanceMatrix.needsUpdate = true;
  }

  applyTheme(theme) {
    this.scene.fog.color.setHex(theme.colors.fog);
    this.bloomPass.strength = theme.colors.bloom;
    
    // Convert hex to CSS string for UI syncing
    const fogColorHex = '#' + theme.colors.fog.toString(16).padStart(6, '0');
    document.documentElement.style.setProperty('--dark-bg', fogColorHex);
    
    // Tint speed lines to match theme
    this.lines.material.color.setHex(theme.colors.player);
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.composer.setSize(window.innerWidth, window.innerHeight);
  }

  render() {
    this.composer.render();
  }
}
