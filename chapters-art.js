'use strict';

// 章节地图。按 204 × 60 像素构图，使用独立随机数种子，翻页后景物位置不变。
function drawChapterArt(canvas, index) {
  const W = canvas.width = 204, H = canvas.height = 60;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  canvas.style.imageRendering = 'pixelated';
  let seed = 72187 + index;
  function rand(a, b) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return a + Math.floor((b-a+1) * seed / 4294967296);
  }
  function box(x,y,w,h,col) {
    g.fillStyle = col;
    g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function line(x,y,x1,y1,c) {
    const len = Math.max(1, Math.abs(x1-x), Math.abs(y1-y));
    for (let t=0;t<=len;t++) box(x+(x1-x)*t/len,y+(y1-y)*t/len,1,1,c);
  }
  function disk(x,y,r,c) {
    for (let j=-r;j<=r;j++) {
      const d=Math.floor(Math.sqrt(r*r-j*j)+.3);
      box(x-d,y+j,2*d+1,1,c);
    }
  }
  function wash(t,b,...cols) {
    const grd=g.createLinearGradient(0,t,0,b);
    cols.forEach((col,i)=>grd.addColorStop(i/(cols.length-1),col));
    box(0,t,W,b-t,grd);
  }
  function sun(x,y,r) {
    const glow=g.createRadialGradient(x,y,r,x,y,34);
    glow.addColorStop(0,'#ffdf62dd');glow.addColorStop(1,'#ffca4e00');
    box(x-34,y-34,69,69,glow);
    disk(x,y,r+1,'#ffdf6d');disk(x,y,r,'#fff7b4');
    box(x-r+2,y-r+3,r,1,'#fffce2');
  }
  function cloud(x,y,len,h,top,low) {
    for(let i=0;i<len;i+=2) {
      const z=Math.round(Math.sin(i/len*Math.PI)*h*(.68+.27*Math.sin(i/4)+.13*Math.cos(i/2))+rand(-1,1));
      if(z>0) {
        box(x+i,y-z,2,z,top);
        box(x+i,y-z*.36,2,Math.ceil(z*.36),low);
      }
    }
    box(x-2,y,len+4,1,low);box(x+4,y+2,len*.36,1,low);
  }
  function birds(x,y,c) {
    for (const [dx,dy] of [[0,1],[7,-2],[13,2]]) {
      box(x+dx,y+dy,1,1,c);box(x+dx+1,y+dy+1,2,1,c);box(x+dx+3,y+dy,1,1,c);
    }
  }
  function ridge(pts,base,light,trees=0) {
    for (let i=2;i<pts.length;i+=2) {
      const x0=pts[i-2],y0=pts[i-1],x1=pts[i],y1=pts[i+1];
      for(let x=x0;x<x1;x++) {
        const y=Math.round(y0+(y1-y0)*(x-x0)/(x1-x0)+Math.sin(x*.7)*.7)+rand(0,1);
        box(x,y,1,H-y,base);
        if(y1<y0) box(x,y,1,rand(1,3),light);
        if(trees && rand(0,2)===0) {
          const height=rand(2,trees);
          for(let k=0;k<height;k++) {
            const r=Math.floor((k+1)/4);
            box(x-r,y-height+k,2*r+1,1,base);
          }
        }
      }
    }
  }
  function lattice(x,b,h,c) {
    const y=b-h;
    for(const z of [-1,1]) {
      line(x,y,x+z*2,y+14,c);line(x+z*2,y+14,x+z*6,b,c);
      for(let k=0;k<4;k++) {
        const t=y+14+(h-14)*k/4;
        line(x+z*(2+k),t,x-z*(3+k),t+(h-14)/4,c);
        line(x-2-k,t,x+2+k,t,c);
      }
      for(let k=0;k<3;k++) {
        const t=y+5+k*5,w=6+k;
        line(x+z*w,t,x,t,c);line(x+z*w,t,x,t-4,c);
        box(x+z*w,t+1,1,2,c);
      }
    }
    box(x,y,1,1,'#ffbb74');
  }
  function wires(x,y,u,v,sag,c) {
    for(let j=0;j<=2;j++) for(let i=x;i<=u;i++) {
      const t=(i-x)/(u-x);
      box(i,y*(1-t)+v*t+4*t*(1-t)*sag+j*5,1,1,c);
    }
  }

  if(index===0) {
    // 午后的光伏场，板面高光朝向太阳，近处的方阵遮住远处的支架。
    wash(0,37,'#2e78ce','#52c2ef','#bceff3','#ffedac');
    sun(68,15,8);
    cloud(-12,17,58,14,'#fbffff','#ace6f7');
    cloud(22,20,32,7,'#fff8cf','#ebfaff');
    cloud(113,15,62,10,'#fffbdb','#d6f8ff');
    cloud(163,11,54,13,'#fbffff','#b4ebfa');
    for(let i=0;i<20;i++) box(rand(0,W),rand(16,25),rand(4,21),1,'#fffde490');
    birds(89,10,'#3065a4');
    ridge([0,22,28,27,55,23,78,30,125,19,150,26,188,20,204,25],'#64a9bb','#91cfce');
    ridge([0,23,29,31,49,29,70,35,142,24,186,29,204,23],'#31849a','#62bfac');
    for(let x=0;x<W;x+=2) box(x,rand(29,33),2,5,rand(0,1)?'#307d6c':'#4fa872');
    wash(34,H,'#cfdf71','#53a772','#19546a');
    for(let i=0;i<120;i++) box(rand(0,W),rand(35,56),rand(2,6),1,rand(0,1)?'#90c365':'#327e6b');
    function cabinet(x,y,w,h) {
      box(x-1,y+1,w+3,h+2,'#172e4d');
      box(x,y,w,h,'#b4d9d6');box(x,y,w,2,'#fff4bf');
      box(x,y+2,w,2,'#41728f');box(x,y+4,w,1,'#f8ac42');
      box(x+w-10,y+2,10,h-2,'#386082');
      box(x+w-9,y+5,7,h-8,'#152f52');
      for(let i=7;i<h-3;i+=2) box(x+w-8,y+i,5,1,'#49748b');
      box(x+w-7,y+3,4,1,'#68ffca');
      for(let i=1;i<w-12;i+=5) {
        box(x+i,y+6,4,h-7,'#7197a8');box(x+i,y+6,3,h-8,'#dfebd7');
        box(x+i+2,y+8,1,2,'#366581');
      }
      box(x+3,y-2,9,2,'#5d7d8b');box(x+3,y-2,9,1,'#fffac9');
      box(x+1,y+h,w-1,1,'#345565');
    }
    cabinet(144,25,37,15);cabinet(100,22,44,19);
    function solar(x,y,w,h) {
      const dx=Math.floor(h*.6);
      for(let i=5;i<w;i+=13)box(x+i-dx,y+h,2,4,'#183357');
      for(let j=0;j<h;j++) {
        const start=x-Math.floor(j*.6);
        const bright=(j%5===0);
        box(start-1,y+j,w+2,1,'#0e264c');
        box(start,y+j,w,1,bright?'#6eacdd':'#214d9d');
        const flare=Math.max(0,Math.min(14,w/2-6));
        box(start+5+j*.7,y+j,flare,1,bright?'#b1e2ee':'#3778d7');
        for(let i=0;i<w;i+=6)box(start+i,y+j,1,1,bright?'#e4f4f4':'#6499d3');
      }
      box(x-dx,y+h,w+2,2,'#091e3d');box(x-dx,y+h,w,1,'#75a6d3');
    }
    for(let x=-4;x<96;x+=33)solar(x,32,30,6);
    for(let x=4;x<220;x+=46)solar(x,41,42,10);
    for(let x=-16;x<222;x+=62)solar(x,54,57,12);
    for(const [x,y] of [[24,45],[68,41],[154,54]]) {
      box(x-2,y,5,1,'#c8f7ff');box(x,y-2,1,5,'#ffffea');
    }
  } else if(index===1) {
    // 远山、峡谷和闸门。水流逐渐铺开，水雾集中在坝脚。
    wash(0,31,'#318cba','#8ee4dd','#fff1ad');
    cloud(42,9,48,7,'#d2ffed','#adf4e6');cloud(120,10,61,9,'#fff1c1','#d6f9d9');
    ridge([0,10,28,20,61,8,78,19,95,14,110,19,135,6,148,11,163,8,204,15],'#69bec0','#9ddfc9');
    ridge([0,4,22,15,46,12,75,22,104,24,128,16,157,9,184,20,204,10],'#378e95','#6ab7a6');
    ridge([0,9,23,17,36,15,75,28,103,30,119,23,141,20,182,8,204,1],'#236871','#389588',4);
    birds(86,6,'#1b647c');
    wash(24,H,'#82eee0','#1e85a2','#0c496c');
    for(let i=0;i<120;i++) box(rand(10,195),rand(24,59),rand(3,12),1,'#8bf2d894');
    const stone='#355872';
    box(39,27,114,20,stone);
    box(40,27,111,16,'#a5bfbc');
    for(let x=42;x<153;x+=10) {
      box(x,29,6,14,'#76949e');box(x,29,1,14,'#cbe3ca');
    }
    box(42,25,113,3,stone);box(42,24,113,1,'#ffe5ad');
    box(45,22,108,1,'#396676');
    for(let x=44;x<154;x+=7)box(x,22,1,3,'#2e5166');
    for(let x=75;x<127;x+=13) {
      box(x-2,26,14,8,'#1e394d');box(x,28,10,1,'#3b7891');
      box(x-3,23,4,17,'#638392');box(x-3,23,2,17,'#e4d9af');
      box(x-1,19,11,5,stone);box(x-1,19,11,1,'#ffe5a1');
      box(x,20,7,1,'#f6a953');
      for(let j=0;j<18;j++) {
        const a=x+Math.round((x-95)*.0006*j*j)-Math.floor(j/7);
        const w=9+Math.floor(j/4);
        box(a-1,j+29,w+1,1,'#3dacc4');
        box(a,j+29,w-1,1,j<5?'#73dbed':'#b3f7ff');
        box(a,j+29,2,1,'#f8fff5');
        if(rand(0,2))box(a+3,j+29,rand(1,3),1,'#e9ffff');
        if(rand(0,1))box(a+w-4,j+29,2,1,'#85deec');
      }
    }
    for(let i=0;i<120;i++)disk(rand(67,137),rand(44,48),rand(1,3),rand(0,1)?'#baf5f3':'#f0fff7');
    for(let i=0;i<66;i++) box(rand(64,135),rand(48,59),rand(2,9),1,rand(0,1)?'#95efeb':'#dafefa');
    box(45,34,23,12,stone);box(45,33,24,1,'#ffdb87');
    for(let i=48;i<67;i+=4)box(i,36,2,5,'#82bed0');
    ridge([0,18,29,21,39,34,57,46,82,61,118,62,145,43,161,27,175,31,204,12],'#18565c','#408c70',5);
    const steel='#142f43';
    wires(-16,6,36,12,5,steel);wires(36,12,61,23,1,steel);
    lattice(36,39,32,steel);
    wires(154,24,171,10,2,steel);wires(171,10,212,1,6,steel);
    lattice(171,38,33,steel);
    ridge([0,32,21,42,38,46,76,62,142,61,176,44,204,36],'#0d3848','#1d6d60',9);
    ridge([0,45,17,49,50,62,156,62,188,52,204,43],'#0b2339','#16534d',8);
  } else {
    // 晚峰时的火电厂，塔身左侧受夕照，水面映出厂区灯光。
    wash(0,44,'#6757ad','#d2719f','#ff9c64','#ffda8c','#fff2a4');
    sun(54,25,10);
    for(let i=0;i<39;i++) box(rand(0,W),rand(7,28),rand(2,21),1,'#ffd39378');
    cloud(-6,13,52,9,'#88539b','#ff9e8a');cloud(160,18,63,11,'#a8679c','#ffc188');
    ridge([0,26,24,33,39,30,79,35,115,28,147,35,181,28,204,26],'#b96586','#e8897b');
    for(let x=0;x<W;) {
      const h=rand(4,13),w=rand(3,8);
      box(x,40-h,w,h,'#805387');box(x,40-h,1,h,'#e38186');
      if(h>10)box(x+1,36-h,1,5,'#6d5484');
      x+=w+rand(0,2);
    }
    function steam(x,y,w) {
      for(let i=0;i<13;i++) {
        const r=Math.round(w*(.18+i*.022)),cx=x+Math.round(i*i*.19),cy=y-i-rand(0,2);
        disk(cx,cy,r,'#f9c0ab');disk(cx-1,cy-1,r,'#ffebd1');
        if(i>3)disk(cx+2,cy,r-1,'#e2adc5');
      }
    }
    function chimney(x,y) {
      steam(x,y,8);
      box(x-4,y,9,44-y,'#472d5a');
      for(let j=y;j<43;j+=5) {
        const white=((j-y)/5)%2;
        box(x-3,j,7,5,white?'#afa0bb':'#b43e51');
        box(x-3,j,3,5,white?'#fff0bc':'#ff7950');
        box(x+2,j,1,5,white?'#73608d':'#753352');
      }
      box(x-4,y,9,2,'#553863');box(x-4,y,4,1,'#ffdfa6');
      box(x+4,y-1,1,1,'#ff502a');
    }
    chimney(78,13);chimney(93,8);
    steam(149,19,13);steam(121,14,16);
    function cooling(x,y,h,r) {
      for(let j=0;j<h;j++) {
        const w=Math.round(r*(.7+.82*(j/h-.36)**2));
        box(x-w,y+j,2*w+1,1,'#604c83');
        box(x-w,y+j,w,1,'#9e638c');
        box(x-w,y+j,w*.46,1,'#df807c');
        box(x-w,y+j,2,1,'#ffb77e');
        box(x+w*.58,y+j,w*.42,1,'#3d386e');
        for(const p of [-.68,-.36,.11,.43,.8]) box(x+w*p,y+j,1,1,'#272a532e');
      }
      const lip=Math.round(r*.81);
      box(x-lip-1,y-1,2*lip+3,2,'#432f60');
      box(x-lip,y-1,lip+1,1,'#ffbd87');
      box(x-r,y+h,2*r+1,2,'#302957');
      for(let t=-r;t<r;t+=4)line(x+t,y+h+1,x+t+2,y+h+5,'#302957');
    }
    cooling(149,20,21,14);cooling(121,14,27,19);
    for(let x=-2;x<W;) {
      const w=rand(6,16),h=rand(3,9);
      box(x,48-h,w,h,'#302b55');box(x,47-h,w,1,'#7e4d77');
      for(let k=x+1;k<x+w;k+=3)if(rand(0,1))box(k,50-h,2,1,'#ffbe63');
      x+=w;
    }
    box(54,32,48,16,'#393265');box(54,31,48,2,'#241f48');box(54,31,27,1,'#ed9565');
    box(54,33,9,13,'#7f4970');box(54,33,2,13,'#fe9455');
    for(let i=65;i<101;i+=4) {
      box(i,34,2,8,'#212448');
      box(i,35,2,rand(1,4),rand(0,2)?'#ffc261':'#f27856');
    }
    for(let i=0;i<4;i++)box(51,44+i,65,1,i%2?'#1a1c40':'#665181');
    const steel='#231f45';
    lattice(22,47,36,steel);wires(-5,12,22,16,4,steel);wires(22,16,51,33,4,steel);
    lattice(183,48,31,steel);wires(155,35,183,22,3,steel);wires(183,22,208,17,3,steel);
    box(0,47,W,2,steel);
    for(let x=0;x<W;x+=6)box(x,47,2,1,rand(0,2)?'#ffac60':'#ffedac');
    wash(49,H,'#83507a','#43366b','#261d48');
    for(let i=0;i<210;i++) {
      const x=rand(0,W);
      box(x,rand(49,H-1),rand(1,6),1,Math.abs(x-54)<10?'#ffae5e':rand(0,3)?'#2a214980':'#e88c7c93');
    }
    ridge([0,49,19,57,58,65,142,64,190,54,204,51],'#151a38','#37245a',3);
  }
}
