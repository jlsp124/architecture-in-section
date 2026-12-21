// The study uses authored display colours throughout (including the backplate).
// The glTF reader converts the standard linear material inputs to sRGB once.
export const common = /* glsl */ `
uniform float night;
uniform float summer;
uniform float hoist;
uniform mat4 sunMatrix;
uniform sampler2D sunDepth;
uniform float texel;
float sunVisibility(vec3 pos){
  vec3 q=(sunMatrix*vec4(pos,1.)).xyz*.5+.5;
  if (max(abs(q.x-.5),abs(q.y-.5))>=.498 || night>=.99 || hoist>.5) return 1.;
  float sun=0.;
  for(int i=0;i<=1;i++)for(int j=0;j<=1;j++){
    vec2 offset=(vec2(float(i),float(j))-.5)*texel;
    sun+=step(q.z-.00019,textureLod(sunDepth,q.xy+offset,0.).r);
  }
  return sun*.25;
}
uniform float centre;
uniform vec2 pixels;
float hash(vec2 p) {
  vec3 v = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  v += dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
vec3 sky(float altitude){
  vec3 day=mix(vec3(.95,.94,.905),vec3(.515,.692,.789),smoothstep(-.105,.48,altitude));
  vec3 dark=mix(vec3(.414,.254,.242),vec3(.076,.122,.213),smoothstep(-.13,.102,altitude));
  dark=mix(dark,vec3(.016,.031,.085),smoothstep(.08,.49,altitude));
  return mix(day,dark,night);
}
`
export const skyVertex = /* glsl */ `
varying vec3 ray;
uniform mat4 invProjection;
uniform mat4 eye;
void main(){
  vec4 unprojected=invProjection * vec4(position.xy,1.,1.);
  ray=mat3(eye)*unprojected.xyz;
  gl_Position=vec4(position.xy,1.,1.);
}
`
export const skyFragment =
  common +
  /* glsl */ `
varying vec3 ray;
void main(){
  vec2 uv=gl_FragCoord.xy/pixels;
  vec3 rd=normalize(ray);
  float a=dot(rd,normalize(vec3(.6,.25,-1.)));
  vec3 colour=sky(rd.y);
  colour+=night*vec3(.36,.4,.53)*step(.9985,hash(floor(rd.xy*550.)))*smoothstep(.04,.37,rd.y);
  colour+=pow(max(a,0.),10.)*vec3(.092,.070,.036)*(1.-night);
  vec2 scale=(uv-vec2(centre,.54))*vec2(pixels.x/pixels.y,1.);
  vec3 drafting=vec3(.066,.10,.145)+vec3(.072,.089,.10)*exp(-1.7*length(scale));
  colour=mix(colour,drafting,hoist);
  gl_FragColor=vec4(colour+(hash(gl_FragCoord.xy)-.5)*.009,1.);
}
`

