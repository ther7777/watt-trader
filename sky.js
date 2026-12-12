'use strict';
// Low-resolution layers are drawn on a shared baseline to keep the river and skyline in perspective.
function drawStation(level,stage,slot){
 const c=document.getElementById('sky'),g=c.getContext('2d'),H=120,W=Math.round(H*c.clientWidth/c.clientHeight);
 c.height=H;c.width=W;g.imageSmoothingEnabled=false;
 const compact=W<450;
 const x0=Math.floor(W*(compact?.69:.541)),base=82,k=Math.min(1,W/555),space=Math.max(0,W-x0);
 const night=stage>=2&&(slot===0||slot===1||slot>=6),cloudy=[1,3,5,7,9].includes(level),hot=[2,4,8].includes(level);
 let seed=1045;function R(a,b){seed=Math.imul(1664525,seed)+1013904223|0;return a+Math.floor(((seed>>>0)/4294967296)*(b-a+1))}
 const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 function line(x,y,u,v,col,n=1){
  let m=Math.max(Math.abs(x-u),Math.abs(y-v),1); for(let i=0;i<=m;i++)rect(x+(u-x)*i/m,y+(v-y)*i/m,n,n,col)
 }
 function disk(x,y,r,color){for(let j=-r;j<=r;j++){let l=Math.round(Math.sqrt(r*r-j*j));rect(x-l,y+j,2*l+1,1,color)}}
 function grad(t,b,colors){let a=g.createLinearGradient(0,t,0,b);colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));rect(0,t,W,b-t,a)}
 grad(0,86,night?['#121c40','#243975','#68519a','#ed8990']:cloudy?['#354b80','#718eb8','#c6abba','#ffd293']:hot?['#395494','#bf7198','#ff9267','#ffe094']:['#2752a2','#6486d5','#d394bc','#ffad89','#ffdb85']);
 for(let i=0;i<Math.round(W/3);i++){let x=R(0,W),y=R(0,56);rect(x,y,1,1,night?'#f8f7ff9c':'#f9d6fe5a');if(i%19===0){rect(x-1,y,3,1,'#ffffff94');rect(x,y-1,1,3,'#ffffff94')}}
 let yy=night?28:52;
 const glow=g.createRadialGradient(x0,yy,7,x0,yy,76);glow.addColorStop(0,night?'#9dcbff70':'#ffed97e5');glow.addColorStop(1,'#ffc06300');rect(x0-80,0,160,86,glow);
 disk(x0,yy,night?9:15,night?'#e1f5ff':'#fff7ba');
 if(night)disk(x0-4,yy-2,8,'#43588e');
 function cloud(x,y,l,depth){
  const hue=night?['#344780','#625890','#d78aaa']:depth?['#525e9b','#a578a9','#f8948a']:['#c98db7','#ffafaa','#ffd29e'];
  for(let q=0;q<2;q++){
   for(let i=0;i<l;i+=2){
    let h=Math.floor((Math.sin(i/l*Math.PI)+.7*Math.sin(i/7)+.37*Math.sin(i/2.8)+.5*Math.sin(i/14))*(depth?7:3.1))+R(0,1);
    if(h>0){rect(x+i,y-h,2,h,hue[1]);if(h>=4)rect(x+i,y-h,2,h-3,hue[0]);rect(x+i,y-R(0,1),2,1,hue[2])}
   }
   y+=R(2,4);x+=R(4,20);l*=.55;
  }
 }
 for(let j=0;j<Math.ceil(W/68);j++){let x=R(-50,W);cloud(x,R(5,43),R(35,92),cloudy||j%4===1)}
 cloud(x0-135,33,106,1);cloud(x0+22,43,85,0);
 for(let i=0;i<W/4;i++){let x=R(0,W),y=R(27,70);rect(x,y,R(2,27),1,night?'#ec86ba28':y<44?'#fda8b856':'#fff3ad7c')}
 // Distant hills and urban layers
 for(let x=0;x<W;x+=2){
   const h=Math.floor(7+4*Math.sin(x/16)+2*Math.sin(x/5)+3*Math.sin(x/35)+R(0,2));
   rect(x,base-h,2,h,night?'#424278':'#b2779f')
 }
 function block(x,y,w,h,deep=false){
   const col=night?['#17294d','#24365c','#545184']:deep?['#263b66','#384e79','#9c7193']:['#604f83','#81608d','#d88b9c'];
   rect(x,y,w,h,col[0]);rect(x,y,Math.ceil(w*.42),h,col[1]);rect(x,y,1,h,col[2]);
   rect(x,y,w,1,deep?'#967993':'#ffb099');
   const tone=R(0,3);
   for(let j=y+2;j<y+h-1;j+=2) for(let i=x+2;i<x+w-1;i+=3)if(R(0,3))rect(i,j,2,1,R(0,5)<1?'#ffda8c':tone===1?'#83abcc90':'#ef9a9163');
   if(w>7&&R(0,2)){rect(x+2,y-2,w-4,2,col[0]);rect(x+2,y-2,w-4,1,col[2])}
 }
 for(let i=-8;i<W;){let w=R(3,10),h=R(6,21);block(i,base-h,w,h);i+=w+R(0,3)}
 let towerX=x0+Math.round(Math.min(space*.25,88)), cbd=x0-Math.round(91*k);
 function highrise(x,w,h,t){
   block(x,base-h,w,h,true);
   for(let j=1;j<w-1;j+=3)rect(x+j,base-h,1,h,t?'#88a0b577':'#131e4966');
   if(t){rect(x+1,base-h-4,w-2,5,'#334c7c');rect(x+3,base-h-7,w-6,6,'#445688');rect(x+1,base-h-4,1,4,'#ffcd89');rect(x+w-3,base-h-6,1,h,'#ff8884')}
   else {for(let a=0;a<5;a++)rect(x+a*2,base-h-5+a,2,6-a,'#344573');rect(x+1,base-h-9,1,9,'#344573')}
 }
 highrise(cbd-20,10,32,0);highrise(cbd-4,13,47,1);highrise(cbd+13,10,39,0);highrise(cbd+27,8,27,1);
 highrise(towerX+23,11,35,0);highrise(towerX+39,13,44,1);highrise(towerX+56,10,32,0);
 for(let x=0;x<W;){let w=R(4,14),h=R(4,13);block(x,base-h,w,h,true);x+=w+R(0,4)}
 // Guangzhou tower's curved lattice and spire
 const tx=towerX,ink='#172950';
 rect(tx-1,6,2,23,ink);rect(tx,2,1,19,'#28345b');rect(tx,2,1,1,'#ff9c73');rect(tx-2,17,4,8,'#2b3562');
 for(let y=21;y<base;y++){
   let radius=Math.floor(2.6+Math.pow((y-42)/16,2));
   rect(tx-radius,y,2*radius+1,1,'#293866');rect(tx-radius,y,1,1,'#ffc697');
   rect(tx+radius,y,1,1,'#101f4b');if(y%4===0)rect(tx-radius+1,y,radius*2-1,1,'#a878a1');
   rect(tx+Math.round(radius*Math.sin(y/6)),y,1,1,'#f49596');rect(tx-Math.round(radius*Math.cos(y/8)),y,1,1,'#8acbde');
 }
 rect(tx-5,22,11,2,'#222e54');rect(tx-5,21,10,1,'#ffcca1');rect(tx-6,26,13,2,'#28325c');
 rect(tx-5,27,10,1,'#ffb27d');rect(tx-3,19,7,1,ink);
 // River, reflected sun and traffic
 grad(82,120,night?['#27386b','#101e3b']:['#b4789d','#465589','#1e3451']);
 for(let i=0;i<W*1.2;i++){let y=R(82,119),x=R(0,W);rect(x,y,R(2,12),1,R(0,2)?'#142c6275':'#faac9170')}
 for(let i=0;i<96;i++){let y=R(82,114),r=(y-82)*.7;rect(x0+R(-8-r,8+r),y,R(2,11),1,night?'#81a8c5':'#ffc381')}
 const bx=x0-Math.round(42*k);
 function bridge(){
  for(let s of [-1,1]){
   let p=bx+s*38;
   for(let j=-28;j<=28;j+=5)line(p,63,p+j,87,'#2a345e');
   line(p,63,p-2,92,ink,2);line(p+1,63,p+3,92,'#30345b',2);rect(p,62,2,1,'#ffe1a5')
  }
  rect(0,87,W,3,ink);rect(0,86,W,1,'#a36c89');for(let i=0;i<W;i+=6)rect(i,87,1,1,'#ffbf74');
  for(let i=0;i<W;i+=25)rect(i,89,3,5,ink)
 }
 bridge();
 const fore='#0d1c36';
 // Power lines and steel transmission towers
 function pylon(x,b,h){
   const col=h>70?'#10213c':'#202f58',top=b-h,w=Math.round(h*.125);
   for(let a of [-1,1]){
    line(x+a*w,b,x+a*2,top+Math.round(.34*h),col,2);line(x+a*2,top+Math.round(.34*h),x,top,col,2);
    for(let i=0;i<6;i++){
      const y0=b-i*h*.11,y1=y0-h*.11,d0=w-i*(w-2)/6,d1=d0-(w-2)/6;
      line(x+a*d0,y0,x-a*d1,y1,col);line(x+a*d0,y0,x,y0,col)
    }
   }
   for(let j=0;j<3;j++){
    let wide=Math.round(w*(1.01+j*.25)),y=top+Math.floor(h*(.09+.13*j));
    rect(x-wide,y,wide*2+1,2,col);
    for(let a of [-1,1]){
     line(x,y-6,x+a*wide,y,col);line(x+a*3,y+4,x+a*wide,y,col);rect(x+a*wide,y+1,1,4,col);
     rect(x+a*wide-1,y+3,3,1,'#293157')
    }
   }
   rect(x,top-1,2,1,'#ff8767')
 }
 const px=x0+Math.round(space*.695),px2=px-Math.round(Math.min(109,space*.297)),py=11;
 for(let off of [0,12,24]){
   for(let x=px2;x<W;x++){
    const t=(x-px2)/(px-px2);
    let y=x<px?(56+off*.55)*(1-t)+(py+11+off)*t+4*t*(1-t)*14:py+11+off+Math.sin((x-px)/64)*14-(x-px)*.18;
    rect(x,y,1,1,'#142344')
   }
 }
 pylon(px2,98,47);pylon(px,107,96);
 let leftX=x0-Math.round(171*k);
 pylon(leftX,108,83);
 for(let o of [0,11,23])for(let i=0;i<leftX;i++)rect(leftX-i,35+o+Math.sin(i/54)*13-i/6,1,1,ink);
 // Foreground banks
 for(let x=0;x<W;x++){
   let h=Math.round(6+3*Math.sin(x/14)+3*Math.sin(x/25)+Math.min(25,Math.abs(x-x0)*.12)+R(0,4));
   rect(x,H-h,1,h,'#183351');rect(x,H-h+3,1,h,fore)
 }
 // Panel arrays, sunlit edges, inverter cabinets and gates
 function solar(x,y,w){
   for(let j=0;j<11;j++){
    let t=x-Math.floor(j*.7);rect(t,y+j,w,1,'#0b1a36');rect(t+1,y+j,w-2,1,j%5===0?'#6587b4':'#244a89');
    for(let m=1;m<w;m+=5)rect(t+m,y+j,1,1,m%10===1?'#7598c1':'#4769a0')
   }
   line(x-7,y+11,x+w-7,y+11,'#0a142b',2)
 }
 const sx=px-45;
 rect(sx-5,106,W-sx+5,12,'#213653');
 function battery(x,y,w,h){
   rect(x-1,y-1,w+3,h+3,'#101e36');rect(x,y,w,h,'#8fa6b9');
   rect(x,y,w,2,'#fee7bd');rect(x,y+2,w,2,'#4c6380');rect(x,y+4,w,1,'#f6a679');
   rect(x+w-11,y+2,11,h-2,'#3d5874');
   for(let i=2;i<w-12;i+=6){rect(x+i,y+6,5,h-8,'#65859f');rect(x+i,y+6,1,h-8,'#b5c0c6');rect(x+i+2,y+8,2,1,'#2b4761');rect(x+i+2,y+10,2,1,'#31475b')}
   rect(x+w-10,y+7,8,h-10,'#192e46');
   for(let j=9;j<h-4;j+=2)rect(x+w-9,y+j,6,1,'#445e7e');
   rect(x+w-8,y+5,4,1,'#58ffce');rect(x,y+h-2,w,2,'#112842');
   rect(x+3,y-3,10,2,'#1a2949');rect(x+2,y-4,12,1,'#c7b9a5')
 }
 battery(sx,85,40,22);battery(sx+44,81,52,26);battery(sx+101,88,36,19);
 solar(sx-46,99,45);solar(sx-88,106,44);solar(sx-20,111,40);solar(sx+22,111,40);solar(sx+65,111,40);
 for(let x=sx-14;x<W;x+=7)rect(x,102,1,15,fore);
 rect(sx-14,103,W-sx+14,1,fore);rect(sx-14,106,W-sx+14,1,fore);
 for(let i=0;i<12;i++) {let x=R(0,W);if(Math.abs(x-x0)>130)solar(x,110,35)}
 for(let j=0;j<4;j++){let p=x0-29+j*6,q=R(17,23);line(p-2,q-1,p,q+1,ink);line(p,q+1,p+2,q-1,ink)}
 if(night)rect(0,0,W,H,'#10193742');
 const shade=g.createLinearGradient(0,0,W,0);
 shade.addColorStop(0,'#081426ed');shade.addColorStop(.17,'#081426cc');shade.addColorStop(compact?.42:.32,'#08142684');shade.addColorStop(compact?.65:.485,'#08142600');rect(0,0,W,H,shade);
 const ground=g.createLinearGradient(0,H-20,0,H);ground.addColorStop(0,'#07142700');ground.addColorStop(1,'#07142789');rect(0,H-20,W,20,ground);
 const still=g.getImageData(0,0,W,H);
 drawStation.tick=()=>{
   g.putImageData(still,0,0);let t=Date.now()/1000;
   if(Math.floor(t*1.25)%2){rect(px,10,2,1,'#ff6b5f');rect(tx,2,1,1,'#ff5e5e');rect(sx+88,86,4,1,'#b1ffe0')}
   for(let j=0;j<12;j++){let a=(j*76+t*(j%2?10:-8))%W;if(a<0)a+=W;if(a>W*.38&&a<px2-2)rect(a,86,j%2?2:1,1,j%2?'#ffeaa5':'#ff7566')}
   for(let j=0;j<8;j++){let a=(Math.floor(t*4)+j*7)%19;rect(x0-11+a,91+j*2,4,1,night?'#80a4d9':'#ffdf93')}
 };
}
setInterval(()=>{if(!document.hidden&&drawStation.tick&&!matchMedia('(prefers-reduced-motion: reduce)').matches)drawStation.tick()},160);
