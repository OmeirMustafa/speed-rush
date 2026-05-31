export const DistortionShader = {
  uniforms: {
    'tDiffuse': { value: null },
    'distortion': { value: 0.0 }, // 0.0 to 1.0
    'time': { value: 0.0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float distortion;
    uniform float time;
    varying vec2 vUv;

    void main() {
      vec2 uv = vUv;
      
      // Center based coordinate system for radial effects
      vec2 p = uv - 0.5;
      
      // Radial warp (barrel distortion)
      float r = length(p);
      float warpAmount = distortion * 0.5;
      uv = uv + p * warpAmount * r;
      
      // Chromatic aberration (offset R and B channels radially based on distortion)
      float caAmount = distortion * 0.05 * r;
      vec2 uvR = uv - p * caAmount;
      vec2 uvB = uv + p * caAmount;

      float rCol = texture2D(tDiffuse, uvR).r;
      float gCol = texture2D(tDiffuse, uv).g;
      float bCol = texture2D(tDiffuse, uvB).b;
      
      vec3 color = vec3(rCol, gCol, bCol);
      
      // Vignette effect
      float vignette = smoothstep(1.0, 0.4, r * (1.0 + distortion * 1.5));
      color *= vignette;
      
      gl_FragColor = vec4(color, 1.0);
    }
  `
};