export const solidVertex = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vEye;
void main() {
  vec4 world=modelMatrix*vec4(position,1.);
  vWorld=world.xyz;
  vEye=cameraPosition-world.xyz;
  vNormal=normalize(mat3(modelMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*world;
}
`
export const towerFragment =
  common +
  /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vEye;
uniform vec3 enamel;
uniform float windowPane;
uniform float beacon;
uniform float railLight;
uniform float painted;
uniform float isMast;
uniform float isArray;
uniform float isDeck;
uniform float sliceDepth;
uniform float isLift;
uniform float whiteSteel;
uniform float joinY;
uniform float coat;
float beam(float h, float at, float falloff){
  return exp(-abs(h-at)*falloff);
}
void main(){
  vec3 N=normalize(vNormal);
  vec3 E=normalize(vEye);
  if(!gl_FrontFacing) N=-N;
  vec3 P=vWorld;
  float h=P.y;
  // A movable section plane opens the camera-facing skin of the Main Deck.
  // Preserve the structural members, cantilevers and both floor plates.
  float cuttingPlane=dot(P.xz,normalize(cameraPosition.xz))-mix(23.,-1.,sliceDepth);
  bool plate=(h<120.39 || (h>124.02&&h<125.36));
  bool exposedLight=isArray>.5 && h>130.1 && h<133.0;
  if((isDeck>.5 || exposedLight) && sliceDepth>.001 && h>117.0 && !plate && cuttingPlane>0.)discard;
  vec3 L=normalize(vec3(1.0,.94,.64));
  float sun=sunVisibility(P+N*.073);
  float lit=max(0.,dot(N,L))*sun;
  float fresnel=pow(1.-abs(dot(N,E)),3.0);
  float spec=pow(max(0.,dot(N,normalize(L+E))),36.);
  float rim=pow(max(0.,dot(N,normalize(vec3(-.65,.23,-.72)+E))),12.);
  vec3 surface=enamel;
  if(coat>.0 && painted>.5 && h>130.0){
    float idx=floor((h-130.0)/(203.0/11.0));
    vec3 historic=mix(vec3(.931,.266,.099),vec3(.965,.954,.91),mod(idx,2.0));
    surface=mix(surface,historic,coat);
  }
  // Interior truss shadows and a little desaturation on the leeward side.
  float ambient=.64+.135*N.y;
  ambient*=.86+.14*sun;
  float deep=max(abs(P.x),abs(P.z));
  float core=mix(1.,.70,isLift);
  float edge=mix(.75,1.,smoothstep(0.,max(2.3,(136.-h)*.147),deep));
  vec3 colour=surface*(ambient+lit*vec3(.51,.47,.38))*core*edge;
  colour+=vec3(.03,.05,.077)*(1.-lit)+fresnel*.066+vec3(1.,.92,.79)*(.34*spec*sun+.1*rim);
  vec3 reflection=reflect(-E,N);
  float paneHash=hash(floor(vec2(dot(P.xz,vec2(1.1,.9)),h*.34)));
  float reflected=smoothstep(-.12,.12,reflection.y+sin(reflection.x*42.)*.04+paneHash*.06);
  vec3 glass=mix(vec3(.108,.157,.197),vec3(.46,.58,.668),reflected);
  glass+=(paneHash-.5)*.067+fresnel*.21+spec*.63;
  colour=mix(colour,glass,windowPane);
  if(h<26.0)colour*=.84+.16*smoothstep(0.,15.,h);
  if(painted>.5 && whiteSteel>.5)colour=mix(colour,colour*vec3(.85,.87,.91),.42);
  colour=mix(colour,vec3(.97,.169,.034),beacon);
  // Accent lighting responds to the actual direction of each face. These
  // lobes describe a visual study, not a ray-traced photometric prediction.
  float pools=.15+.55*beam(h,9.,.067)+.51*beam(h,41.,.09)+.62*beam(h,70.,.083)
      +.79*beam(h,114.,.145)+.91*beam(h,132.,.095)+.71*beam(h,168.,.071)
      +.76*beam(h,193.,.085)+.76*beam(h,225.,.125)+.44*beam(h,251.,.078)
      +.6*beam(h,268.,.046)+.36*beam(h,314.,.07);
  float spots=sin(atan(P.x,P.z)*4.+.5)*.10+.92;
  float radiance=pools*spots*(1.-N.y*.50)*(.88+.18*dot(N,normalize(vec3(-.4,-.8,.44))));
  radiance*=mix(.25,1.,max(painted,isMast)) * core * mix(.76,1.,edge);
  vec3 cool=mix(vec3(.98,.344,.08),vec3(.86,.949,1.),whiteSteel);
  vec3 sodium=mix(vec3(1.,.274,.025),vec3(1.,.64,.13),whiteSteel);
  vec3 glow=mix(sodium,cool,summer);
  vec3 nightColour=surface*.112+vec3(.013,.015,.051);
  nightColour+=glow*min(1.,radiance*1.57)+pow(max(0.,radiance-.4),1.45)*vec3(1.,.76,.43)*1.1;
  nightColour+=rim*.16+spec*.09;
  nightColour=mix(nightColour,vec3(.036,.056,.092)+step(.63,paneHash)*vec3(.75,.53,.31)*(.32+.52*paneHash),windowPane);
  nightColour=mix(nightColour,vec3(1.,.16,.045),beacon);
  nightColour=mix(nightColour,vec3(1.,.85,.58),railLight);
  colour=mix(colour,nightColour,night);
  // In the hoist drawing only the mast is brought in front of the ghosted
  // supports. Keep the buried length a different colour during travel.
  if(hoist>.5){
    vec3 diagram=mix(vec3(.155,.207,.274),vec3(.57,.654,.705),(.14+lit*.62)*(.99-.28*isArray));
    if(isMast>.5){
      vec3 ink=mix(vec3(1.,.35,.10),vec3(1.,.85,.66),.2+.68*whiteSteel);
      diagram=mix(ink,vec3(.44,.97,.93),1.-step(joinY,h));
    }
    colour=diagram;
  }
  if(sliceDepth>.0 && isDeck>.5){
    if(plate&&cuttingPlane>0.&&h>119.6)
        colour=mix(colour,vec3(.35,.41,.43),.77*sliceDepth);
    if(!plate&&abs(cuttingPlane)<.1)colour=mix(colour,vec3(1.,.62,.18),sliceDepth);
  }
  gl_FragColor=vec4(colour,1.);
}
`

export const cityVertex = /* glsl */ `
varying vec3 N;
varying vec3 P;
varying vec2 parcel;
varying float high;
void main(){
  vec4 world=instanceMatrix*vec4(position,1.);
  P=world.xyz;
  N=normalize(mat3(instanceMatrix)*normal);
  parcel=instanceMatrix[3].xz;
  high=instanceMatrix[3].y;
  gl_Position=projectionMatrix*viewMatrix*world;
}
`
export const cityFragment =
  common +
  /* glsl */ `
varying vec3 N;
varying vec3 P;
varying vec2 parcel;
varying float high;
void main(){
  vec3 E=cameraPosition-P;
  vec3 toward=normalize(-E);
  float d=length(P.xz);
  float seed=hash(parcel);
  float face=dot(N,normalize(vec3(.74,1.,.3)))*.5+.5;
  vec3 day=mix(vec3(.6,.618,.623),vec3(.99,.98,.918),face)+
    vec3(.047,.047,.034)*seed;
  vec3 dark=mix(vec3(.023,.03,.051),vec3(.097,.122,.16),face)+seed*.028;
  if(N.y<.35){
    vec2 cell=vec2((P.x+P.z)*.35,P.y*.29);
    vec2 f=abs(fract(cell)-.5);
    float shade=hash(parcel+floor(cell)*vec2(.37,.41));
    float storey=hash(parcel+floor(cell.yy/(1.+floor(seed*3.))));
    float blinds=step(seed,.38)*step(.4,storey);
    float lit=step(mix(.93,.56,seed),shade+blinds*.16);
    float fade=1.-smoothstep(.38,1.24,length(fwidth(cell)));
    float windowArea=1.-smoothstep(.27,.365,max(f.x,f.y*1.26));
    vec3 lamp=mix(vec3(.49,.635,.831),vec3(1.,.74,.44),hash(parcel+floor(P.yy*.28)));
    dark+=lamp*mix(.061*seed,lit*windowArea*(.3+shade*.45)*(1.-.36*smoothstep(320.,1000.,d)),fade);
    dark+=vec3(.024,.018,.004)*(1.-min(1.,P.y*.12));
    day-=fade*windowArea*(.044+blinds*.04);
    day-=.075*(1.-smoothstep(0.,16.,P.y));
    dark=mix(dark,dark*vec3(1.,.56,.46),blinds*.26);
  } else if(high>1.) {
    float stripe=max(abs(N.x),abs(N.z));
    dark+=vec3(.028,.032,.036)+stripe*.024;
  }
  vec3 hue=mix(day,dark,night);
  float radial=smoothstep(180.,1560.,d);
  float atmosphere=mix(.23,.10,night)+mix(.65,.85,night)*radial;
  hue=mix(hue,sky(toward.y),clamp(atmosphere,0.,1.));
  gl_FragColor=vec4(hue,1.);
}
`
export const groundFragment =
  common +
  /* glsl */ `
varying vec3 vWorld;
varying vec3 vEye;
float softBox(vec2 p,vec2 b,float size){
  return 1.-smoothstep(0.,size,length(max(abs(p)-b,vec2(0.))));
}
void main(){
  vec2 p=vWorld.xz;
  float d=length(p);
  vec3 bd=vec3(.852,.842,.814);
  vec3 bn=vec3(.048,.055,.085);
  vec2 q=abs(p);
  float street=min(abs(q.x-79.),abs(q.y-79.));
  float blocks=min(abs(mod(q.x,61.)-30.5),abs(mod(q.y,61.)-30.5));
  float arterial=1.-smoothstep(5.3,5.55,street);
  float avenue=1.-smoothstep(3.35,3.6,blocks);
  float road=mix(arterial,avenue,smoothstep(105.,136.,d));
  float median=1.-smoothstep(.1,.33,street);
  float kerb=1.-smoothstep(.18,.28,abs(street-5.2));
  float pavement=smoothstep(49.,60.,max(q.x,q.y));
  float centreShade=softBox(p,vec2(24.),14.)+.7*softBox(q-40.,vec2(5.),9.);
  float apron=softBox(p,vec2(51.),.5);
  vec2 paving=abs(fract(p*.25)-.5);
  float joint=(1.-smoothstep(.477,.5,max(paving.x,paving.y)));
  bd+=vec3(.052*apron-.019*joint-.158*centreShade);
  bd-=vec3(.087*road-.138*(kerb+median))*(1.-smoothstep(86.,180.,d));
  bd*=.79+.21*sunVisibility(vWorld);
  bd=mix(bd,vec3(.706,.738,.663),pavement*.48*(1.-road));

  bn+=vec3(.023,.014,.008)*road+vec3(.065,.04,.012)*apron;
  bn+=vec3(.12,.09,.048)*(kerb*.4+median*.6)*(1.-smoothstep(80.,169.,d));
  bn+=vec3(.07,.046,.029)*exp(-street*.1)*(1.-smoothstep(95.,159.,d));
  bn-=centreShade*.035;
  float fade=smoothstep(65.,1150.,d);
  vec3 c=mix(mix(bd,bn,night),sky(normalize(-vEye).y),fade);
  gl_FragColor=vec4(c,1.);
}
`
export const glowVertex = /* glsl */ `
attribute float size;
attribute float strength;
varying float lightValue;
uniform vec2 pixels;
void main(){
  vec4 eyePos=viewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*eyePos;
  gl_PointSize=clamp(size*pixels.y/max(1.,-eyePos.z),1.,210.);
  lightValue=strength;
}
`
export const glowFragment =
  common +
  /* glsl */ `
varying float lightValue;
void main(){
  float d=length(gl_PointCoord-.5)*2.;
  float gain=pow(max(1.-d,0.),3.);
  vec3 lamp=mix(vec3(1.,.353,.051),vec3(.7,.84,1.),summer);
  if(lightValue<.25)lamp=vec3(1.,.77,.49);
  gl_FragColor=vec4(lamp,gain*lightValue*night);
}
`
export const parkFragment =
  common +
  /* glsl */ `
varying vec3 N;
varying vec3 P;
varying vec2 parcel;
varying float high;
void main(){
  float light=.56+.27*dot(N,normalize(vec3(.75,1.,.3)))+.098*hash(parcel);
  float m=smoothstep(0.,8.,P.y);
  vec3 day=mix(vec3(.37,.428,.35),vec3(.84,.85,.761),light)*(.8+.2*m);
  vec3 dark=mix(vec3(.017,.025,.045),vec3(.095,.118,.138),light*light*m);
  gl_FragColor=vec4(mix(day,dark,night),1.);
}
`
