// Draws the village, then finishes the picture like a camera: soft contact shade, depth of field and richer colour.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export class Shot extends Pass {
  constructor(scene, cam) {
    super(); this.needsSwap = false; this.scene = scene; this.cam = cam;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) });
    this.u = { tC: { value: this.rt.texture }, tD: { value: this.rt.depthTexture }, uSize: { value: new THREE.Vector2() }, uTan: { value: 1 }, uFocus: { value: 12 }, uNear: { value: cam.near }, uFar: { value: cam.far } };
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D tC,tD; uniform vec2 uSize; uniform float uTan,uFocus,uNear,uFar;
        float dist(vec2 u){ return uNear*uFar/(uFar-texture2D(tD,u).x*(uFar-uNear)); }
        vec3 pos(vec2 u,float d){ return vec3((u*2.-1.)*vec2(uSize.x/uSize.y,1.)*uTan*d,-d); }
        float blur(float d){ return min(max(0.,abs(d-uFocus)/(d*uFocus)-.011)*uSize.y*.13,uSize.y*.011); }
        void main(){
          vec2 px=1./uSize; float d=dist(vUv), turn=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec3 c=texture2D(tC,vUv).rgb;
          // Depth of field: points on a spiral. Bright points weigh more, so far lights open into soft discs.
          float r=blur(d); if(r>.6){ vec3 sum=c; float w=1.; for(int i=1;i<=22;i++){ float f=float(i), a=f*2.39996+turn*.15, q=sqrt(f/22.)*r; vec2 u=vUv+vec2(cos(a),sin(a))*q*px; float sd=dist(u); vec3 s=texture2D(tC,u).rgb; float k=(sd>d-.6?1.:clamp(blur(sd)-q+1.,0.,1.))*(1.+min(dot(s,vec3(.4)),5.)); sum+=min(s,6.)*k; w+=k; } c=sum/w; }
          // Contact shade: how much of the near space around this point is filled
          if(d<130.){ vec3 P=pos(vUv,d); vec2 ex=vec2(px.x,0.), ey=vec2(0.,px.y); float l=dist(vUv-ex),o=dist(vUv+ex),b=dist(vUv-ey),t=dist(vUv+ey);
            vec3 X=abs(l-d)<abs(o-d)?P-pos(vUv-ex,l):pos(vUv+ex,o)-P, Y=abs(b-d)<abs(t-d)?P-pos(vUv-ey,b):pos(vUv+ey,t)-P, N=normalize(cross(X,Y));
            float R=clamp(.62*uSize.y*.5/(uTan*d),4.,uSize.y*.06), ao=0.; for(int i=0;i<10;i++){ float f=float(i)+.5, a=f*2.39996+turn, q=R*f/10.; vec2 u=vUv+vec2(cos(a),sin(a))*q*px; vec3 v=pos(u,dist(u))-P; float vv=dot(v,v); ao+=max(0.,dot(v,N)-.012-d*.0012)/(vv+.03)*smoothstep(1.1,.3,vv); }
            float lum=dot(c,vec3(.3,.6,.1)); c*=mix(vec3(1.),vec3(.34,.36,.5),clamp(ao*.2,0.,1.)*smoothstep(1.5,.5,lum)*smoothstep(130.,60.,d)); }
          float y=dot(c,vec3(.2126,.7152,.0722)); c=max(vec3(0.),mix(vec3(y),c,1.13)); c*=mix(.86,1.05,smoothstep(.02,.4,y)); gl_FragColor=vec4(c,1.); }`,
    }));
  }
  setSize(w, h) { this.rt.setSize(w, h); this.u.uSize.value.set(w, h); }
  render(r, write, read) {
    this.u.uTan.value = Math.tan((this.cam.fov * Math.PI) / 360);
    r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam); r.setRenderTarget(read); this.quad.render(r);
  }
}
