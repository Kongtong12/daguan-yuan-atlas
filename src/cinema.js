import { atlas, sampling } from "./atlas.js";
import { inscribe } from "./plaques.js";
import { jade, hearths } from "./jade.js";
import { fieldFor, frame, motion, projector } from "./camera.js";
import { reel } from "./reel.js";
import registration from "./registration.json";

const vertex = `#version 300 es
out vec2 screen;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2);
 gl_Position=vec4(p*2.-1.,0.,1.);
 screen=vec2(p.x,1.-p.y);
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 screen;
out vec4 outColor;
uniform sampler2D day,night,depth;
uniform int act,house;
uniform sampler2D filmSun,filmMoon,maskSun,maskMoon;
uniform bvec2 activeFilm;
uniform float coreWidth;
uniform bool curved;
uniform float mist;
uniform vec4 glint;
uniform vec2 focus,span,delta,aperture;
uniform vec3 offsetX, offsetY;
uniform float time,season,opacity,defocus;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);
 u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
${jade}
${sampling}
float pool(vec2 uv,vec2 at,vec2 radii){
 vec2 p=(uv-at)/radii;
 return 1.-smoothstep(.42,1.,dot(p,p));
}
float dust(vec2 p,float t){
 p+=vec2(.11*sin(t*.48+p.y*.41),-.079*t);
 vec2 i=floor(p); float k=hash(i);
 vec2 q=fract(p)-.2-.6*vec2(k,hash(i+19.));
 return (1.-smoothstep(.0,.027,length(q)))*smoothstep(.62,.98,k)*(.52+.48*sin(t+k*123.));
}
float rain(vec2 p,float speed){
 p.x+=p.y*.105;
 vec2 q=p*vec2(135,7);
 q.y-=time*speed+hash(vec2(floor(q.x),1.))*35.;
 float r=hash(floor(q));vec2 f=fract(q);
 return smoothstep(.7,1.,r)*(1.-smoothstep(.001,.066,abs(f.x-.1-.8*hash(floor(q)+6.))))*(1.-smoothstep(.01,.19,abs(f.y-.5)));
}
vec3 readFilm(sampler2D tex,vec2 p,float z){
 if(defocus<=0.)return texture(tex,p).rgb;
 vec2 k=vec2(.00079,.0014)*(1.+abs(z-.55))*defocus;
 return .25*(texture(tex,p+k).rgb+texture(tex,p-k).rgb+texture(tex,p+vec2(k.x,-k.y)).rgb+texture(tex,p-vec2(k.x,-k.y)).rgb);
}
float snow(vec2 p,float t){
 p+=vec2(.29*sin(t*.73+p.y*.23),-t*.69);
 vec2 id=floor(p);
 vec2 a=fract(p)-.16-.68*vec2(hash(id),hash(id+3.));
 float r=hash(id+2.);
 return (.18+.65*r)*(1.-smoothstep(.0,.016+.049*r,length(a)))*smoothstep(.41,.78,r);
}
// Masks encode a feathered natural region and its temporal mean luminance.
 // Add the changing light only. Never substitute a downsampled frame for detail.
// The engraved depth, light mattes and registration all refer to the
// original photograph, underneath the added sky.
float originalY(float y){return house==4?y*1.1-.1:y;}
float movingLight(sampler2D clip,sampler2D mask,vec2 uv){
 vec2 v=vec2((uv.x-.5)/coreWidth+.5,originalY(uv.y));
 if(v.x<=0.||v.x>=1.||v.y<0.)return 0.;
 vec2 matte=texture(mask,v).rg;
 float l=dot(texture(clip,v).rgb,vec3(.299,.587,.114));
 return clamp(l-matte.g,-.27,.27)*matte.r*.80;
}
vec3 printFilm(vec3 c,vec2 p){
 float t=time;
 vec2 film=p*vec2(1.77778,1.);

 float flicker=.45*sin(4.4*t)+.3*sin(7.3*t+2.)+.25*sin(11.9*t);
 if(act==4){
  // Modulate the light in permitted areas only. Rigid details use the still texels.
  float breath=.5+.5*sin(1.31*t+.13*sin(.62*t));
  float soft=pool(p,vec2(.31,.39),vec2(.55,.46));
  c+=soft*(.014*breath*vec3(1.,.84,.63)+season*(flicker*.017+.014)*vec3(1.,.61,.24));
  c+=season*vec3(1.,.73,.4)*.105*dust(film*19.+1.8,t*.57);
 }
 if(house==7){
  float flakes=snow(film*19.,t)+snow(film*31.,t*1.4)+snow(film*49.,t*1.88);
  float ember=pool(p,vec2(.70,.59),vec2(.048,.093));
  c+=vec3(.6,.68,.74)*flakes+vec3(.13,.068,.024)*ember*flicker;
 }
 if(season<1.){
  float motes=dust(film*24.,t)+.43*dust(film*36.+9.,t*1.27);
  c+=(1.-season)*vec3(1.,.89,.65)*.09*motes;
 }
 if(season>0.){
  if(house==1){
    float outside=1.;
    vec2 lamp=vec2(.566,.518);
    if(act==2){lamp=vec2(.915,.153);outside=1.-smoothstep(.645,.71,p.x);}
    if(act==3){lamp=vec2(.434,.47);outside=1.-.9*pool(p,vec2(.504,.471),vec2(.12,.168));}
    if(act==4){
     lamp=vec2(.12,.516);
     outside=smoothstep(.129,.175,p.x)*(1.-smoothstep(.34,.39,p.x))*(1.-smoothstep(.411,.462,p.y));
    }
    float drop=outside*(rain(film,6.2)+.54*rain(film*1.7+8.,7.5));
    float glow=pool(p,lamp,vec2(.085,.142));
    if(act==2)glow+=.7*pool(p,vec2(.873,.397),vec2(.044,.077));
    c+=season*(drop*vec3(.132,.16,.18)+glow*flicker*vec3(.052,.035,.014));
  }else if(house==3||house==5){
   float outside=act==4?(1.-smoothstep(.27,.32,p.x))*(1.-smoothstep(.38,.5,p.y)):act==3?1.-smoothstep(.03,.09,p.x):1.;
   c+=season*outside*vec3(.39,.44,.49)*(snow(film*22.,t)+snow(film*39.,t*1.4));
  }
  if(house!=1){
   float candle=smoothstep(.09,.51,c.r-c.b);
   c+=season*vec3(.068,.039,.015)*candle*(flicker+.33*sin(t*5.2+floor(20.*p.x)));
  }
  if((house==4||house==6)&&p.y>.62 && p.x>.13){
    c+=vec3(.042,.054,.063)*season*smoothstep(.68,.97,sin(p.y*530.+.67*t+noise(p*51.+t*.32)*6.));
  }
 }
 float grain=hash(gl_FragCoord.xy+floor(60.*t)*vec2(3.17,1.61))-.5;
 return c+grain*.009;
}
void main(){
 vec2 local=vec2(screen.x,(screen.y-aperture.x)/aperture.y+.5);
 if(act!=0&&(local.y<0.||local.y>1.)){outColor=vec4(.043,.082,.077,opacity);return;}
 vec2 ray=local-.5;
 if(curved){
   float a=ray.x*1.04;
   ray=vec2(atan(a)/1.04,ray.y*inversesqrt(1.+a*a));
 }
 vec2 q=focus+ray*span;
 if(act!=0&&(q.x<0.||q.x>1.)){outColor=vec4(.043,.082,.077,opacity);return;}
 if(act==0){
  q+=(local-.5)*span*dot(local-.5,pointer)*.022;
  if(min(q.x,q.y)<0.||max(q.x,q.y)>1.){outColor=vec4(mount(screen),opacity);return;}
 }
 vec2 centerUV=vec2((q.x-.5)/coreWidth+.5,originalY(q.y));
 float z=texture(depth,centerUV).r;
 vec2 p=q+delta*(.56+.44*z);
 float wet=act==0?texture(engraving,p).b:0.;
 float wave=0.;
 if(wet>.0){
  wave=sin(p.y*620.+time*2.6+sin(p.x*69.-time)*2.1+noise(p*vec2(80,70))*6.);
  wave*=sin(p.x*112.+p.y*190.-time*1.5);
  p.y+=wet*wave*.00044;
 }
 float shimmer=0.;
 if(glint.w>0.){
  vec2 d=p-glint.xy;
  float r=length(d*vec2(1.778/coreWidth,1.));
  float ph=glint.z;
  float amp=sin(ph*3.14159);
  float ring=exp(-pow(abs(r-.22*ph)*36.,2.));
  shimmer=amp*(.65*ring+.68*exp(-r*14.));
  if(glint.w==2.||glint.w==4.){
    float restrictArea=glint.w==2.?1.-smoothstep(.044,.068,abs(d.x)):smoothstep(.77,.85,p.y);
    p.y+=.0042*restrictArea*sin(r*137.-ph*23.)*amp*exp(-r*7.);
    shimmer*=restrictArea;
  }
  if(glint.w==3.)shimmer*=1.+.5*sin(ph*44.);
 }
 vec3 c=vec3(0);
 if(season<1.){
   c=readFilm(day,p,z); if(act==0)c=refine(c,p,0);
   if(activeFilm.x)c+=movingLight(filmSun,maskSun,p);
 }
 if(season>0.){
  vec3 a=vec3((p.x-.5)/coreWidth+.5,originalY(p.y),1.);
  // During the transition bring the night image into register. At an indoor
  // endpoint the original texel centres must coincide with the output grid.
  float registration=act==4?1.-smoothstep(.42,1.,season):1.;
  vec2 b=p+float(act!=0)*registration*vec2(coreWidth*dot(a,offsetX),dot(a,offsetY)/(house==4?1.1:1.));
  vec3 moon=readFilm(night,b,z); if(act==0)moon=refine(moon,p,1);
  if(activeFilm.y)moon+=movingLight(filmMoon,maskMoon,b);
  c=mix(c,moon,season);
 }
 c+=vec3(.055,.057,.049)*wet*smoothstep(.51,1.,wave);
 if(act==0){
  c=carve(p,c,wave,wet);
  vec2 edge=min(q,1.-q);
  float nearBorder=min(edge.x,edge.y*1.55);
  if(nearBorder<.15){
    float n=noise(p*vec2(8.,20.)+time*.019);
    float m=noise(p*vec2(17.,46.)-time*.016);
    float air=smoothstep(.0,.104+.068*(n-.34)+.054*(m-.5),nearBorder);
    c=mix(mount(screen),c,air);
  }
 }else{
  vec2 v=vec2((p.x-.5)/coreWidth+.5,originalY(p.y));
  float zone=mix(texture(maskSun,v).r,texture(maskMoon,v).r,season);
  c=mix(c,printFilm(c,v),zone);
  // Under an open sky keep some reflected light in the shadows. Protect
  // the original, separately lit indoor plates at native resolution.
  if(act!=4){
    float light=dot(c,vec3(.213,.715,.072));
    vec3 sky=mix(c,vec3(light),.085)*vec3(.98,1.,1.015);
    sky+=vec3(.028,.033,.032)*(1.-smoothstep(.04,.58,light));
    sky-=vec3(.044)*smoothstep(.66,1.,light);
    c=mix(c,sky,.88*(1.-season));
  }
  c+=shimmer*(glint.w==2.?vec3(.17,.21,.23):vec3(.28,.165,.043));
 }
 if(mist>0.){
  float fog=noise(screen*vec2(3.,6.)+vec2(time*.4,.0))+.5*noise(screen*14.+time*.31);
  c=mix(c,vec3(.73,.798,.74)*(.69+.23*fog),mist*smoothstep(-.11,1.45,fog));
 }
 outColor=vec4(c,opacity);
}`;

