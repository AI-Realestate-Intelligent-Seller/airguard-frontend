/** Close-up water with a fixed viewing angle, damped impact ripples and a retreating meniscus.
 * The reveal boundary is a shoreline, never a moving ocean horizon.
 */
const VERT = `attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uAge, uHz, uCx, uCy, uHw, uDepth, uDark;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float surface(vec2 p) {
  // Different wavelengths and directions avoid a repeating, striped ocean texture.
  float h=0.012*sin(dot(p,vec2(5.2,3.1))+uTime*0.55);
  h+=0.007*sin(dot(p,vec2(-8.1,5.8))-uTime*0.8);
  h+=0.004*(noise(p*24.0+uTime*0.12)-0.5);
  vec2 origin=vec2(uCx*uRes.x/uRes.y,uCy*1.35);
  float r=length((p-origin)*vec2(1.0,0.82));
  float front=uAge*0.55;
  float envelope=exp(-pow((r-front)*8.0,2.0))*exp(-uAge*0.85);
  h+=0.028*sin(r*60.0-uAge*24.0)*envelope;
  return h;
}
void main() {
  vec2 uv=vec2(gl_FragCoord.x/uRes.x,1.0-gl_FragCoord.y/uRes.y);
  float aspect=uRes.x/uRes.y;
  // The irregular edge moves independently from the fixed surface coordinates.
  float shore=0.010*sin(uv.x*13.0+uTime*0.65)+0.006*sin(uv.x*29.0-uTime*0.4);
  shore+=0.008*(noise(vec2(uv.x*18.0,uTime*0.25))-0.5);
  float d=uv.y-uHz-shore;
  float edgeAlpha=smoothstep(-0.003,0.010,d);
  vec2 spread=(uv-vec2(uCx,uCy))/vec2(max(uHw,0.001),max(uDepth,0.001));
  float reach=length(spread);
  float spreadAlpha=1.0-smoothstep(0.92,1.0,reach);
  float alpha=edgeAlpha*spreadAlpha;
  if(alpha<0.002) discard;
  vec2 p=vec2(uv.x*aspect,uv.y*1.35);
  float e=0.0025;
  float h=surface(p);
  vec3 n=normalize(vec3((h-surface(p+vec2(e,0)))/e,(h-surface(p+vec2(0,e)))/e,1.0));
  vec3 view=normalize(vec3(0.0,-0.45,1.0));
  vec3 light=normalize(vec3(-0.4,-0.65,1.0));
  float fres=0.02+0.98*pow(1.0-max(dot(n,view),0.0),5.0);
  float spec=pow(max(dot(n,normalize(light+view)),0.0),90.0);
  float broad=pow(max(dot(n,normalize(light+view)),0.0),12.0);
  float depth=smoothstep(0.0,0.16,d);
  vec3 shallow=mix(vec3(0.85,0.93,0.96),vec3(0.13,0.24,0.32),uDark);
  vec3 deep=mix(vec3(0.46,0.68,0.78),vec3(0.06,0.13,0.21),uDark);
  vec3 col=mix(shallow,deep,depth*0.68);
  // Subtle refracted light on a shallow bed, with no hard horizon or foam wall.
  float caustic=pow(max(0.0,sin(p.x*39.0+n.x*3.0+uTime*0.3)*sin(p.y*32.0+n.y*3.0-uTime*0.2)),8.0);
  col+=vec3(0.14,0.17,0.18)*caustic*(1.0-uDark*0.75)*0.45;
  vec3 sky=mix(vec3(0.94,0.97,0.99),vec3(0.40,0.54,0.68),uDark);
  col=mix(col,sky,clamp(fres*0.65+broad*0.1,0.0,0.7));
  col+=sky*spec*0.38;
  float lip=exp(-abs(d-0.004)*450.0);
  float broken=noise(vec2(uv.x*85.0,uTime*0.5));
  col=mix(col,sky,lip*(0.25+0.35*broken));
  alpha*=0.94;
  gl_FragColor=vec4(col*alpha,alpha);
}`;

export type Sea = {
  resize: (w: number, h: number) => void;
  render: (o: { time: number; age: number; edge: number; cx: number; cy: number; hw: number; depth: number }) => void;
  dispose: () => void;
};
export function mountSea(canvas: HTMLCanvasElement, dark: boolean): Sea | null {
  const gl=canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
  if(!gl || gl.isContextLost()) return null;
  const compile=(type: number, source: string) => {
    const s=gl.createShader(type);
    if(!s) return null;
    gl.shaderSource(s,source); gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
    return s;
  };
  const vert=compile(gl.VERTEX_SHADER,VERT), frag=compile(gl.FRAGMENT_SHADER,FRAG);
  if(!vert || !frag) { if(vert) gl.deleteShader(vert); if(frag) gl.deleteShader(frag); return null; }
  const prog=gl.createProgram();
  if(!prog) { gl.deleteShader(vert); gl.deleteShader(frag); return null; }
  gl.attachShader(prog,vert); gl.attachShader(prog,frag); gl.linkProgram(prog);
  gl.deleteShader(vert); gl.deleteShader(frag);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) { gl.deleteProgram(prog); return null; }
  gl.useProgram(prog);
  const buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(prog,"aPos"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const uniform=(name: string)=>gl.getUniformLocation(prog,name);
  const res=uniform("uRes"), time=uniform("uTime"), age=uniform("uAge"), edge=uniform("uHz"), cx=uniform("uCx"), cy=uniform("uCy"), hw=uniform("uHw"), depth=uniform("uDepth");
  gl.uniform1f(uniform("uDark"),dark ? 1 : 0);
  return {
    resize(w,h) {
      const scale=Math.min(devicePixelRatio,1.5)*(w<768 ? 0.8 : 1);
      canvas.width=Math.max(1,Math.round(w*scale)); canvas.height=Math.max(1,Math.round(h*scale));
      gl.viewport(0,0,canvas.width,canvas.height); gl.uniform2f(res,canvas.width,canvas.height);
    },
    render(o) {
      gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(time,o.time); gl.uniform1f(age,o.age); gl.uniform1f(edge,o.edge);
      gl.uniform1f(cx,o.cx); gl.uniform1f(cy,o.cy); gl.uniform1f(hw,o.hw); gl.uniform1f(depth,o.depth);
      gl.drawArrays(gl.TRIANGLES,0,3);
    },
    dispose() { gl.deleteBuffer(buf); gl.deleteProgram(prog); },
  };
}
