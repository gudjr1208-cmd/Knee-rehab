'use strict';
// Reproduce original V4.3 three-dimensional pose guides with Node.js (no dependencies).
function makeRenderer(){
/* Original offline rehabilitation 3D mannequin renderer. No external dependencies.
   Orthographic ray/ellipsoid intersections; joint coordinates are controlled, not image morphs.
   GIF89a encoder uses bounded 9-bit LZW dictionaries. Not clinical motion capture. */
const V=(x,y,z=0)=>[x,y,z], add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]), mul=(a,k)=>a.map(x=>x*k), dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>V(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]), norm=a=>mul(a,1/(Math.hypot(...a)||1)), mid=(a,b,t=.5)=>add(mul(a,1-t),mul(b,t)), clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const rad=x=>x*Math.PI/180;
const P=[];for(let i=0;i<64;i++){let t=i/63;P.push([Math.round(11+37*t),Math.round(14+41*t),Math.round(19+48*t)])}for(let i=0;i<64;i++){let t=i/63;P.push([Math.round(60+186*t),Math.round(65+179*t),Math.round(75+170*t)])}for(let i=0;i<64;i++){let t=i/63;P.push([Math.round(13+60*t),Math.round(19+63*t),Math.round(29+74*t)])}for(let i=0;i<64;i++){let t=i/63;P.push([Math.round(17+65*t),Math.round(41+96*t),Math.round(65+112*t)])}
function frame(kind,t,W,H){
 const upright=kind==='wall-squat',side=kind==='side-lying',incl=rad(upright?4:12),up=V(0,Math.cos(incl),-Math.sin(incl)),depth=V(0,Math.sin(incl),Math.cos(incl)),sc=upright?Math.min(W/105,H/190):Math.min(W/189,H/91),cx=upright?W*.43:W*.5,cy=upright?H*.91:H*.78,ox=upright?0:90,light=norm(V(-.52,.8,.5));
 const pix=new Uint8Array(W*H),zbuf=new Float32Array(W*H),matbuf=new Uint8Array(W*H);zbuf.fill(-1e6);
 const proj=a=>[cx+(a[0]-ox)*sc,cy-dot(a,up)*sc,dot(a,depth)];
 for(let y=0;y<H;y++){const v=clamp(Math.round(4+27*y/H),0,63);pix.fill(v,y*W,(y+1)*W)}
 function ellipse(c,axes,r,mat){
  const pc=proj(c),maxr=Math.max(...r)*sc+2,x0=Math.max(0,Math.floor(pc[0]-maxr)),x1=Math.min(W-1,Math.ceil(pc[0]+maxr)),y0=Math.max(0,Math.floor(pc[1]-maxr)),y1=Math.min(H-1,Math.ceil(pc[1]+maxr));
  // Ray in ellipsoid's local coordinate system; local axes and radii are exact.
  const X=axes.map((a,i)=>a[0]/r[i]),U=axes.map((a,i)=>dot(a,up)/r[i]),D=axes.map((a,i)=>dot(a,depth)/r[i]),A=dot(D,D);
  for(let y=y0;y<=y1;y++){const sy=(pc[1]-y-.5)/sc,uy=U[0]*sy,vy=U[1]*sy,wy=U[2]*sy;
   for(let x=x0;x<=x1;x++){const sx=(x+.5-pc[0])/sc,b0=X[0]*sx+uy,b1=X[1]*sx+vy,b2=X[2]*sx+wy,B=b0*D[0]+b1*D[1]+b2*D[2],C=b0*b0+b1*b1+b2*b2-1,disc=B*B-A*C;if(disc<0)continue;
    const q=(-B+Math.sqrt(disc))/A,zz=pc[2]+q,k=y*W+x;const prior=zbuf[k],pm=matbuf[k];if(pm===mat&&prior>-1e4&&Math.abs(zz-prior)<1.7){const delta=1.7-Math.abs(zz-prior);zbuf[k]=Math.max(zz,prior)+delta*delta/(4*1.7);if(zz<prior)continue}else{if(zz<=prior)continue;zbuf[k]=zz}matbuf[k]=mat;
    const n0=(b0+q*D[0])/r[0],n1=(b1+q*D[1])/r[1],n2=(b2+q*D[2])/r[2],nx=axes[0][0]*n0+axes[1][0]*n1+axes[2][0]*n2,ny=axes[0][1]*n0+axes[1][1]*n1+axes[2][1]*n2,nz=axes[0][2]*n0+axes[1][2]*n1+axes[2][2]*n2,len=Math.hypot(nx,ny,nz)||1,diff=Math.max(0,(nx*light[0]+ny*light[1]+nz*light[2])/len),rim=Math.pow(1-Math.min(1,Math.abs((ny*depth[1]+nz*depth[2])/len)),2),tone=clamp(Math.round(12+43*diff+7*rim),0,63);pix[k]=mat*64+tone;
   }
  }
 }
 const axes=[V(1,0,0),V(0,1,0),V(0,0,1)];
 const oval=(c,x,y,z,m=1)=>ellipse(c,axes,[x,y,z],m);
 function axial(a,b,rx,rz,m=1,extra=0){const u=norm(sub(b,a)),v=norm(cross(V(0,0,1),u)),safe=Math.hypot(...v)<.1?V(1,0,0):v,w=norm(cross(u,safe));ellipse(mid(a,b),[u,safe,w],[Math.hypot(...sub(b,a))/2+extra,rx,rz],m)}
 function joint(c,r,m=1){oval(c,r,r,r,m)}
 function limb(h,k,a,far=false){axial(h,k,7.1,6.0,1,5.2);axial(k,a,4.7,4.5,1,4.5);joint(k,4.4);joint(a,3.2);axial(h,mid(h,k,.53),7.9,6.5,2,5)}
 function foot(a,dir=1){const f=add(a,V(5.2*dir,-1.3,0));axial(a,f,3.4,3.4,1,3.4);oval(add(f,V(1.7*dir,-.3,0)),4.0,2.9,3.3)}
 function arm(sh,el,ha){axial(sh,el,4,3.8,1,3.7);joint(el,2.9);axial(el,ha,2.8,2.6,1,3.5);axial(ha,add(ha,V(3.5,0,0)),1.7,2.4,1,1.2)}
 function body(sh,h,mode){const delta=sub(h,sh),u=norm(delta),v=norm(cross(V(0,0,1),u)),w=norm(cross(u,v));const sideMode=mode==='side';ellipse(mid(sh,h,.35),[u,v,w],[Math.hypot(...delta)*.43,sideMode?11:10,sideMode?10:12],1);ellipse(mid(sh,h,.73),[u,v,w],[Math.hypot(...delta)*.35,8.8,10.3],1);ellipse(h,[u,v,w],[11,9.2,12],2);oval(sh,7.8,8.6,sideMode?9.4:11.4);axial(sh,add(sh,V(mode==='upright'?0:-17,mode==='upright'?15:-1,0)),4.7,4.5,1,3.0)}
 function head(c,mode){oval(c,6.5,mode==='upright'?9.1:7.3,6.1);if(mode==='upright')oval(add(c,V(6.4,0,0)),1.6,1.8,1.3);else if(mode==='supine')oval(add(c,V(-1,6.8,0)),1.9,1.6,1.4)}
 function ik(h,a,L=42){const dx=a[0]-h[0],dy=a[1]-h[1],d=Math.hypot(dx,dy),m=mid(h,a),q=Math.sqrt(Math.max(0,L*L-d*d/4));if(d>2*L+1e-7)throw Error('unreachable knee '+d);return V(m[0]-dy/d*q,m[1]+dx/d*q,h[2])}
 function bend(h,a,L=42){return 2*Math.acos(clamp(Math.hypot(a[0]-h[0],a[1]-h[1])/(2*L),0,1))*180/Math.PI}
 let angle=null;
 // Matte floor and exercise mat. Shadow is drawn on the plane, not into the figure.
 function ground(){
  const yy=proj(V(0,0,17))[1],edge=proj(V(0,0,-17))[1],a=Math.max(0,Math.floor(Math.min(yy,edge))),b=Math.min(H-1,Math.ceil(Math.max(yy,edge))),xl=upright?Math.floor(W*.11):Math.max(0,Math.floor(proj(V(4,0,0))[0])),xr=upright?Math.floor(W*.9):Math.min(W-1,Math.ceil(proj(V(177,0,0))[0]));
  for(let y=a;y<=b;y++)for(let x=xl;x<=xr;x++){pix[y*W+x]=upright?28:192+clamp(Math.floor(31-(y-a)*.22),10,40);zbuf[y*W+x]=-9999}
  if(upright){const px=proj(V(-9.6,0,0))[0];for(let y=Math.floor(H*.04);y<Math.floor(cy+8);y++)for(let x=Math.max(0,Math.floor(px-13*sc));x<Math.min(W,Math.ceil(px));x++){pix[y*W+x]=clamp(Math.floor(35-10*(x-(px-13*sc))/(13*sc)),15,45);zbuf[y*W+x]=-9998}}
 }
 ground();
 if(upright){const gy=Math.round(cy);for(let y=gy;y<H;y++)for(let x=0;x<W;x++){if(zbuf[y*W+x]<-1e4||zbuf[y*W+x]===-9999)pix[y*W+x]=clamp(Math.round(24+(y-gy)*.12),0,40)}for(let x=Math.floor(W*.1);x<Math.floor(W*.9);x++)for(let y=gy;y<Math.min(H,gy+3);y++)pix[y*W+x]=42}
 if(kind==='heel-slide'||kind==='bridge'){
  const bridge=kind==='bridge', sh=V(39,10,0),hx=bridge?80-3*t:80,hy=bridge?11+19*t:11, h=V(hx,hy,0);
  const near=V(hx,hy,6.6),far=V(hx,hy,-6.6);
  const a=bridge?V(144,4.2,6.6):V(163-15*t,4.2,6.6),b=bridge?V(144,4.2,-6.6):V(163,4.2,-6.6);
  const k=ik(near,a),k2=ik(far,b);angle=bend(near,a);
  if(angle>=88)throw Error('deep flexion '+angle);
  limb(far,k2,b);foot(b);arm(V(39,10,-10),V(58,4,-12),V(78,3.5,-12));body(sh,h,'supine');head(V(19,8,0),'supine');limb(near,k,a);foot(a);arm(V(39,10,10),V(58,4.5,13),V(81,3.8,13));
 }else if(kind==='side-lying'){
  const sh=V(39,12,0),h=V(80,10,0),bottom=V(80,6.2,-2),top=V(80,17,2),ang=rad(20*t),kb=add(bottom,V(42,0,0)),ab=add(kb,V(42,0,0)),kt=add(top,V(42*Math.cos(ang),42*Math.sin(ang),0)),at=add(kt,V(42*Math.cos(ang),42*Math.sin(ang),0));angle=0;
  limb(bottom,kb,ab);foot(ab);body(sh,h,'side');head(V(19,13,0),'side');arm(V(38,8,-5),V(26,3,-4),V(18,12,-4));limb(top,kt,at);foot(at);arm(V(41,17,6),V(51,8,15),V(67,5,15));
 }else if(kind==='wall-squat'){
  const L=43,deg=25*t,dist=2*L*Math.cos(rad(deg/2)),ax=17,hx=-1,hy=4+Math.sqrt(dist*dist-(ax-hx)**2),h=V(hx,hy,0),sh=V(hx,hy+43,0),n=V(hx,hy,6),f=V(hx,hy,-6),a=V(ax,4,6),b=V(ax,4,-6);
  // For standing, solve the forward knee intersection, not the backward solution.
  function standingK(H,A){const dx=A[0]-H[0],dy=A[1]-H[1],d=Math.hypot(dx,dy),q=Math.sqrt(Math.max(0,L*L-d*d/4));return V((H[0]+A[0])/2-dy/d*q,(H[1]+A[1])/2+dx/d*q,H[2])}
  angle=bend(n,a,L);if(angle>30.001)throw Error('wall angle '+angle);
  limb(f,standingK(f,b),b);foot(b);arm(V(hx,hy+42,-10),V(hx+3,hy+20,-11),V(hx+6,hy+1,-11));body(sh,h,'upright');head(V(hx,hy+61,0),'upright');limb(n,standingK(n,a),a);foot(a);arm(V(hx+2,hy+40,10),V(hx+6,hy+19,11),V(hx+9,hy+1,11));
 }else throw Error('Unknown exercise '+kind);
 // Continuous-surface lighting from the smoothly combined depth field; retain per-shape
 // lighting near silhouettes and clothing boundaries to avoid flattening the figure.
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const k=y*W+x,m=matbuf[k];if(!m)continue;const z=zbuf[k],ne=[k-1,k+1,k-W,k+W];if(ne.some(i=>matbuf[i]!==m||Math.abs(z-zbuf[i])>2.6))continue;const gx=(zbuf[k+1]-zbuf[k-1])*sc*.5,gy=(zbuf[k-W]-zbuf[k+W])*sc*.5;const n=norm(sub(sub(depth,V(gx,0,0)),mul(up,gy))),diff=Math.max(0,dot(n,light)),rim=Math.pow(1-Math.abs(dot(n,depth)),2),shade=clamp(Math.round(12+43*diff+7*rim),0,63);pix[k]=m*64+Math.round(.8*shade+.2*(pix[k]%64))}
 return {pixels:pix,angle};
}
const ascii=s=>Array.from(s,c=>c.charCodeAt(0)),word=(a,n)=>{a.push(n&255,(n>>>8)&255)};
function lzw(p){let a=[],bits=0,count=0,dict=new Map(),next=258;
 function put(c){bits|=c<<count;count+=9;while(count>=8){a.push(bits&255);bits>>>=8;count-=8}}
 put(256);let prev=p[0];for(let i=1;i<p.length;i++){let q=p[i],key=(prev<<8)|q,code=dict.get(key);if(code!==undefined){prev=code;continue}put(prev);if(next<510){dict.set(key,next++);}else{put(256);dict.clear();next=258;}prev=q;}put(prev);put(257);if(count)a.push(bits&255);return a
}
function gif(W,H,frames,delays,palette=P){const a=ascii('GIF89a');word(a,W);word(a,H);a.push(0xf7,0,0);for(const c of palette)a.push(...c);a.push(0x21,0xff,11,...ascii('NETSCAPE2.0'),3,1,0,0,0);
 for(let i=0;i<frames.length;i++){a.push(0x21,0xf9,4,4);word(a,delays[i]);a.push(0,0,0x2c,0,0,0,0);word(a,W);word(a,H);a.push(0,8);const dat=lzw(frames[i]);for(let j=0;j<dat.length;j+=255){const b=dat.slice(j,j+255);a.push(b.length,...b)}a.push(0)}a.push(0x3b);return Uint8Array.from(a)
}
function base64(a){const abc='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';let out=[];for(let i=0;i<a.length;i+=3){const v=(a[i]<<16)|((a[i+1]||0)<<8)|(a[i+2]||0);out.push(abc[(v>>>18)&63]+abc[(v>>>12)&63]+(i+1<a.length?abc[(v>>>6)&63]:'=')+(i+2<a.length?abc[v&63]:'='))}return out.join('')}
function renderExercise(kind,preview=false){const W=kind==='wall-squat'?600:960,H=kind==='wall-squat'?780:420;const ts=preview?[1]:[0,.25,.5,.75,1,.75,.5,.25],ds=preview?[100]:[65,18,18,18,65,18,18,18],memo=new Map(),frames=[],angles=[];for(const t of ts){if(!memo.has(t))memo.set(t,frame(kind,t,W,H));const f=memo.get(t);frames.push(f.pixels);angles.push(f.angle)}return {width:W,height:H,angles,frames:frames.length,bytes:gif(W,H,frames,ds)}}
return {renderExercise,base64,frame,gif,lzw};

}
module.exports=makeRenderer;
if(require.main===module){const fs=require('node:fs'),path=require('node:path'),dir=path.join(__dirname,'..','assets'),api=makeRenderer();for(const name of ['heel-slide','bridge','wall-squat']){const o=api.renderExercise(name);fs.writeFileSync(path.join(dir,name+'-v43.gif'),o.bytes);for(const [suffix,t] of [['start',0],['end',1]]){const frame=api.frame(name,t,o.width,o.height);fs.writeFileSync(path.join(dir,name+'-'+suffix+'-v43.gif'),api.gif(o.width,o.height,[frame.pixels],[100]));}}}
