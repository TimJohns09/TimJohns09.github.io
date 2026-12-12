// Static vector engraving. The curved lines are projected once, never animated.
function engraving(){
  const pi=Math.PI, {cos,sin}=Math, rnd=v=>v.toFixed(1);
  let seed=411, random=()=>((seed=seed*16807%2147483647)/2147483647);
  const point=(t,j)=>{
    const a=t-.49, v=j/34, d=1-v;
    const r=292+64*cos(3*t+v*2.8)+v*48;
    return [470+cos(a)*r*1.14+32*sin(4*t+v*3),314+sin(a)*r*.68+cos(t*2+v*3.3)*45+50*(v-.5)];
  };
  let body='';
  for(let j=0;j<=34;j++){
    let path='';
    for(let i=0;i<=210;i++){
      const [x,y]=point(i/210*2*pi,j);
      path+=(i?'L':'M')+rnd(x)+' '+rnd(y);
    }
    body+='<path d="'+path+'Z" opacity="'+(.16+.23*Math.abs(j/17-1))+'"/>';
  }
  for(let i=0;i<114;i++){
    const [x,y]=point(random()*2*pi,random()*34),s=i%11===0?4:1.6;
    body+='<rect fill="currentColor" stroke="none" x="'+rnd(x)+'" y="'+rnd(y)+'" width="'+s+'" height="'+s+'" opacity=".8"/>';
  }
  let stars='';
  for (let [x,y,r] of [[160,163,8],[683,78,5],[755,293,10],[223,513,6],[638,525,5],[96,369,3],[815,171,3],[304,74,3]]){
    stars+='<path transform="translate('+x+' '+y+') scale('+r/10+')" d="M-10 0Q0-1 0-13Q1 0 10 0Q0 1 0 13Q0 1-10 0"/>';
  }
  return '<svg viewBox="0 0 940 640" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="currentColor" stroke-width=".86">'+body+'</g><g fill="var(--annotation)">'+stars+'</g></svg>';
}
function art(index,screen=false){
  let c='#bcecc8',a='#e8c38d',base='#10231e',muted='#5a9378',s='';
  const line=(path,col=c,w=1,alpha=1,extra='')=>'<path d="'+path+'" fill="none" stroke="'+col+'" stroke-width="'+w+'" opacity="'+alpha+'" '+extra+'/>';
  const circle=(x,y,r,fill,stroke='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
  const rect=(x,y,w,h,col)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+col+'"/>';
  const star=(x,y,r)=>'<path transform="translate('+x+' '+y+') scale('+r/10+')" fill="'+a+'" d="M-9 0Q0-1 0-11Q1 0 9 0Q0 1 0 11Q0 1-9 0"/>';
  if(!screen)s+=rect(0,0,320,180,base);
  for(let i=0;i<95;i++)s+=rect((37*i+11*i*i)%320,(17*i*i+23*i+3)%180,1.6,1.6,i%3===0?c:muted);
  if(index===1){
    for(let n=0;n<7;n++)s+='<ellipse cx="160" cy="91" rx="'+(121+n*3)+'" ry="'+(20+n*5)+'" fill="none" stroke="'+muted+'" transform="rotate('+(-31+n*2)+' 160 91)" opacity=".82" stroke-width="1.25"/>';
    s+='<g transform="translate(160 90) rotate(14) scale(.91 1)">';
    for(let i=11;i>0;i-=2)s+=circle(-i,3,60,'#725335',a,1);
    s+=circle(0,0,60,base,a,4)+circle(0,0,54,'#3f3425',a,1.6)+circle(0,0,46,'#201f17',a,1);
    for(let i=0;i<72;i++)s+='<path d="M0 -48v-4" stroke="'+a+'" stroke-width="2" transform="rotate('+5*i+')"/>';
    s+='<path fill="'+a+'" fill-rule="evenodd" d="M-20-27H-10V-37H-4V-27H3V-37H9V-26C30-24 30-6 19-2C34 3 29 25 9 26V36H3V27H-4V36H-10V27H-22L-20 19H-15V-19H-21ZM-4-19V-5C14-4 17-20-4-19ZM-4 3V19C19 20 19 1-4 3Z"/></g>';
    s+=line('M47 144Q88 172 178 127T273 43',c,2)+star(230,94,11)+star(85,52,7)+star(107,152,4)+circle(67,109,4,a)+circle(250,43,3,c);
  }else if(index===2){
    for(let level=0;level<4;level++){
      const count=2**level;for(let i=0;i<count;i++){
        const x=160+(i-(count-1)/2)*232/count,y=27+level*42;
        if(level!==3){const d=58/count;s+=line('M'+(x-d)+' '+(y+42)+'v-22h'+(2*d)+'v22M'+x+' '+y+'v20',c,2)}
        s+=rect(x-10,y-10,20,20,level?a:c)+rect(x-6,y-6,12,12,base)+rect(x-3,y-3,6,6,level?a:c);
      }
    }
  }else if(index===3){
    for(let j=0;j<4;j++){
      let y=105-j*24;
      s+='<g transform="translate(160 '+y+')"><path d="M-97 0 0-30 97 0V17L0 47-97 17Z" fill="'+base+'" stroke="'+c+'" stroke-width="2"/>'+line('M-97 0 0 30 97 0M0 30V47',c,2);
      for(let i=0;i<7;i++)s+=rect(i*9-81,10+i*2.8,4,5,i<2?a:muted);
      s+='</g>';
    }
    s+=star(275,52,8)+star(58,124,6);
  }else if(index===0||index===7){
    for(let i=0;i<33;i++)s+=line('M-10 '+(50+i*3)+'C76 '+(190-i*5)+' 86 '+(-100+i*8)+' 164 '+(78+i)+' S239 '+(15+i*6)+' 340 '+(103-i*2),i%7===0?a:c,1.8,.82);
    for(let x of [72,163,239])s+=circle(x,88,10,base,c,2)+circle(x,88,5,a);
  }else{
    for(let j=0;j<35;j++)s+='<ellipse cx="160" cy="90" rx="'+(index===5?55:105)+'" ry="'+(index===6?29:48)+'" transform="rotate('+(j*(index===4?5:2)-40)+' 160 90)" stroke="'+(j%5===0?a:c)+'" opacity=".72" stroke-width="1.3" fill="none"/>';
    s+=star(160,90,18);
  }
  return '<svg viewBox="0 0 320 180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+s+'</svg>';
}
