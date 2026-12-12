'use strict';
// Reproduce V4.4 pose GIFs with Node.js, no external dependencies.
// See assets/pose-v44-notes.md for pinned CC0 inputs.
function makeMeshRenderer(){
/* Original software renderer for CC0 MakeHuman derivative Form v2.1.0.
 * Input: figure.json and figure.bin from blwsk/exercise-animations.
 * All poses authored here; no clinical validation. */
const V=(x,y,z)=>[x,y,z], add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>V(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]),norm=a=>mul(a,1/(Math.hypot(...a)||1)),len=a=>Math.hypot(...a),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),rad=x=>x*Math.PI/180;
const I=[1,0,0,0,1,0,0,0,1], apply=(m,a)=>[m[0]*a[0]+m[1]*a[1]+m[2]*a[2],m[3]*a[0]+m[4]*a[1]+m[5]*a[2],m[6]*a[0]+m[7]*a[1]+m[8]*a[2]], mm=(a,b)=>a.map((_,i)=>a[Math.floor(i/3)*3]*b[i%3]+a[Math.floor(i/3)*3+1]*b[3+i%3]+a[Math.floor(i/3)*3+2]*b[6+i%3]);
function axis(a,t){let [x,y,z]=norm(a),c=Math.cos(t),s=Math.sin(t),d=1-c;return [c+x*x*d,x*y*d-z*s,x*z*d+y*s,y*x*d+z*s,c+y*y*d,y*z*d-x*s,z*x*d-y*s,z*y*d+x*s,c+z*z*d]}
function align(a,b){a=norm(a);b=norm(b);const d=cl(dot(a,b),-1,1),c=cross(a,b);if(len(c)<1e-7)return d>0?I:axis(Math.abs(a[0])<.8?cross(a,V(1,0,0)):cross(a,V(0,1,0)),Math.PI);return axis(c,Math.acos(d))}
function prepare(meta,bytes){
 if(bytes.byteLength!==meta.bytes)throw Error('mesh size');
 const read=(k,C)=>new C(bytes.buffer,bytes.byteOffset+meta.layout[k].offset,meta.layout[k].length);
 return {meta,p:read('position',Float32Array),j:read('skinIndex',Uint16Array),w:read('skinWeight',Float32Array),tri:read('index',Uint32Array),bones:meta.bones.map(b=>b.head)};
}
function pose(mesh,kind,t){
 const standing=kind==='wall-squat',bridge=kind==='bridge', base=standing?[0,0,1,0,1,0,-1,0,0]:[0,-1,0,0,0,1,-1,0,0];
 const H=mesh.bones.map(x=>apply(base,x)),hip=H[0], n=mesh.meta.vertices, mats=H.map(()=>I), targets=H.map(()=>null);
 const L1=len(sub(H[7],H[6])),L2=len(sub(H[8],H[7])),hipZ=Math.abs(H[6][2]);
 let p,torsoR=I;
 const ankY=kind==='heel-slide'?.064:.075;
 let shCenter,baseHip=standing?V(.155,.966,0):V(.91,.092,0);
 function solve(h,a,sign){const d=len(sub(a,h)),u=norm(sub(a,h)),q=(L1*L1-L2*L2+d*d)/(2*d),r=Math.sqrt(Math.max(0,L1*L1-q*q)),perp=norm(cross(V(0,0,1),u));if(d>L1+L2+1e-6||d<Math.abs(L1-L2))throw Error('unreachable');return add(add(h,mul(u,q)),mul(perp,sign*r))}
 function kneeAngle(h,k,a){return 180-Math.acos(cl(dot(norm(sub(h,k)),norm(sub(a,k))),-1,1))*180/Math.PI}
 const A=[];
 if(standing){
   const dx=.21,theta=rad(25*t),dist=Math.sqrt(L1*L1+L2*L2+2*L1*L2*Math.cos(theta));
   p=V(.155,ankY+Math.sqrt(dist*dist-dx*dx),0);
   A.push(V(.155+dx,ankY,H[6][2]),V(.155+dx,ankY,H[12][2]));
 }else{
   p=baseHip.slice();
   if(bridge){const rise=.155*t,span=.48;torsoR=axis(V(0,0,1),Math.asin(rise/span));const shoulder=mul(add(sub(H[3],hip),sub(H[9],hip)),.5);p=add(baseHip,sub(shoulder,apply(torsoR,shoulder)));}
   // With hip and ankle height fixed, choose horizontal reach corresponding to a shallow angle.
   const y0=baseHip[1]-ankY,reach=deg=>Math.sqrt(L1*L1+L2*L2+2*L1*L2*Math.cos(rad(deg))-y0*y0);
   const a0=baseHip[0]+reach(bridge?73:3),a1=bridge?a0:baseHip[0]+reach(55);
   A.push(V(a0+(a1-a0)*t,ankY,H[6][2]),V(a0,ankY,H[12][2]));
 }
 function set(i,m,t){mats[i]=m;targets[i]=t}
 function torso(i){return add(p,apply(torsoR,sub(H[i],hip)))}
 set(0,torsoR,p);set(1,torsoR,p);
 // Keep neck and head in the resting position in the bridge. The upper back moves only slightly.
 set(2,I,standing?torso(2):add(add(baseHip,sub(H[2],hip)),V(0,-.044,0)));
 const angles=[];
 for(let s=0;s<2;s++){
  const i=s?12:6,h=add(p,sub(H[i],hip)),a=A[s],k=solve(h,a,standing?1:1);
  // In standing, perp=(-uy,ux) points forward; in supine it points upward.
  const r1=align(sub(H[i+1],H[i]),sub(k,h)),r2=align(sub(H[i+2],H[i+1]),sub(a,k));
  set(i,r1,h);set(i+1,r2,k);set(i+2,bridge?axis(V(0,0,1),-Math.PI/2):I,a);angles.push(kneeAngle(h,k,a));
 }
 for(let s=0;s<2;s++){
  const i=s?9:3, shoulder=standing?torso(i):add(baseHip,sub(H[i],hip)),l1=len(sub(H[i+1],H[i])),l2=len(sub(H[i+2],H[i+1])),sign=Math.sign(H[i][2]);
  const d1=standing?norm(V(.025,-1,sign*.13)):norm(V(1,-.13,sign*.19));
  const d2=standing?norm(V(.01,-1,sign*.03)):norm(V(1,-.025,sign*.035));
  const elbow=add(shoulder,mul(d1,l1)),hand=add(elbow,mul(d2,l2)),r1=align(sub(H[i+1],H[i]),d1),r2=align(sub(H[i+2],H[i+1]),d2);
  // Align the direction of the relaxed fingers with the forearm; preserve the hand's internal mesh.
  const finger=s?36:21, handDir=sub(H[finger],H[i+2]);let rh=align(handDir,d2);
  if(!standing){const across=sub(H[s?33:18],H[s?42:27]),current=norm(sub(apply(rh,across),mul(d2,dot(apply(rh,across),d2)))),desired=norm(sub(V(0,0,sign),mul(d2,dot(V(0,0,sign),d2))));const ang=Math.atan2(dot(d2,cross(current,desired)),dot(current,desired));rh=mm(axis(d2,ang+Math.PI),rh)}
  set(i,r1,shoulder);set(i+1,r2,elbow);set(i+2,rh,hand);
  for(let f=s?30:15;f<(s?45:30);f++)set(f,rh,add(hand,apply(rh,sub(H[f],H[i+2]))));
 }
 if(targets.some(x=>!x))throw Error('incomplete bone pose');
 const rs=mats.map(m=>mm(m,base)),trans=targets.map((a,i)=>sub(a,apply(rs[i],mesh.bones[i])));
 const out=new Float32Array(n*3), P=mesh.p, J=mesh.j,W=mesh.w;
 for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];let a=0,b=0,c=0;for(let k=0;k<4;k++){let bidx=J[i*4+k],w=W[i*4+k];if(w===0)continue;const m=rs[bidx],t=trans[bidx];a+=(m[0]*x+m[1]*y+m[2]*z+t[0])*w;b+=(m[3]*x+m[4]*y+m[5]*z+t[1])*w;c+=(m[6]*x+m[7]*y+m[8]*z+t[2])*w;}out[i*3]=a;out[i*3+1]=b;out[i*3+2]=c;}
 return {p:out,angles};
}
function render(mesh,kind,t,W,H){
 const {p,angles}=pose(mesh,kind,t),standing=kind==='wall-squat',N=mesh.meta.vertices,tri=mesh.tri,nrm=new Float32Array(p.length);
 let minY=Infinity,maxY=-Infinity,minX=Infinity,maxX=-Infinity;
 for(let k=0;k<p.length;k+=3){minX=Math.min(minX,p[k]);maxX=Math.max(maxX,p[k]);minY=Math.min(minY,p[k+1]);maxY=Math.max(maxY,p[k+1]);}
 // Keep the ground line fixed across every frame, not dynamically cropped.
 const floor=0,inc=rad(standing?3:10),up=V(0,Math.cos(inc),-Math.sin(inc)),dep=V(0,Math.sin(inc),Math.cos(inc)),scale=standing?H/2.02:W/2.04, cx=standing?W*.36:W*.5,cy=standing?H*.93:H*.83,ox=standing?.155:1.0;
 const s=new Float32Array(N*3), lit=new Float32Array(N), colors=new Uint8Array(N),zb=new Float32Array(W*H),pix=new Uint8Array(W*H);zb.fill(-1e9);
 const palette=[];
 for(let j=0;j<64;j++){let q=j/63;palette.push([Math.round(9+35*q),Math.round(12+39*q),Math.round(17+49*q)])}
 for(let j=0;j<96;j++){let q=j/95;palette.push([Math.round(32+213*q),Math.round(40+205*q),Math.round(62+187*q)])}
 for(let j=0;j<64;j++){let q=j/63;palette.push([Math.round(10+75*q),Math.round(12+79*q),Math.round(16+91*q)])}
 for(let j=0;j<32;j++){let q=j/31;palette.push([Math.round(8+38*q),Math.round(16+51*q),Math.round(28+68*q)])}
 for(let y=0;y<H;y++){let f=y/H,bg=Math.round(9+18*f);pix.fill(bg,y*W,(y+1)*W);if(y>cy-24)for(let x=0;x<W;x++){const d=Math.abs(x-W*.5)/(W*.5);pix[y*W+x]=Math.round(cl(30+12*(1-d)-.08*(y-cy),16,47));}}
 if(!standing){const lo=Math.max(0,Math.floor(cx+(.02-ox)*scale)),hi=Math.min(W-1,Math.ceil(cx+(1.96-ox)*scale)),top=Math.floor(cy-25),bot=Math.min(H-1,Math.ceil(cy+29));for(let y=Math.max(0,top);y<=bot;y++)for(let x=lo;x<=hi;x++){const edge=Math.min(x-lo,hi-x);if(edge<3&&(y<top+3||y>bot-3))continue;pix[y*W+x]=224+cl(Math.round(13+9*(1-(y-top)/(bot-top))),0,31)}}
 if(standing){const wallX=Math.round(cx+(.058-ox)*scale);for(let y=0;y<cy;y++)for(let x=0;x<wallX;x++)pix[y*W+x]=Math.round(24+11*x/wallX);for(let y=0;y<cy;y++)for(let x=wallX-4;x<wallX;x++)if(x>=0)pix[y*W+x]=38;}
 // Compute a softly blurred contact shadow by stamping projected vertex positions on the floor.
 const shadow=new Float32Array(W*H);
 for(let i=0;i<N;i+=8){const x=p[i*3],y=p[i*3+1],z=p[i*3+2],px=Math.round(cx+(x-ox)*scale),py=Math.round(cy+Math.sin(inc)*z*scale);if(px<0||px>=W||py<0||py>=H)continue;const r=cl(Math.round(7+Math.max(0,y)*17),6,19),a=.08/(1+4*Math.max(0,y));for(let yy=Math.max(0,py-r);yy<Math.min(H,py+r);yy+=2)for(let xx=Math.max(0,px-r);xx<Math.min(W,px+r);xx+=2){let d=((xx-px)**2+(yy-py)**2)/(r*r);if(d<1)shadow[yy*W+xx]=Math.min(.65,shadow[yy*W+xx]+a*(1-d))}}
 for(let y=Math.max(0,Math.floor(cy-55));y<Math.min(H,cy+55);y++)for(let x=0;x<W;x++){let k=y*W+x,ss=shadow[(y&~1)*W+(x&~1)];if(ss){let m=pix[k];pix[k]=m>=224?224+Math.round((m-224)*(1-ss)):Math.max(4,Math.round(m*(1-ss))) }}
 // Smooth vertex normals from the deformed surface.
 for(let i=0;i<tri.length;i+=3){let a=tri[i]*3,b=tri[i+1]*3,c=tri[i+2]*3;let ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const k of [a,b,c]){nrm[k]+=x;nrm[k+1]+=y;nrm[k+2]+=z}}
 const key=norm(V(-.42,.78,.58)),rim=norm(V(-.4,.25,-.83)),fill=norm(V(.55,.15,.8));
 for(let i=0;i<N;i++){let a=i*3,x=p[a],y=p[a+1],z=p[a+2],nn=norm(V(nrm[a],nrm[a+1],nrm[a+2]));s[a]=cx+(x-ox)*scale;s[a+1]=cy-(y*up[1]+z*up[2])*scale;s[a+2]=y*dep[1]+z*dep[2];const d=Math.max(0,dot(nn,key)),f=Math.max(0,dot(nn,fill)),r=Math.max(0,dot(nn,rim)),spec=Math.pow(Math.max(0,dot(nn,norm(add(key,dep)))),22);lit[i]=cl(.21+.53*d+.13*f+.13*r+.10*spec,0,1);
   // Opaque shorts color for pelvis and upper thighs, independent of pose.
   colors[i]=mesh.p[a+1]>.68&&mesh.p[a+1]<1.075&&Math.abs(mesh.p[a])<.30?1:0;
 }
 for(let i=0;i<tri.length;i+=3){
  const ia=tri[i],ib=tri[i+1],ic=tri[i+2],a=ia*3,b=ib*3,c=ic*3,ax=s[a],ay=s[a+1],bx=s[b],by=s[b+1],cx1=s[c],cy1=s[c+1],den=(by-cy1)*(ax-cx1)+(cx1-bx)*(ay-cy1);if(Math.abs(den)<1e-7)continue;
  const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx1))),x1=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx1))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy1))),y1=Math.min(H-1,Math.ceil(Math.max(ay,by,cy1)));
  const ca=mesh.p[a+1],cb=mesh.p[b+1],cc=mesh.p[c+1],xa=mesh.p[a],xb=mesh.p[b],xc=mesh.p[c];
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let u=((by-cy1)*(x+.5-cx1)+(cx1-bx)*(y+.5-cy1))/den,v=((cy1-ay)*(x+.5-cx1)+(ax-cx1)*(y+.5-cy1))/den,w=1-u-v;if(u<-.00001||v<-.00001||w<-.00001)continue;const zz=u*s[a+2]+v*s[b+2]+w*s[c+2],k=y*W+x;if(zz<=zb[k])continue;zb[k]=zz;let l=u*lit[ia]+v*lit[ib]+w*lit[ic];const restY=u*ca+v*cb+w*cc,restX=u*xa+v*xb+w*xc,cloth=restY>.69&&restY<1.075&&Math.abs(restX)<.30;const edge=Math.min(restY-.69,1.075-restY);if(cloth){const seam=edge<.003?.66:1;pix[k]=160+Math.round(cl(l*seam,0,1)*63)}else{pix[k]=64+Math.round(cl(l,0,1)*95)}}
 }
 return {pixels:pix,palette,angles,bounds:[minX,maxX,minY,maxY]};
}
return {prepare,pose,render};
}
module.exports=makeMeshRenderer;
if(require.main===module){const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');const [metaPath,meshPath]=process.argv.slice(2);if(!metaPath||!meshPath)throw Error('Usage: node tools/generate-mesh-gifs.cjs figure.json figure.bin');const meta=JSON.parse(fs.readFileSync(metaPath,'utf8')),raw=fs.readFileSync(meshPath);if(crypto.createHash('sha256').update(raw).digest('hex')!=='abcca3ea712ddadde2a27c1e51a68685d7201d65d4ad49c60c736e7ea1835927'||meta.sha256!=='abcca3ea712ddadde2a27c1e51a68685d7201d65d4ad49c60c736e7ea1835927'||meta.version!=='2.1.0')throw Error('Unexpected source mesh');const api=makeMeshRenderer(),m=api.prepare(meta,Uint8Array.from(raw)),gif=require('./generate-3d-gifs.cjs')(),dir=path.join(__dirname,'..','assets'),ts=[0,.2,.4,.6,.8,1,.8,.6,.4,.2],delays=[60,20,20,20,20,60,20,20,20,20];for(const name of ['heel-slide','bridge','wall-squat']){const W=name==='wall-squat'?720:1024,H=name==='wall-squat'?960:400,frames=new Map();for(const t of new Set(ts))frames.set(t,api.render(m,name,t,W,H));const palette=frames.get(0).palette;fs.writeFileSync(path.join(dir,name+'-v44.gif'),gif.gif(W,H,ts.map(t=>frames.get(t).pixels),delays,palette));for(const [suffix,t] of [['start',0],['end',1]])fs.writeFileSync(path.join(dir,name+'-'+suffix+'-v44.gif'),gif.gif(W,H,[frames.get(t).pixels],[100],palette));}}
