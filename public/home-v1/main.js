import * as THREE from 'three';
import {LETTERS,LH} from './letters.js';
import {COLOURS} from './colours.js';
const P=COLOURS[new URLSearchParams(location.search).get('c')]||COLOURS.red,rgb=h=>new THREE.Vector3(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255));
for(const k of ['ui','acc','on','bar','plate','stripe','hi','lo'])document.documentElement.style.setProperty('--'+k,P[k]);
const $=q=>document.querySelector(q),still=matchMedia('(prefers-reduced-motion:reduce)').matches,small=Math.min(screen.width,innerWidth)<820;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},sharp=innerWidth*Math.min(devicePixelRatio||1,1.75)>2000,dir=new URL(small?'img/s/':sharp?'img/l/':'img/',import.meta.url).href,film=/[?&]hd/.test(location.search),reel=new URL(small?'img/s/':film?'img/l/':'img/',import.meta.url).href; // reel: the moving pictures // phones, big or dense screens, everything else
const NF={intro:96,dive:96,inside:64};
// ---------- loading
const cl=$('.cluster');for(let i=0;i<9;i++){const e=document.createElement('i'),a=(i-1)*Math.PI/4;e.style.left=50+(i?35:0)*Math.cos(a)+'%';e.style.top=50+(i?35:0)*Math.sin(a)+'%';cl.append(e)}
const lights=[...cl.children],T={},blobs={};let done=0,total=0,shown=0;
let free=8;const line=[]; // at most eight downloads at a time
const get=async(u,first=true)=>{if(first)total++;if(free>0)free--;else await new Promise(q=>line.push(q));let b;try{for(let n=0;!b;n++)try{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);b=await r.blob()}catch(e){if(n>2)throw e;await new Promise(q=>setTimeout(q,400*(n+1)))}}finally{const n=line.shift();n?n():free++}if(first)done++;return b};
const bmp=b=>createImageBitmap(b,{imageOrientation:'flipY',premultiplyAlpha:'premultiply',colorSpaceConversion:'none'});
const stills=['A','B','N','NB','W','WN'],jobs=stills.map(async k=>{T[k]=await bmp(await get(dir+k+'.webp'))});
// the opening waits only for the stills, the entrance and one frame of each later scene; the rest follows behind it
const later=[],soft=[],url=(k,i,at=k==='intro'?dir:reel)=>`${at}${k}_${String(i).padStart(3,'0')}.webp`,load=(k,i)=>get(url(k,i)).then(b=>blobs[k][i]=b);for(const k in NF)blobs[k]=Array(NF[k]).fill(null);
const last=NF.intro-1;jobs.push(load('dive',0),load('inside',NF.inside-1));for(let i=0;i<=last;i++)if(i%4===0||i===last)jobs.push(load('intro',i));for(let i=0;i<last;i++)if(i%4)soft.push(load('intro',i)); // rough entrance first, then the frames in between
for(const k of ['dive','inside'])for(let i=0;i<NF[k];i++)if(!(k==='dive'?i===0:i===NF.inside-1))later.push([k,i,url(k,i)]);
later.sort((a,b)=>(a[0]==='dive'?0:1)-(b[0]==='dive'?0:1)||(a[1]%4>0)-(b[1]%4>0)||a[1]-b[1]); // every fourth frame first
const more=async()=>{for(let j;j=later.shift();)try{blobs[j[0]][j[1]]=await get(j[2],false)}catch(e){console.warn(e)}};
// ---------- renderer
if(document.documentElement.classList.contains('flat'))throw Error('no WebGL 2: plain page shown');
const cv=$('#c'),R=new THREE.WebGLRenderer({canvas:cv,antialias:false,alpha:false,powerPreference:'high-performance'});R.outputColorSpace=THREE.LinearSRGBColorSpace;R.autoClear=false;const plain=()=>{document.documentElement.classList.add('flat');document.body.classList.remove('loading','dark')};R.debug.onShaderError=(gl,pr,a,b)=>{console.error('shader',gl.getShaderInfoLog(b)||gl.getProgramInfoLog(pr));plain()};cv.addEventListener('webglcontextlost',plain);
const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),sc=new THREE.Scene().add(quad);quad.frustumCulled=false;
const draw=(m,rt)=>{quad.material=m;R.setRenderTarget(rt||null);R.render(sc,cam)};
const vs=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,mk=(b,mips=true)=>{const t=new THREE.Texture(b);t.generateMipmaps=mips;t.minFilter=mips?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=mips?4:1;t.flipY=false;t.premultiplyAlpha=false;t.needsUpdate=true;return t};
// reversed edges are undefined for GLSL smoothstep, so use one that allows them
const noise=`float sm(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
#define smoothstep sm
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`;
// smoke and fire all use one cloud pattern: worked out once into a repeating picture (16 units wide), then only looked up
const cloud=new THREE.WebGLRenderTarget(1024,1024,{type:THREE.HalfFloatType,format:THREE.RedFormat,depthBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
draw(new THREE.ShaderMaterial({vertexShader:vs,depthTest:false,fragmentShader:`varying vec2 v;${noise}
 float cell(vec2 i,float n){return h1(mod(i,n)+n*.37);}
 void main(){float a=.5,s=0.,n=16.;for(int k=0;k<5;k++){vec2 p=v*n,i=floor(p),f=fract(p);f=f*f*(3.-2.*f);s+=a*mix(mix(cell(i,n),cell(i+vec2(1,0),n),f.x),mix(cell(i+vec2(0,1),n),cell(i+vec2(1,1),n),f.x),f.y);n*=2.;a*=.5;}gl_FragColor=vec4(s,0.,0.,1.);}`}),cloud);
const fog=`uniform sampler2D cloud;float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){return texture2D(cloud,mat2(.0499,.0376,-.0376,.0499)*p).r;}`;
// liquid trail: red = ink, green/blue = velocity
const FS=320;let fa,fb;const fluid=new THREE.ShaderMaterial({vertexShader:vs,depthTest:false,uniforms:{p:{value:null},a:{value:new THREE.Vector2()},b:{value:new THREE.Vector2()},asp:{value:1},px:{value:new THREE.Vector2()},f:{value:0},dt:{value:.016},r:{value:.085}},
 fragmentShader:`varying vec2 v;uniform sampler2D p;uniform vec2 a,b,px;uniform float asp,f,dt,r;
 void main(){vec2 u=texture2D(p,v).gb;vec2 q=v-u*dt/vec2(asp,1.);vec4 c=texture2D(p,q)*.52;c+=(texture2D(p,q+vec2(px.x,0.))+texture2D(p,q-vec2(px.x,0.))+texture2D(p,q+vec2(0.,px.y))+texture2D(p,q-vec2(0.,px.y)))*.12;
 vec2 s=vec2(asp,1.),x=v*s-a*s,d=(b-a)*s;float h=clamp(dot(x,d)/max(dot(d,d),1e-6),0.,1.),l=length(x-d*h);float sp=length(d)/max(dt,.004);
 float st=smoothstep(r,r*.25,l)*f;c.r=max(c.r-dt*(.36+.5*(1.-c.r)),st*1.15);c.gb=mix(c.gb*exp(-dt*2.2),clamp(d/max(dt,.004),-3.,3.)*.55,st*.55);gl_FragColor=vec4(clamp(c.r,0.,1.2),c.gb,1.);}`});
const U={cloud:{value:cloud.texture},A:{value:null},B:{value:null},N:{value:null},NB:{value:null},W:{value:null},WN:{value:null},F:{value:null},G:{value:null},I:{value:null},J:{value:null},fz:{value:new THREE.Vector4(1,0,1,0)},fm:{value:0},H:{value:null},hd:{value:0},hi:{value:0},hz:{value:new THREE.Vector2(1,0)},im2:{value:0},Lb:{value:new THREE.Vector2(0,1)},lf:{value:1},L:{value:null},Q:{value:null},res:{value:new THREE.Vector2()},t:{value:0},burn:{value:0},intro:{value:0},open:{value:0},dive:{value:0},iz:{value:1},flash:{value:0},ins:{value:0},fit:{value:new THREE.Vector3(1,1,0)},still:{value:still?1:0},mx:{value:new THREE.Vector2()},hot:{value:0},calm:{value:0},cLo:{value:rgb(P.lo)},cHi:{value:rgb(P.hi)},cInk:{value:rgb(P.ink)},cN:{value:rgb(P.night)},cNI:{value:rgb(P.nightInk)},cM:{value:rgb(P.mist)},spill:{value:P.spill}};
const comp=new THREE.ShaderMaterial({vertexShader:vs,depthTest:false,uniforms:U,fragmentShader:`varying vec2 v;uniform sampler2D A,B,N,NB,W,WN,F,G,I,J,L,Q;uniform vec4 fz;uniform vec2 Lb;uniform float fm,im2,lf,hd,hi;uniform sampler2D H;uniform vec2 hz;uniform vec2 res,mx;uniform vec3 fit;uniform vec3 cLo,cHi,cInk,cN,cNI,cM;uniform float spill,calm,t,burn,intro,open,dive,iz,flash,ins,still,hot;${noise}${fog}
 vec2 mir(vec2 u){u=abs(u);return 1.-abs(1.-mod(u,2.));}
 vec3 over(vec4 a,vec3 b){return a.rgb+b*(1.-a.a);}
 vec4 im(sampler2D s,vec2 q){vec2 k=step(0.,q)*step(q,vec2(1.));return texture2D(s,q)*k.x*k.y;}
 vec4 ix(sampler2D s,vec2 q){vec2 k=step(-.03,q)*step(q,vec2(1.03));return texture2D(s,q)*k.x*k.y;} // moved pictures may fall a little short of the edge: stretch their border
 vec4 seq(vec2 q){vec4 a=ix(F,vec2(.5+(q.x-.5)/fz.x,.5+(q.y-.5+fz.y)/fz.x));if(fm>.002)a=mix(a,ix(G,vec2(.5+(q.x-.5)/fz.z,.5+(q.y-.5+fz.w)/fz.z)),fm);if(hd>.002)a=mix(a,ix(H,vec2(.5+(q.x-.5)/hz.x,.5+(q.y-.5+hz.y)/hz.x)),hd);return a;}
 // half width of the hot gas in the picture at height y (0 top, 1 bottom), read off the render
 float gas(float y){return y<.36?.050:y<.45?mix(.050,.026,smoothstep(.36,.45,y)):mix(.027,.110,smoothstep(.45,1.08,y)*1.05);}
 void main(){float asp=res.x/res.y;vec2 s=vec2(v.x,1.-v.y); // screen, y down
  vec2 q=vec2((s.x-.5)*fit.x+.5,s.y*fit.y+fit.z);            // position in the 16:9 render
  vec2 sq=vec2((s.x-.5)*asp,s.y);
  // the burn front leaves the nozzle and eats outward across the page
  vec2 nz=vec2((.5-.5)*asp,(.93-fit.z)/fit.y);float ds=length((sq-nz)*vec2(1.,1.15));float far=length(vec2(asp*.5,1.15*max(nz.y,1.-nz.y)));
  bool burning=burn>.0005&&burn<.9995;float e=burn<.5?9.:-9.; // skip the fire's noise when nothing is burning
  if(burning){float wob=(fbm(sq*3.1+vec2(0.,t*.10))-.5)*.44+(fbm(sq*13.-vec2(0.,t*.25))-.5)*.10+(fbm(sq*46.)-.5)*.022;e=ds+wob-(burn*(far+.55)-.18);}
  if(still>.5)e=.5-burn;
  float lit=smoothstep(.0,-.004,e);
  vec2 heat=vec2(0.);if(burning&&abs(e)<.35&&still<.5)heat=vec2(fbm(vec2(sq.x*16.,sq.y*9.+t*3.))-.5,fbm(vec2(sq.x*14.+9.,sq.y*9.+t*3.4))-.5)*.012*exp(-abs(e)*9.);q+=heat;vec2 sl=s+heat;
  vec2 tq=vec2(q.x,1.-q.y),par=mx*vec2(.004,.003);
  vec2 wq=mir(vec2(tq.x,tq.y)+par);
  float ly=(sl.y-Lb.x)/Lb.y,tx=lf>0.&&ly>0.&&ly<1.?texture2D(L,vec2(sl.x,1.-ly)).r*lf:0.;
  float ink=texture2D(Q,vec2(v.x,v.y)).r*(1.-still);if(ink>.05)ink+=(fbm(sq*5.+vec2(0.,t*.35))-.5)*.16*(1.-smoothstep(.55,1.,ink));float blob=smoothstep(.27,.33,ink);
  vec2 eq=tq-par*1.6;
  vec3 col=vec3(0.);
  if(lit<.999){ // pale page
   vec3 w=texture2D(W,wq).rgb;float wl=dot(w,vec3(.3,.59,.11));w=mix(cLo,cHi,smoothstep(.38,.84,wl))*(.80+.28*wl);w=mix(w,w*.74,blob);vec3 c=mix(w,cInk*(.62+.50*wl),tx*.98);
   vec4 a=intro<.86?seq(eq):intro<.999?mix(seq(eq),im(A,eq),smoothstep(.86,.999,intro)):im(A,eq);
   vec2 bq=eq;float gy=1.-eq.y,gx=abs(eq.x-.5),gm=smoothstep(gas(gy)+.006,gas(gy)-.022,gx)*step(.225,gy)*step(gy,.95);
   float fl=fbm(vec2((eq.x-.5)*70./(.35+gy),gy*7.-t*7.));a.rgb*=mix(vec3(1.),cHi*1.25+.12,spill);bq.x+=(fl-.5)*.007*gm*gy;vec4 b=im(B,bq);b.rgb*=mix(1.,.80+.42*fl,gm);
   c=over(mix(a,b,blob),c);
   if(ink>.12&&ink<.60){float rb=smoothstep(.235,.295,ink)*smoothstep(.40,.305,ink),rg=smoothstep(.12,.30,ink)*smoothstep(.60,.30,ink);c+=(vec3(1.,.62,.26)*rb*1.15+vec3(1.,.30,.08)*rg*.22)*(.25+.75*a.a);} // the opening glows at its edge like cut hot metal
   float pl=smoothstep(.90,.96,gy)*smoothstep(1.12,.98,gy)*smoothstep(.12,.02,gx)*blob;c=mix(c,vec3(.62,.60,1.),pl*(.35+.6*fl)*.8);
   // charred, glowing rim
   if(burning&&e<.21){float ch=smoothstep(.085,.0,e);c=mix(c,vec3(.10,.05,.03)*(.6+.8*fbm(sq*30.)),ch*(.55+.45*fbm(sq*22.)));c+=vec3(.55,.20,.05)*smoothstep(.20,.0,e)*.32;}
   col=c;}
  if(lit>.001){ // after ignition
   float dk=1.-smoothstep(.0,.55,dive);float f1=.93+.07*n1(vec2(t*9.,1.))+.05*n1(vec2(t*23.,4.));f1=mix(f1,1.,still);
   vec3 w=texture2D(WN,mir((tq-.5)/(1.+dive*1.6)+.5+par)).rgb*f1;float nl=dot(w,vec3(.3,.59,.11));w=mix(w,cN*nl*1.7,.97);vec3 c=w*(.35+.65*dk);c=mix(c,cNI*(.52+1.25*nl),tx*.96);
   float gy=1.-eq.y,gx=abs(eq.x-.5),fl=fbm(vec2((eq.x-.5)*70./(.35+gy),gy*7.-t*7.));
   if(dive<.0005){float gm=smoothstep(gas(gy)+.006,gas(gy)-.022,gx)*step(.225,gy)*step(gy,.95);vec4 a=im(N,eq);vec2 bq=eq;bq.x+=(fl-.5)*.007*gm*gy;vec4 b=im(NB,bq);b.rgb*=mix(1.,.80+.42*fl,gm);a.rgb*=f1;
     float od=length((eq-vec2(.5,.70))*vec2(1.78,1.));if(open>.002&&open<.998)od+=(fbm(sq*5.+t*.2)-.5)*.12;float oo=open*1.25-.12;float om=smoothstep(.02,-.02,od-oo);om=max(om,blob);vec4 g=mix(a,b,om);c=over(g,c);c+=vec3(1.,.62,.28)*smoothstep(.05,.0,abs(od-oo))*step(.002,open)*step(open,.96)*a.a*.8;}
   else c=over(seq(eq),c);
   // plume under the nozzle, and cold vapour sinking off the feed lines
   float pw=mix(.098,.13,smoothstep(.92,1.6,gy)),pl=smoothstep(.915,.945,gy)*smoothstep(1.42,1.0,gy)*smoothstep(pw,pw*.25,gx)*(1.-smoothstep(.0,.12,dive));c+=(vec3(.62,.55,1.)*.8+vec3(1.,.7,.45)*smoothstep(.05,.0,gx)*.9)*pl*(.55+.8*fl);
   float side=exp(-pow((gx-.15)/.075,2.))*smoothstep(.02,.22,gy)*smoothstep(.80,.40,gy);if(side>.01&&dive<.3){vec2 mp=vec2(eq.x*7.,gy*3.6-t*.12);float mi=fbm(mp+1.4*fbm(mp*1.7+vec2(t*.05,-t*.09)));mi=smoothstep(.34,.74,mi)*side*(1.-smoothstep(.0,.30,dive));c=mix(c,cM*(.30+.42*f1),mi*.85);}
   // embers riding up from the flame
   vec2 g=vec2(sq.x*14.+sin(sq.y*5.+t*.7)*.8,sq.y*9.+t*1.5);vec2 id=floor(g),fp=fract(g)-.5;float r1=h1(id),r2=h1(id+17.);vec2 o=vec2(r1-.5,r2-.5)*.6;float em=smoothstep(.055,.0,length((fp-o)*vec2(1.,.8)))*step(.90,h1(id+5.))*(.4+.6*sin(t*9.+r1*40.));c+=vec3(1.,.48,.14)*max(em,0.)*(1.-dive)*(1.-still)*smoothstep(.0,.6,s.y)*1.3;
   c+=vec3(1.,.86,.66)*flash;
   if(ins>0.){vec2 iq=.5+(vec2((v.x-.5)*max(1.,asp/1.7778)/ max(1.,asp/1.7778)*min(1.,asp/1.7778),(v.y-.5)*min(1.,1.7778/asp))-mx*vec2(.012,.01))/iz;vec3 i=mix(texture2D(I,iq).rgb,texture2D(J,iq).rgb,im2);if(hi>.002)i=mix(i,texture2D(H,iq).rgb,hi);vec2 d=(iq-.5)*vec2(1.7778,1.);float rr=length(d),an=atan(d.y,d.x);
     float sp=0.;for(int k=0;k<2;k++){float K=float(k);float cell=floor((an+K*.013)*46.);float z=fract(h1(vec2(cell,K))+t*(.10+.16*h1(vec2(cell,K+3.))));float R0=.34+.75*z*z;float w1=(an+K*.013)*46.-cell-.5;sp+=smoothstep(.10,.0,abs(w1)*rr)*smoothstep(.05*(.3+z),.0,abs(rr-R0))*step(.72,h1(vec2(cell,K+9.)))*(1.-z);}
     float cm=calm*smoothstep(.62,.30,rr);i=mix(i,dot(i,vec3(.3,.59,.11))*mix(vec3(.36),cN*.86,.94)+i*.07,cm*.94);i+=vec3(1.,.52,.20)*sp*hot*(1.-still);c=mix(c,i,ins);c+=vec3(1.,.74,.48)*flash*(1.-.4*rr);}
   // white-hot edge of the burn
   if(burning){float ed=exp(-abs(e)*95.),gl=exp(-max(-e,0.)*13.);c+=(vec3(1.,.80,.42)*ed*1.5+vec3(1.,.34,.07)*gl*.55)*step(burn,.985)*(1.-still);}
   col=mix(col,c,lit);}
  vec2 vg=(s-.5);col*=1.-dot(vg,vg)*.34*(.35+.65*lit);col+=(h1(gl_FragCoord.xy+fract(t)*61.)-.5)*.022;col*=1.-.66*lit*(1.-smoothstep(.02,.17,s.y)); // keeps the logo readable over the engine
  gl_FragColor=vec4(col,1.);}`});
quad.material=comp;R.compileAsync(sc,cam).catch(()=>{}); // get the main program ready while the pictures download
// ---------- letters behind the engine
const lc=document.createElement('canvas'),lx=lc.getContext('2d');let LT,lkey='',W=0,H=0,tall=false,zoom=1,qual=1;const lap=[];const paths=LETTERS.map(l=>new Path2D(l[2]));
// only the strip the letters stand in is drawn, and only while they rise
function letters(k){const key=[W,H,k.toFixed(4)].join();if(key===lkey)return;lkey=key;const w=lc.width,h=w*H/W;
  const gap=250,rows=(tall?[[0,4],[4,9]]:[[0,9]]).map(([i0,i1],n)=>{const from=LETTERS[i0][0],to=LETTERS[i1-1][0]+LETTERS[i1-1][1]+LH*.22+(tall?0:gap),sx=w*(tall?.9:.945)/(to-from),sy=Math.min(sx*1.12,tall?h*.15/LH:9);return {i0,i1,from,sx,sy,x0:(w-(to-from)*sx)/2,y0:tall?h*.90/zoom+n*(LH*sy+h*.016):h*.475}});
  const top=rows[0].y0-4,bh=Math.ceil(rows.at(-1).y0+LH*rows.at(-1).sy+4-top);if(lc.height!==bh){lc.height=bh;LT?.dispose();LT=mk(lc,false);LT.flipY=true;U.L.value=LT}U.Lb.value.set(top/h,bh/h);
  lx.setTransform(1,0,0,1,0,0);lx.fillStyle='#000';lx.fillRect(0,0,w,bh);lx.fillStyle='#fff';
  for(const {i0,i1,from,sx,sy,x0,y0} of rows){lx.save();lx.setTransform(1,0,0,1,0,0);lx.beginPath();lx.rect(0,y0-top-2,w,LH*sy+4);lx.clip();for(let i=i0;i<i1;i++){const p=clamp(k*1.9-i*.1),e=1-Math.pow(1-p,4);if(p<=0)continue;lx.setTransform(sx,0,0,sy,x0+(LETTERS[i][0]-from+(!tall&&i>3?gap:0))*sx,y0-top+(1-e)*(LH+8)*sy);lx.fill(paths[i],'evenodd')}lx.restore()}LT.needsUpdate=true}
// sharpness changes on its own, without touching the liquid or the letters
function res(){const d=Math.min(devicePixelRatio||1,small?1.5:1.75)*qual;R.setPixelRatio(d);R.setSize(W,H,false);U.res.value.set(Math.round(W*d),Math.round(H*d))}
function size(){W=innerWidth;H=cv.clientHeight||innerHeight;res();const a=W/H;tall=a<1;
  // cover on wide screens; on tall ones shrink the engine so all of it fits across
  let k=a/1.77778;if(k<=1){zoom=tall?clamp(.42/k,1.5,1.9):1;U.fit.value.set(k*zoom,zoom,0)}else U.fit.value.set(1,1/k,(1-1/k)*.55);
  lc.width=Math.min(2560,Math.round(W*Math.min(devicePixelRatio||1,1.75)));lc.height=1;lkey='';
  const o={type:THREE.HalfFloatType,depthBuffer:false},fw=Math.round(FS*Math.max(1,a)),fh=Math.round(FS*Math.max(1,1/a));fa?.dispose();fb?.dispose();fa=new THREE.WebGLRenderTarget(fw,fh,o);fb=fa.clone();fluid.uniforms.px.value.set(1/fw,1/fh);fluid.uniforms.asp.value=a}
// ---------- picture sequences: frames near the current one are decoded early and sent to the graphics card one at a time
const pool={},busy=new Set(),ripe=[],near={},BUF={intro:12,dive:11,inside:9};
const makePool=async(k,i)=>{const b=await bmp(blobs[k][i]);pool[k]=[];for(let n=0;n<BUF[k];n++){const x={t:mk(b,false),i:n?-1:i};R.initTexture(x.t);pool[k].push(x)}};
const have=(k,i)=>pool[k].find(x=>x.i===i);
function want(k,f,dir=1){const n=NF[k],i=clamp(Math.floor(f),0,n-1),d=dir<0?-1:1,A=BUF[k]-3;near[k]={i:f,d,t:prev};
  for(let o=0;o<A;o++)for(const j of o<2?[i+o*d]:[i+o*d,...(o===2?[i-d]:[])]){const id=k+':'+j;if(j<0||j>=n||!blobs[k][j]||have(k,j)||busy.has(id)||busy.size>=5)continue;busy.add(id);bmp(blobs[k][j]).then(b=>ripe.push({k,j,b,id}),()=>busy.delete(id))}
  // blend the closest pictures on either side of the wanted moment; normally these are neighbours
  let lo=null,hi=null;for(const x of pool[k])if(x.i>=0){if(x.i<=f&&(!lo||x.i>lo.i))lo=x;if(x.i>f&&(!hi||x.i<hi.i))hi=x}
  if(lo&&hi&&hi.i-lo.i<=4)return[lo,hi,(f-lo.i)/(hi.i-lo.i)];const one=!hi||lo&&f-lo.i<=hi.i-f?lo:hi;return[one,one,0]}
const cost=(k,x)=>{const n=near[k];if(x.i<0)return 1e6;const o=(x.i-n.i)*n.d;return o<0?-o*2.2:o};
// each picture goes over in strips, a few megabytes per screen refresh, and is only shown once it is complete
const carrier=new THREE.Texture(),strip=new THREE.Box2(),spot=new THREE.Vector2(),STRIPS=film?4:small?1:3;carrier.generateMipmaps=false;let job=null;
function upload(){
  let n=ripe.length>2?2:1;while(n-->0){
    while(!job&&ripe.length){const {k,j,b,id}=ripe.shift(),drop=()=>{b.close();busy.delete(id)};if(!pool[k]||!near[k]||prev-near[k].t>.6||have(k,j)){drop();continue}
      let w=null,m=-1;for(const x of pool[k]){const c=cost(k,x);if(c>m&&!shownNow.has(x)){m=c;w=x}}if(!w||cost(k,{i:j})>=m){drop();continue}w.i=-1;job={k,j,b,id,w,row:0}}
    if(!job)return;const {b,w}=job,h=b.height,y0=Math.floor(h*job.row/STRIPS),y1=Math.floor(h*(job.row+1)/STRIPS);
    if(pool[job.k]){carrier.image=b;strip.min.set(0,y0);strip.max.set(b.width,y1);R.copyTextureToTexture(carrier,w.t,strip,spot.set(0,y0))}else job.row=STRIPS;
    if(++job.row>=STRIPS){if(pool[job.k])w.i=job.j;b.close();busy.delete(job.id);job=null}}}
const shownNow=new Set();
// at rest, the full-size version of the picture on screen is fetched and faded in; it fades out as soon as things move again
const big={k:'',i:-1,q:0,busy:false,rest:0,tex:null,b:null,row:0};
function settle(dt,k,f,moving){if(!sharp||film||still)return;const i=k==='dive'?Math.floor(f+1e-3):Math.round(f);big.rest=moving?0:big.rest+dt;const fits=big.k===k&&big.i===i&&!big.busy;
  if(k&&big.rest>.16&&!fits&&!big.busy&&big.q<.01){big.busy=true;big.k=k;big.i=i;fetch(url(k,i,dir)).then(r=>r.ok?r.blob():Promise.reject(r.status)).then(bmp).then(b=>{big.b=b;big.row=0}).catch(()=>{big.busy=false;big.rest=-9})}
  if(big.b){const b=big.b;if(!big.tex){big.tex=mk(b,false);R.initTexture(big.tex);big.b=null;big.busy=false;U.H.value=big.tex}else{const y0=Math.floor(b.height*big.row/8),y1=Math.floor(b.height*(big.row+1)/8);carrier.image=b;strip.min.set(0,y0);strip.max.set(b.width,y1);R.copyTextureToTexture(carrier,big.tex,strip,spot.set(0,y0));if(++big.row===8){b.close();big.b=null;big.busy=false}}}
  const on=fits&&big.rest>.16;big.q+=((on?1:0)-big.q)*(1-Math.exp(-dt*(on?6:22)));if(big.q<.004&&!on)big.q=0;
  U.hd.value=k==='dive'&&big.k===k?big.q:0;U.hi.value=k==='inside'&&big.k===k?big.q:0;if(k==='dive'&&big.k===k){const p=place(big.i,f);U.hz.value.set(p[0],p[1])}}
// where the camera stood for dive frame f (same formula as render/shots.py), so a picture can be moved to match in-between moments
const D0=Math.hypot(10.7,.155),D1=Math.hypot(.62,.025);const camAt=f=>{const t=clamp(f/(NF.dive-1)),e=t*t*(3-2*t)*.55+t*.45,d=Math.exp(Math.log(D0)+(Math.log(D1)-Math.log(D0))*e),q=1-(d-D1)/(D0-D1),l=85-35*e;return{s:l/d,z:1.085+(1.575-1.085)*q}};
const place=(i,f)=>{const a=camAt(i),b=camAt(f);return[b.s/a.s,(b.z-a.z)*b.s/36*1.77778]};
// ---------- pointer
const pt={x:.5,y:.6,mx:.5,my:.6,px:.5,py:.6,act:0,on:0,used:false,last:-9};const mv=e=>{pt.x=e.clientX/W;pt.y=1-e.clientY/H;pt.used=true;pt.last=performance.now()/1000;if(!pt.on){pt.px=pt.mx=pt.x;pt.py=pt.my=pt.y;pt.on=1}};addEventListener('pointermove',mv,{passive:true});addEventListener('pointerdown',e=>{pt.on=0;mv(e)},{passive:true});document.documentElement.addEventListener('pointerleave',()=>pt.on=0);
// ---------- scroll story
const hero=$('.hero'),fire=$('.fire'),inn=$('.in'),h2=fire.children;let sp=0,sm=0,sv=0,start=0,intro0=0,ready=false,prev=0;const root=$('#top');
const show=(e,o,y=0)=>{e.style.opacity=o.toFixed(3);e.style.visibility=o<.004?'hidden':'visible';if(!still)e.style.transform=y?`translateY(${y.toFixed(1)}px)`:''};
function tick(ms){requestAnimationFrame(tick);const t=ms/1000,dt=Math.min(.05,t-prev||.016);const raw=t-prev;prev=t;if(!ready)return;
  const goal=clamp(scrollY/Math.max(1,root.offsetHeight-innerHeight));const was=sp;if(still)sp=sm=goal;else{const n=Math.max(1,Math.round(dt*240)),h=1-Math.exp(-dt/n*15);for(let i=0;i<n;i++){sm+=(goal-sm)*h;sp+=(sm-sp)*h}if(Math.abs(goal-sp)+Math.abs(goal-sm)<2e-5)sp=sm=goal}if(sp!==was)sv=sp-was; // two gentle followers in a row: no jerk when a wheel click starts or stops
  const ti=still?9:t-intro0,io=clamp(ti/2.1),lk=clamp((ti-1.55)/1.3),ui=ss(2.3,3,ti);
  if(!still&&ti>.4&&raw<.2){lap.push(raw);if(lap.length===60){const m=lap.sort((a,b)=>a-b)[30];lap.length=0;if(m>1/46&&qual>.8){qual=Math.max(.8,qual*.9);res()}}} // slower graphics: draw fewer pixels
  U.t.value=still?0:t%600;U.intro.value=still?1:io;shownNow.clear();const use=(k,f,A,B,m,mv)=>{const [a,b,x]=want(k,f,k==='intro'?1:sv);shownNow.add(a);shownNow.add(b);U[A].value=a.t;U[B].value=b.t;U[m].value=x;if(mv){const p=place(a.i,f),q=place(b.i,f);U.fz.value.set(p[0],p[1],q[0],q[1])}};if(!still&&ti<0)want('intro',0);if(io<1&&!still){U.fz.value.set(1,0,1,0);use('intro',io*(NF.intro-1),'F','G','fm')}
  const b=ss(.04,.27,sp),op=ss(.42,.52,sp),dv=clamp((sp-.52)/.22),ip=clamp((sp-.745)/.17);
  U.burn.value=still?(sp>.14?1:0):b;U.open.value=still?(sp>.45?1:0):op;const ds=still?0:dv;U.dive.value=ds;
  if(io>=1&&pool.intro&&ti>3.5){for(const x of pool.intro){x.t.image?.close?.();x.t.dispose()}pool.intro=null;if(U.F.value&&sp<.36){U.F.value=pool.dive[0].t;U.G.value=pool.dive[0].t}}
  if(!still&&io>=1&&sp>.36&&sp<.80)use('dive',ds*(NF.dive-1),'F','G','fm',true);
  const fl=still?0:Math.max(0,1-Math.abs(sp-.742)/.030);U.flash.value=fl*fl*(3-2*fl)*1.25;U.ins.value=still?(sp>.7?1:0):ss(.734,.748,sp);
  if(sp>.66||still){use('inside',(still?1:1-Math.pow(1-ip,1.4))*(NF.inside-1),'I','J','im2');U.iz.value=1.02+Math.pow(Math.max(0,sp-.915),1.0)*.35;U.hot.value=.25+.75*(1-ip)}
  {const k=sp>.75?'inside':ds>0&&sp<.735?'dive':'';settle(dt,k,k==='dive'?ds*(NF.dive-1):(1-Math.pow(1-ip,1.4))*(NF.inside-1),Math.abs(goal-sp)>2e-4)}
  upload();letters(still?1:lk);U.lf.value=tall?1-ss(.21,.26,sp):1-ss(.44,.54,sp);
  if(zoom>1){const z=zoom+(1-zoom)*ss(.40,.52,sp);U.fit.value.set(W/H/1.77778*z,z,0)} // phones: push in as the engine opens
  show(hero,ui*(1-ss(.03,.09,sp)));const f1=ss(.25,.31,sp)*(1-ss(.42,.47,sp)),f2=ss(.30,.36,sp)*(1-ss(.42,.47,sp));fire.style.opacity=1;fire.style.visibility=f1+f2>.004?'visible':'hidden';show(h2[0],f1,(1-ss(.25,.32,sp))*50);show(h2[1],f2,(1-ss(.30,.37,sp))*50);
  const c=still?(sp>.72?1:0):ss(.86,.95,sp);show(inn,c);U.calm.value=c;inn.children[0].style.transform=still?'':`translateY(${((1-c)*44).toFixed(1)}px)`;inn.classList.toggle('on',c>.6);
  document.body.classList.toggle('dark',sp>.183);
  // before anyone moves the mouse, one slow pass shows that there is something underneath
  const auto=!still&&!pt.used&&ti>3.3&&ti<6.3&&sp<.03,u=fluid.uniforms,N=still?0:clamp(Math.ceil(dt*110),1,4),h=dt/Math.max(1,N);
  const gate=(1-ss(.05,.09,sp)*(1-ss(.27,.30,sp)))*(1-ss(.40,.44,sp));u.r.value=tall?.080:.108;
  for(let n=1;n<=N;n++){let x=pt.x,y=pt.y,on=pt.on&&t-pt.last<.14?1:0;if(auto){const k=clamp((ti-dt+h*n-3.3)/3),e=k*k*(3-2*k);x=.5+Math.sin(e*7.4)*(tall?.24:.115);y=tall?.95-e*.50:.92-e*.82;on=k<.97?1:0;if(!pt.auto){pt.px=pt.mx=x;pt.py=pt.my=y;pt.auto=1}}
    const g=1-Math.exp(-h*30);pt.mx+=(x-pt.mx)*g;pt.my+=(y-pt.my)*g;const nx=pt.px+(pt.mx-pt.px)*g,ny=pt.py+(pt.my-pt.py)*g;pt.act+=(on-pt.act)*(1-Math.exp(-h*(on?26:9)));
    u.p.value=fa.texture;u.a.value.set(pt.px,pt.py);u.b.value.set(nx,ny);u.f.value=pt.act*gate;u.dt.value=h;draw(fluid,fb);[fa,fb]=[fb,fa];pt.px=nx;pt.py=ny}
  U.Q.value=fa.texture;
  const mk1=1-Math.exp(-dt*4);if(!still&&pt.used){U.mx.value.x+=((pt.px-.5)*2-U.mx.value.x)*mk1;U.mx.value.y+=((pt.py-.5)*2-U.mx.value.y)*mk1}
  draw(comp)}
// ---------- start
const num=$('#n'),ld=$('#load');
const count=()=>new Promise(res=>{const t0=performance.now();let fin=0;const step=now=>{const real=loaded?1:total?done/total:0,lim=still?100:Math.min(100,(now-t0)/19);const g=Math.min(real*100,lim);shown+=(g-shown)*.22;if(g-shown<.4)shown=g;const n=Math.floor(shown+.01);num.textContent=n;ld.setAttribute('aria-valuenow',n);lights.forEach((l,i)=>l.classList.toggle('on',n>=(i+1)*11));if(n>=100&&loaded){
    if(still)return res();if(!fin)fin=now;const k=clamp((now-fin-260)/420);if(k>0){num.textContent=100+Math.round(9*k);num.parentElement.classList.add('over')}if(k>=1&&now-fin>980)return res()}requestAnimationFrame(step)};requestAnimationFrame(step)});
let loaded=false;performance.mark('code');Promise.all(jobs).then(()=>(performance.mark('needed'),Promise.race([Promise.allSettled(soft),new Promise(q=>setTimeout(q,Math.max(0,5000-performance.now())))]))).then(async()=>{performance.mark('enough');for(const k of stills)U[k].value=mk(T[k]);for(const k in NF)await makePool(k,k==='inside'?NF.inside-1:0);U.F.value=U.G.value=pool.intro[0].t;U.I.value=U.J.value=pool.inside[0].t;size();letters(0);U.Q.value=fa.texture;R.initTexture(LT);
  // draw every scene once behind the loading screen, so nothing is prepared for the first time while it is on show
  for(const [b,o,d,n] of [[0,0,0,0],[.5,0,0,0],[1,.5,0,0],[1,1,.5,0],[1,1,1,1]]){U.burn.value=b;U.open.value=o;U.dive.value=d;U.ins.value=n;draw(comp)}U.burn.value=U.open.value=U.dive.value=U.ins.value=0;draw(comp);loaded=true;performance.mark('ready');for(let i=0;i<6;i++)more()}).catch(e=>{console.error(e);plain()});
count().then(()=>{document.body.classList.remove('loading');if('scrollRestoration'in history)history.scrollRestoration='manual';ready=true;intro0=performance.now()/1000+(still?-9:.45);ld.classList.add(still?'off':'go');setTimeout(()=>ld.classList.add('off'),1250)});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(loaded&&(innerWidth!==W||Math.abs(innerHeight-H)>120))size()},120)});
document.querySelector('header .cta').addEventListener('click',e=>{e.preventDefault();scrollTo({top:root.offsetHeight,behavior:still?'auto':'smooth'})});$('.logo').addEventListener('click',e=>{e.preventDefault();scrollTo({top:0,behavior:still?'auto':'smooth'})});
requestAnimationFrame(tick);window.__od={U,big,pool,busy,get sp(){return sp},get qual(){return qual},get left(){return later.length},get lag(){return ripe.length}};
