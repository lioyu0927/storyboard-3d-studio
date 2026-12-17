import * as THREE from 'three';

export const dofVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const dofFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D tColor;
  uniform sampler2D tDepth;
  uniform vec2 uResolution;
  uniform float uNear;
  uniform float uFar;
  uniform float uFocalLength;
  uniform float uFStop;
  uniform float uFocusDistance;
  uniform float uFrameWidthPx;
  uniform bool uDofEnabled;
  uniform int uPostMode; // 0: color+dof, 1: depth map, 2: storyboard sketch

  varying vec2 vUv;

  float getLinearDepth(vec2 uv) {
    float z_ndc = texture2D(tDepth, clamp(uv, 0.001, 0.999)).x * 2.0 - 1.0;
    return (2.0 * uNear * uFar) / max(uFar + uNear - z_ndc * (uFar - uNear), 0.0001);
  }

  float getBlurPx(float linearDepth) {
    if (!uDofEnabled) return 0.0;
    float f = uFocalLength * 0.001;
    float s1 = max(uFocusDistance, f + 0.05);
    float s2 = max(linearDepth, 0.05);
    float cocSensor = abs(s2 - s1) / s2 * ((f * f) / (max(uFStop, 0.7) * (s1 - f)));
    return clamp((cocSensor / 0.036) * uFrameWidthPx, 0.0, 24.0);
  }

  float luma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
  }

  void main() {
    float centerDepth = getLinearDepth(vUv);

    // Mode 1: AI ControlNet Depth Map (bright foreground -> dark background)
    if (uPostMode == 1) {
      float maxD = 38.0;
      float minD = 0.7;
      float normD = clamp(1.0 - (centerDepth - minD) / (maxD - minD), 0.0, 1.0);
      // Slight gamma curve for better ControlNet depth separation
      float d = pow(normD, 1.35);
      gl_FragColor = vec4(vec3(d), 1.0);
      return;
    }

    vec4 centerSample = texture2D(tColor, vUv);
    vec3 finalColor = centerSample.rgb;

    // Physical DoF Bokeh (40-tap Golden-Angle Vogel Disk)
    float centerBlur = getBlurPx(centerDepth);
    if (uDofEnabled && centerBlur > 0.35) {
      vec3 acc = centerSample.rgb;
      float totalWeight = 1.0;
      vec2 texel = 1.0 / uResolution;
      const int SAMPLES = 40;
      const float GOLDEN_ANGLE = 2.39996323;

      for (int i = 0; i < SAMPLES; i++) {
        float fi = float(i);
        float r = sqrt((fi + 0.5) / float(SAMPLES));
        float theta = fi * GOLDEN_ANGLE;
        vec2 offset = vec2(cos(theta), sin(theta)) * r * centerBlur * texel;
        vec2 sampleUv = clamp(vUv + offset, 0.001, 0.999);

        float sampleDepth = getLinearDepth(sampleUv);
        float sampleBlur = getBlurPx(sampleDepth);
        vec3 sampleCol = texture2D(tColor, sampleUv).rgb;

        // Prevent sharp foreground from bleeding onto distant blurred background
        float weight = (sampleDepth >= centerDepth - 0.15) ? 1.0 : clamp(sampleBlur / max(centerBlur, 0.001), 0.15, 1.0);
        acc += sampleCol * weight;
        totalWeight += weight;
      }
      finalColor = acc / totalWeight;
    }

    // Mode 2: Storyboard Sketch (cel-shaded ink on warm paper)
    if (uPostMode == 2) {
      vec2 texel = 1.25 / uResolution;
      float dN = getLinearDepth(vUv + vec2(0.0, texel.y));
      float dS = getLinearDepth(vUv - vec2(0.0, texel.y));
      float dE = getLinearDepth(vUv + vec2(texel.x, 0.0));
      float dW = getLinearDepth(vUv - vec2(texel.x, 0.0));

      float depthEdge = (abs(dN - dS) + abs(dE - dW)) / max(centerDepth * 0.12, 0.08);

      float lN = luma(texture2D(tColor, vUv + vec2(0.0, texel.y)).rgb);
      float lS = luma(texture2D(tColor, vUv - vec2(0.0, texel.y)).rgb);
      float lE = luma(texture2D(tColor, vUv + vec2(texel.x, 0.0)).rgb);
      float lW = luma(texture2D(tColor, vUv - vec2(texel.x, 0.0)).rgb);
      float lumaEdge = (abs(lN - lS) + abs(lE - lW)) * 2.2;

      float edge = smoothstep(0.32, 0.78, max(depthEdge, lumaEdge));

      // Quantize lighting into 4 storyboard tones
      float lum = luma(pow(max(finalColor, 0.0), vec3(1.0 / 2.2)));
      float tone = lum > 0.72 ? 0.96 : (lum > 0.48 ? 0.78 : (lum > 0.28 ? 0.56 : 0.32));
      vec3 paper = vec3(0.96, 0.94, 0.90) * tone;
      vec3 ink = vec3(0.08, 0.09, 0.11);
      gl_FragColor = vec4(mix(paper, ink, edge), 1.0);
      return;
    }

    gl_FragColor = vec4(finalColor, 1.0);
    #include <colorspace_fragment>
  }
`;

export function createDofPostMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: dofVertexShader,
    fragmentShader: dofFragmentShader,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tColor: { value: null },
      tDepth: { value: null },
      uResolution: { value: new THREE.Vector2(1280, 720) },
      uNear: { value: 0.1 },
      uFar: { value: 180 },
      uFocalLength: { value: 50 },
      uFStop: { value: 2.8 },
      uFocusDistance: { value: 6.0 },
      uFrameWidthPx: { value: 1280 },
      uDofEnabled: { value: true },
      uPostMode: { value: 0 },
    },
  });
}
