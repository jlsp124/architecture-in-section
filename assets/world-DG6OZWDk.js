import{t as e}from"./renderer-KP-wT1J5.js";import{Cn as t,E as n,I as r,Jn as i,N as a,St as o,Un as s,Wn as c,_t as l,at as u,bt as d,c as f,fn as p,it as m,j as h,o as g,ot as _,vt as v,wn as y,x as b,zn as x}from"./geometry-BsrFZRrI.js";import{n as S,t as C}from"./model-loader-CkCv4gWP.js";import{n as w,t as T}from"./index-FijWbmwJ.js";function E(e){for(let t=0;t<T.length;++t)if(e<T[t])return t;return T.length}function D(e,t,n){let r=[],i=e.at(-1);for(let a of e){if(i[1]<t!=a[1]<t){let e=(t-i[1])/(a[1]-i[1]),n=i.map((t,n)=>t+(a[n]-t)*e);n[1]=t,r.push(n)}a[1]>=t===n&&r.push(a),i=a}return r}function O(e,t,r=!1){if(r)return[[w.length-1,e]];let i=t.elements;if(i[1]||i[9]||i[5]<=0)throw Error(`The export must retain its vertical Y axis`);e.boundingBox||e.computeBoundingBox();let a=e=>E(e*i[5]+i[13]),o=a(e.boundingBox.min.y);if(o===a(e.boundingBox.max.y))return[[o,e]];let s=T.map(e=>(e-i[13])/i[5]),{position:c,normal:l}=e.attributes,u=e.index?.array,d=u?u.length:c.count,p=new Uint8Array(c.count);for(let e=0;e<p.length;e++)p[e]=a(c.getY(e));let m=w.map(()=>({indices:[],extra:[]})),h=e=>[c.getX(e),c.getY(e),c.getZ(e),l.getX(e),l.getY(e),l.getZ(e)];for(let e=0;e<d;e+=3){let t=u?u[e]:e,n=u?u[e+1]:e+1,r=u?u[e+2]:e+2,i=Math.min(p[t],p[n],p[r]),a=Math.max(p[t],p[n],p[r]);if(i===a){m[i].indices.push(t,n,r);continue}let o=[h(t),h(n),h(r)];for(let e=i;e<=a;e++){let t=e===a?o:D(o,s[e],!1);for(let n=2;n<t.length;n++)m[e].extra.push(t[0],t[n-1],t[n]);e!==a&&(o=D(o,s[e],!0))}}let g=[];return m.forEach(({indices:e,extra:t},r)=>{if(!e.length&&!t.length)return;let i=new f;if(!t.length)i.setAttribute(`position`,c),i.setAttribute(`normal`,l);else{let r=new Uint32Array(c.count),a=[],o=[];for(let t=0;t<e.length;t++){let n=e[t];r[n]||(a.push(c.getX(n),c.getY(n),c.getZ(n)),o.push(l.getX(n),l.getY(n),l.getZ(n)),r[n]=a.length/3),e[t]=r[n]-1}for(let n of t)e.push(a.length/3),a.push(n[0],n[1],n[2]),o.push(n[3],n[4],n[5]);i.setAttribute(`position`,new n(a,3)),i.setAttribute(`normal`,new n(o,3))}i.setIndex(e),g.push([r,i])}),g}function k(){let e=new h,t=w.map(({name:t},n)=>{let r=new h;return r.name=t,r.userData.part=n,e.add(r),r});return{root:e,add:function({mesh:e,assembly:n,matrix:r}){for(let[i,a]of O(e.geometry,r,n===`Mast`)){let n=e.material,o=new y({uniforms:{...n.uniforms,shift:{value:t[i].position},wash:{value:0}},vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:2}),s=new u(a,o);s.applyMatrix4(r),t[i].add(s)}},position:function({moves:e,focus:n,isolation:r,emphasis:i}){t.forEach((t,a)=>{let{x:o,y:s,z:c}=e[a];t.position.set(o,s,c);let l=n!==-1&&n!==a;t.visible=!l||r<1;for(let e of t.children)e.material.uniforms.wash.value=l?.62*i+.38*r:0})}}}var A=`
uniform float night;
uniform float summer;
uniform float hoist;
uniform float midnight;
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
`,ee=`
varying vec3 ray;
uniform mat4 invProjection;
uniform mat4 eye;
void main(){
  vec4 unprojected=invProjection * vec4(position.xy,1.,1.);
  ray=mat3(eye)*unprojected.xyz;
  gl_Position=vec4(position.xy,1.,1.);
}
`,te=A+`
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
`,j=`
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
`,M=A+`
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vEye;
uniform vec3 enamel;
uniform vec3 shift;
uniform float wash;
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
  // Sample paint and the baked shadow map at the original position, even
  // while a rigid section is displaced in the orthographic drawing.
  vec3 P=vWorld-shift;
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
  nightColour=mix(nightColour,mix(vec3(.035,.046,.073),vec3(.25,.29,.34),beacon),midnight);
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
  gl_FragColor=vec4(mix(colour,vec3(.98,.976,.961),wash),1.);
}
`,N=`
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
`,P=A+`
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
`,ne=A+`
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
`,F=`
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
`,I=A+`
varying float lightValue;
void main(){
  float d=length(gl_PointCoord-.5)*2.;
  float gain=pow(max(1.-d,0.),3.);
  vec3 lamp=mix(vec3(1.,.353,.051),vec3(.7,.84,1.),summer);
  if(lightValue<.25)lamp=vec3(1.,.77,.49);
  gl_FragColor=vec4(lamp,gain*lightValue*night*(1.-midnight*step(.25,lightValue)));
}
`,L=A+`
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
`,R=typeof INLINE_MODEL==`string`?INLINE_MODEL:`./model/tokyo.glb`;async function re(e){async function t(t){let n=await fetch(t,{signal:e});if(!n.ok)throw Error(`Model response `+n.status);return n.arrayBuffer()}if(typeof INLINE_MODEL>`u`&&typeof DecompressionStream<`u`)try{let e=await t(R+`.gz`),n=new DataView(e);if(n.getUint32(0)===0x676c5446)return e;if(n.getUint16(0)===8075){let t=new Blob([e]).stream().pipeThrough(new DecompressionStream(`gzip`)),n=await new Response(t).arrayBuffer();if(new DataView(n).getUint32(0)===0x676c5446)return n}}catch(t){if(e.aborted)throw t}return t(R)}var z=Math.PI/180;function ie(e){let t=1958,n=()=>(t=Math.imul(t,1664525)+0x3c6ef35f>>>0)/4294967296,i=[],a=(e,t,n,r,a,o,s)=>{let l=new m().makeRotationY(s);l.scale(new c(r,a,o)),l.setPosition(e,t,n),i.push(l)};for(let e=-25;e<=25;e++)for(let t=-25;t<=25;t++){let r=e*61,i=t*61,o=Math.hypot(r,i);if(o<142||o>1510||Math.abs(e+t*2+4)<1.1||n()<.088)continue;let s=n()>.8?.18:0,c=o<615?2:1;for(let e=0;e<c;e++)for(let t=0;t<c;t++){let l=r+(e-.5*(c-1))*26+n()*2,u=i+(t-.5*(c-1))*26+n()*2,d=(31+n()*19)/c,f=(33+n()*16)/c,p=(9+n()**2.4*38+(n()>.91&&o>360?n()*99:0))*(o<205?.55:1);a(l,p/2-.3,u,d,p,f,s),(o<580||p>54)&&a(l+1,p+1.1,u-1,d*.66,3.2,f*.61,s),p>69&&a(l-2,p+4.1,u,d*.21,4.2,f*.4,s)}}let o=new r(new g(1,1,1),new y({uniforms:e,vertexShader:N,fragmentShader:P}),i.length);return i.forEach((e,t)=>o.setMatrixAt(t,e)),o.name=`Illustrative blocks`,o.computeBoundingSphere(),o}function ae(e){let t=6125,n=()=>(t=Math.imul(t,1664525)+0x3c6ef35f>>>0)/4294967296,i=[];function o(e,t,r,a,o,s){let l=new m().makeRotationY(n()*2*Math.PI);l.scale(new c(a,o,s)),l.setPosition(e,t,r),i.push(l)}for(let e=0;e<540;e++){let e=300*(n()-.5),t=300*(n()-.5),r=Math.min(Math.abs(e),Math.abs(t)),i=Math.max(Math.abs(e),Math.abs(t));if(i<57||r<12||i>134||Math.abs(i-79)<9||Math.abs(r-79)<8||t>30&&e>0&&i>78&&n()>.1)continue;let a=(1.45+n()*2.4)*(i>110?1.32:1);o(e,a*.8,t,.37,a,.37),o(e,a*1.66,t,a*.94,a*1.12,a*1.13),o(e+a*.62,a*1.4,t+.4,a*.76,a*.9,a*.77),o(e-a*.63,a*1.58,t-a*.33,a*.8,a*1.12,a*.73)}let s=new r(new a(1,1),new y({uniforms:e,vertexShader:N,fragmentShader:L}),i.length);return i.forEach((e,t)=>s.setMatrixAt(t,e)),s.name=`Shiba • stylised canopy`,s}function oe(e){let t=[],r=[],i=[];function a(e,n,a,o,s){t.push(e,n,a),r.push(o),i.push(s)}for(let[e,t,n]of[[7,42,58],[41,26,72],[68,17,64],[100,12,50],[117,13,54],[130,15,49],[148,8,37],[173,7,35],[193,6,37],[219,6,39],[227,6,28],[249,6,21],[268,2,23],[313,1,11]])for(let r=0;r<4;r++){let i=Math.PI/2*r;a(t*Math.cos(i),e,t*Math.sin(i),n,.48),a(t*(Math.cos(i)+Math.sin(i)),e,t*(Math.cos(i)-Math.sin(i)),n*.72,.44)}a(0,330.7,0,12,1);for(let e=0;e<72;e++){let t=(Math.floor(e/4)-8.5)*9,n=e%4;e%7&&a(n%2?t:n===0?77:-77,2.1,n%2==0?t:n===1?77:-77,13,.2)}let s=new f;s.setAttribute(`position`,new n(t,3)),s.setAttribute(`size`,new n(r,1)),s.setAttribute(`strength`,new n(i,1));let c=new y({uniforms:e,vertexShader:F,fragmentShader:I,blending:2,transparent:!0,depthWrite:!1});return new o(s,c)}function se(e,t,n,r){let i=n===`Mast`,a=t.color.clone().convertLinearToSRGB(),o=(...e)=>({value:Number(e.includes(r))});return new y({name:n+` / `+r,uniforms:{...e,enamel:{value:a},windowPane:o(`Glass`,`Glint`),railLight:o(`Lamp`),beacon:o(`Beacon`),painted:o(`Enamel`,`Porcelain`,`Oxide`),whiteSteel:o(`Porcelain`),isDeck:{value:+(n===`MainDeck`)},isArray:{value:+(n===`Arrays`)},isMast:{value:+i},isLift:{value:+(n===`Lift`)}},vertexShader:j,fragmentShader:M})}function B(){return globalThis.scheduler?.yield?.()??new Promise(e=>setTimeout(e,0))}async function V(n,r){let a=new S().setMeshoptDecoder(C),[o]=await Promise.all([a.parseAsync(await re(r),``),C.ready]);await B(),r.throwIfAborted();let f=new e({canvas:n,antialias:!0,alpha:!1,powerPreference:`high-performance`});f.debug.onShaderError=(e,t,n,r)=>{throw Error([e.getShaderInfoLog(n),e.getShaderInfoLog(r),e.getProgramInfoLog(t)].join(` `))},await B(),r.aborted&&(f.dispose(),f.forceContextLoss(),r.throwIfAborted());let g=new t,E=o.scene,D=new v(32,1,.5,5e3),O=new l(-1,1,1,-1,.5,4e3),A=new p;f.setClearColor(0xfaf9f5);let M=Math.min(f.capabilities.maxTextureSize,matchMedia(`(pointer:coarse)`).matches?1536:3072),N=new i(M,M,{depthBuffer:!0,stencilBuffer:!1});N.depthTexture=new b(M,M,x);let P=new l(-139,139,192,-192,.1,890);P.position.set(1,.94,.64).normalize().multiplyScalar(455),P.position.y+=154,P.lookAt(0,154,0),P.updateMatrixWorld();let F={sunMatrix:{value:new m().multiplyMatrices(P.projectionMatrix,P.matrixWorldInverse)},texel:{value:1/M},sunDepth:{value:N.depthTexture},night:{value:0},summer:{value:0},hoist:{value:0},coat:{value:0},shift:{value:new c},wash:{value:0},midnight:{value:0},joinY:{value:252.65},centre:{value:.5},pixels:{value:new s},invProjection:{value:D.projectionMatrixInverse},eye:{value:D.matrixWorld}},I=new h,L=new h;F.sliceDepth={value:0};let R=new u(new d(2,2),new y({uniforms:F,vertexShader:ee,fragmentShader:te,depthTest:!1,depthWrite:!1}));R.frustumCulled=!1,R.renderOrder=-10;let V=new u(new d(9e3,9e3),new y({uniforms:F,vertexShader:j,fragmentShader:ne}));V.rotation.x=-Math.PI/2,V.position.y=-.01;let H=oe(F);L.add(ie(F),ae(F),V,H);let U=[],W=[],G;if(E.traverse(e=>{if(!e.isMesh)return;let t=e.material,n=e.userData.assembly?e.userData:e.parent.userData,r=n.assembly||e.parent.name.split(`__`)[0];e.material=se(F,t,r,n.finish||t.name),r===`MainDeck`&&(e.material.side=2),r===`Mast`&&U.push(e),W.push({mesh:e,assembly:r}),t.dispose()}),!U.length)throw Error(`Antenna assembly missing`);E.updateMatrixWorld(!0);for(let e of W)e.matrix=e.mesh.matrixWorld.clone();U.forEach(e=>I.attach(e)),g.add(R,L,E,I);let K=new _({side:2,colorWrite:!1}),q=!1,J=()=>{q=!1};n.addEventListener(`webglcontextrestored`,J);function ce(){E.visible=I.visible=!0,G&&(G.root.visible=!1),g.overrideMaterial=K,R.visible=L.visible=!1,I.position.y=0,f.setRenderTarget(N),f.render(g,P),f.setRenderTarget(null),g.overrideMaterial=null,R.visible=L.visible=!0,q=!0}let Y=new c,X=e=>(Y.set(0,e,0).project(D),{x:(Y.x+1)/2,y:(1-Y.y)/2});function le(e){function t(e,t,n=0){return Y.set(e,t,n).project(O),[(Y.x+1)*.5,(1-Y.y)*.5]}return w.map((n,r)=>{let{x:i,y:a,z:o}=e[r],s=r===5?242:T[r-1]||0;return{anchor:r===0?t(31*Math.sign(O.position.z||1),23,-31*Math.sign(O.position.x||1)):t(i,n.anchor+a,o),base:t(i,s+a,o),top:t(i,n.top+a,o),levels:n.levels.map(([e])=>t(i,a+e,o))}})}let Z=0,Q=0;function $(){g.traverse(e=>{e.geometry?.dispose(),e.material?.dispose(),e.isInstancedMesh&&e.dispose()}),n.removeEventListener(`webglcontextrestored`,J),K.dispose(),N.depthTexture?.dispose(),N.dispose(),f.dispose(),f.forceContextLoss()}if(await B(),!r.aborted)try{await f.compileAsync(g,D)}catch(e){throw $(),e}return{draw:function({w:e,h:t,ratio:n,kind:r,view:i,night:a,summer:o,offset:s=0,coat:c=0,slice:l=0,portrait:u=!1,assembly:d=null,midnight:p=0}){let m=Math.max(1,Math.round(e*n)),h=Math.max(1,Math.round(t*n));(Z!==m||Q!==h)&&(f.setSize(m,h,!1),F.pixels.value.set(m,h),Z=m,Q=h),q||ce();let _=!!d||r===`colour`||r===`room`;R.visible=!_,d&&G.position(d),G&&(G.root.visible=!!d),E.visible=I.visible=!d;let v=r===`hoist`,y=r===`ascent`,b=i.xCentre??(u?.5:y?.65:v?.254:r===`night`?.705:.5),x=i.yCentre??(u&&y?.559:r===`viewer`&&!u?.47:.5),S=i.azimuth*z,C=i.elevation*z,w=i.span;if(_){O.left=-(O.right=w*e/(2*t)),O.bottom=-(O.top=w/2),O.updateProjectionMatrix();let n=i.x||0,r=i.z||0;O.position.set(n+1100*Math.sin(S)*Math.cos(C),i.y+1100*Math.sin(C),r+1100*Math.cos(S)*Math.cos(C)),O.lookAt(n,i.y,r),O.updateMatrixWorld()}let T=r===`hoist`?17:32,k=w/(2*Math.tan(T*z/2));D.fov=T,D.position.set(k*Math.sin(S)*Math.cos(C),i.y+k*Math.sin(C),k*Math.cos(S)*Math.cos(C)),D.position.y=Math.max(D.position.y,3.2),D.lookAt(0,i.y,0),D.setViewOffset(m,h,m*(.5-b),h*(.5-x),m,h),D.updateMatrixWorld(),F.midnight.value=p,F.centre.value=b,F.night.value=a,F.summer.value=o,F.hoist.value=Number(v),F.joinY.value=252.65+s,F.coat.value=c,F.sliceDepth.value=l,I.position.y=s;for(let e of U)e.renderOrder=v?10:0,e.material.depthTest=!v,e.material.depthWrite=!v;if(L.visible=!v&&!_,H.visible=a>.015,f.render(g,_?O:D),d)return le(d.moves);if(v)return[X(333+s),X(252.65),X(242+s)]},dispose:$,prepareSection:async function(){G=k(),G.root.visible=!1,g.add(G.root);let e=performance.now();for(let t of W){if(r.aborted)return;G.add(t),performance.now()-e>6&&(await B(),e=performance.now())}},pickPart:function(e,t){return G?.root.visible?(A.setFromCamera({x:2*e-1,y:1-2*t},O),A.intersectObjects(G.root.children.filter(e=>e.visible),!0)[0]?.object.parent.userData.part??-1):-1}}}export{V as createWorld};