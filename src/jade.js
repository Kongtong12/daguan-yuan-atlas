import { anchors, labels } from "./stops.js";
export const hearths = labels.flatMap((id) => [
  anchors[id][0],
  anchors[id][1] + (id === 3 ? 0.052 : 0.032),
]);
export const jade = `
uniform sampler2D engraving;
uniform vec2 wick[${labels.length}], pointer;
uniform float attention;
uniform vec2 lit;
vec3 mount(vec2 p){
 float haze=noise(p*vec2(3.1,9.)-time*vec2(.017,0.))*.58+.42*noise(p*vec2(11.,23.)-time*.008);
 float body=.27+.52*haze+.12*(1.-p.y)+.09*noise(p*vec2(16.,31.)+time*.019);
 vec3 shade=mix(vec3(.067,.141,.141),vec3(.40,.53,.48),body);
 return mix(shade,shade*vec3(.31,.41,.51),season)+(hash(gl_FragCoord.xy)-.5)*.013;
}
vec3 carve(vec2 p,vec3 base,float wave, float wet){
 vec2 xy=texture(engraving,p).rg*2.-1.;
 vec3 normal=vec3(xy,sqrt(max(0.,1.-dot(xy,xy))));
 vec2 dv=(screen-.5-.43*pointer)*vec2(1.7778,1.);
 float spot=exp(-4.2*dot(dv,dv));
 vec3 L=normalize(vec3(-.65,-.9,.46)+vec3(pointer*.8-dv*.46,0));
 float silk=pow(max(0.,dot(normal,normalize(L+vec3(0.,0.,1.)))),23.);
 float rim=pow(1.-abs(normal.z),2.);
 // Azurite shadows, celadon highlights. The lake keeps its reflected sky.
 float Y=dot(base,vec3(.2126,.7152,.0722));
 vec3 mineral=mix(vec3(Y),base,mix(.93,.85,season)+.19*wet);
 mineral*=mix(vec3(1.,1.01,.994),vec3(1),season);
 mineral.r*=1.-.105*wet*(1.-season);
 mineral=mix(mineral,vec3(.035,.135,.157),.16*(1.-Y)*(1.-season));
 vec3 c=mineral*(.86+.08*spot+.13*max(dot(L,normal),0.));
 c+=vec3(.055,.059,.055)*(1.-smoothstep(.06,.35,p.y))*(1.-season);
 c+=(.12+.88*spot)*vec3(.94,.81,.6)*(.066*silk+.027*rim);
 float shimmer=.5+.5*sin(5.*p.x+time*.63+noise(vec2(32.,87.)*p+vec2(time*.22,-time*.29))*5.);
 c+=vec3(.24,.19,.078)*wet*(.037*shimmer+.24*smoothstep(.63,1.,wave));
 float warmth=0.;
 for(int i=0;i<${labels.length};i++){
   vec2 g=(p-wick[i])*vec2(25.,34.);
   warmth+=max(0.,1.-dot(g,g))*(.56+.38*sin(time*1.52+float(i)*4.));
 }
 vec2 dp=(p-lit)*vec2(14.,23.);
 float hover=attention*max(0.,1.-dot(dp,dp));
 float lamps=smoothstep(.12,.56,base.r-base.b)*(1.-wet);
 float sparkle=sin(hash(floor(p*vec2(230.,120.)))*124.+time*3.);
 c+=vec3(1.,.57,.16)*((warmth*.067+hover*.24)*(.72+lamps)+season*lamps*.094*sparkle);
 return c;
}
`;