function programFor(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  return Object.fromEntries(
    Array.from(
      { length: gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) },
      (_, i) => {
        const name = gl.getActiveUniform(program, i).name;
        return [name, gl.getUniformLocation(program, name)];
      },
    ),
  );
}
async function normalMap(url = "./scenes/jade-normal.webp") {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}
async function extendSky(image, period) {
  const sky = await normalMap("./roof-" + period + ".webp");
  const canvas = document.createElement("canvas");
  canvas.width = 3456;
  canvas.height = 1584;
  const c = canvas.getContext("2d");
  c.drawImage(sky, 0, 0, 3456, 184);
  const fade = c.createLinearGradient(0, 144, 0, 184);
  fade.addColorStop(0, "#fff");
  fade.addColorStop(1, "#fff0");
  c.globalCompositeOperation = "destination-in";
  c.fillStyle = fade;
  // destination-in discards pixels outside the path too. Cover the entire sky.
  c.fillRect(0, 0, 3456, 184);
  c.globalCompositeOperation = "destination-over";
  c.drawImage(image, 0, 144);
  return canvas;
}
async function loadSource(name) {
  const base = "./scenes/" + name;
  const img = new Image();
  img.src = base + ".webp";
  const [buffer] = await Promise.all([
    fetch(base + ".r8").then((res) => res.arrayBuffer()),
    img.decode(),
  ]);
  if (buffer.byteLength !== 512 * 288) throw Error(name);
  return {
    img: name.startsWith("qinfang_")
      ? await extendSky(img, name.slice(8))
      : await inscribe(name, img),
    z: new Uint8Array(buffer),
  };
}
export function cinema(canvas, invalidate = () => {}) {
  let still = false;
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    depth: false,
    antialias: false,
    stencil: false,
  });
  const ctx = gl ? null : canvas.getContext("2d");
  canvas.dataset.backend = gl ? "webgl2" : "static";
  const u = gl && programFor(gl);
  if (gl) {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const [i, key] of [
      "day",
      "night",
      "depth",
      "engraving",
      "filmSun",
      "filmMoon",
      "maskSun",
      "maskMoon",
      "details",
      "pages",
    ].entries())
      gl.uniform1i(u[key], i);
  }
  function texture(data, field = false) {
    if (!gl) return data;
    const tex = gl.createTexture(),
      target = gl.TEXTURE_2D;
    gl.bindTexture(target, tex);
    for (const coord of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(target, coord, gl.CLAMP_TO_EDGE);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (field)
      gl.texImage2D(
        target,
        0,
        gl.R8,
        512,
        288,
        0,
        gl.RED,
        gl.UNSIGNED_BYTE,
        data,
      );
    else gl.texImage2D(target, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return tex;
  }
  async function load(scene) {
    const { act, name, key, loops } = scene;
    const films = loops.map((id) => (gl ? reel(id, gl) : null));
    const textures = [];
    const print = act ? null : atlas(gl, canvas, invalidate);
    function dispose() {
      print?.dispose();
      films.forEach((f) => f?.dispose());

      if (gl) new Set(textures).forEach((tex) => tex && gl.deleteTexture(tex));
    }
    try {
      const [sun, moon, map, masks] = await Promise.all([
        loadSource(name + "_day"),
        loadSource(name + "_night"),
        act ? null : normalMap(),
        Promise.all(
          loops.map((id) =>
            id && gl ? normalMap("./movies/" + id + ".webp") : null,
          ),
        ),
        ...films.map((f) => f?.ready),
      ]);
      const z = fieldFor(act, sun.z, moon.z, key);
      textures.push(
        texture(sun.img),
        texture(moon.img),
        texture(z, true),
        map && texture(map),
        null,
        null,
        masks[0] && texture(masks[0]),
        masks[1] && texture(masks[1]),
      );
      // A season without an offline film reuses the geometry mask for shader
      // effects only. Its video sampler never receives the other season.
      textures[6] ??= textures[7];
      textures[7] ??= textures[6];
      const house =
        {
          xiao: 1,
          yi: 2,
          heng: 3,
          qinfang: 4,
          longcui: 5,
          ziling: 6,
          luxue: 7,
        }[key] || 0;
      return {
        ...scene,
        z,
        textures,
        print,
        films,

        house,
        dispose,
        play(night, freeze = false, blend = false) {
          films.forEach((f, i) => {
            if (freeze || (!blend && i !== Number(night))) f?.pause();
            else f?.play();
          });
        },
      };
    } catch (e) {
      dispose();
      throw e;
    }
  }
  function draw(
    shot,
    box,
    view,
    time,
    season,
    opacity = 1,
    push = 1,
    defocus = 0,

    mist = 0,
  ) {
    const { act, z, films } = shot;
    const textures = [...shot.textures];
    let movie = "";
    for (let i = 0; i < films.length; i++) {
      if (still || !films[i] || (i ? season === 0 : season === 1)) continue;
      const picture = films[i].picture();
      if (picture) {
        textures[4 + i] = picture;
        movie = shot.loops[i];
      }
    }
    canvas.dataset.movie = movie;
    const delta = gl && !box.flat ? motion(act, ...view) : [0, 0];
    const [w, h] = box.size.map((n) => n * push),
      [x, y] = box.focus;

    const width = shot.print?.frame(box, season) || 0;
    if (gl) {
      gl.uniform1f(u.resolution, width);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(
        u.aperture,
        box.mid[1] / innerHeight,
        box.height / innerHeight,
      );
      textures.forEach((tex, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, tex || textures[0]);
      });
      gl.uniform1i(u.act, act);
      gl.uniform1i(u.house, shot.house);
      gl.uniform2i(u.activeFilm, Number(!!textures[4]), Number(!!textures[5]));
      gl.uniform1i(u.curved, Number(!!box.travel));
      gl.uniform1f(u.coreWidth, shot.wide ? 2560 / 3456 : 1);
      gl.uniform1f(u.mist, mist);
      const e = shot.effect;
      if (e && !still)
        gl.uniform4f(
          u.glint,
          ...e.pos,
          Math.min(
            1,
            (performance.now() - e.start) / (e.mode === 2 ? 900 : 630),
          ),
          e.mode,
        );
      else gl.uniform4f(u.glint, 0, 0, 0, 0);
      gl.uniform2f(u.focus, x, y);
      gl.uniform2f(u.span, innerWidth / w, box.height / h);
      gl.uniform2fv(u.delta, delta);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.season, season);
      gl.uniform1f(u.opacity, opacity);
      gl.uniform1f(u.defocus, defocus);
      {
        gl.uniform2fv(u.pointer, view);
        gl.uniform2fv(u["wick[0]"], hearths);
        const marker =
          !act &&
          document.querySelector(
            ".pin:is(:hover,:focus-visible), .pin.selected",
          );
        let spot = marker?.dataset?.pos.split(",").map(Number);
        if (spot) shot.lit = [spot[0], spot[1] + 0.034];
        shot.glow = (shot.glow || 0) * 0.86 + (spot ? 0.14 : 0);
        gl.uniform2fv(u.lit, shot.lit || [0, 0]);
        gl.uniform1f(u.attention, shot.glow);
        const { offset } = registration[shot.name];
        gl.uniform3fv(u.offsetX, offset[0]);
        gl.uniform3fv(u.offsetY, offset[1]);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else {
      ctx.save();
      ctx.scale(canvas.width / innerWidth, canvas.height / innerHeight);
      ctx.beginPath();
      ctx.rect(0, box.mid[1] - box.height / 2, innerWidth, box.height);
      ctx.clip();
      const args = [box.mid[0] - w * x, box.mid[1] - h * y, w, h];
      ctx.globalAlpha = opacity;
      ctx.drawImage(textures[0], ...args);
      shot.print?.paint(ctx, 0, width, args);
      if (season) {
        ctx.globalAlpha = opacity * season;
        ctx.drawImage(textures[1], ...args);
        shot.print?.paint(ctx, 1, width, args);
      }
      ctx.restore();
    }
    canvas.dataset.uv = Math.hypot(...delta).toFixed(6);
    return projector(
      box,
      z,
      delta,
      !act && gl ? view : null,
      !!gl && !!box.travel,
    );
  }
  function begin(reducedMotion = false) {
    still = reducedMotion;
    const d = Math.min(devicePixelRatio, 2560 / innerWidth, 2560 / innerHeight);
    const w = Math.round(innerWidth * d),
      h = Math.round(innerHeight * d);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (gl) {
      gl.clearColor(0.043, 0.082, 0.077, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    } else {
      ctx.fillStyle = "#0b1514";
      ctx.fillRect(0, 0, w, h);
    }
  }
  return {
    begin,
    load,
    draw,
    layout: (scene, zoom, center, layer) =>
      frame(
        scene.act,
        innerWidth,
        innerHeight,
        zoom,
        center,
        layer,
        document.body.classList.contains("clear"),
        scene,
      ),
  };
}
