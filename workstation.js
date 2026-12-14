// Dimensions are percentages of the faceplate width. The DOM display and mesh
// use the same perspective camera, so the screen remains directly interactive.
(() => {
  const scene = document.querySelector('.crt-scene');
  const canvas = scene.querySelector('.workstation-model');
  const cabinet = scene.querySelector('.crt-cabinet');
  const gl = canvas.getContext('webgl', {alpha:true, antialias:true, depth:true});
  if (!gl) return;
  function prepare(){
  const vertices = [];
  const stock = [0.5, 0.5, 0.5, 0.24], side = [0, 0], rear = [0.5, 0], drive = [0, 0.5];

  function outline(width, height, radius, z, steps=8) {
    const points = [];
    for (let corner = 0; corner < 4; corner++) {
      const cx = (corner < 2 ? 1 : -1) * (width / 2 - radius);
      const cy = (corner === 0 || corner === 3 ? -1 : 1) * (height / 2 - radius);
      for (let step = 0; step <= steps; step++) {
        const angle = ((corner - 1) + step / steps) * Math.PI / 2;
        const nx = Math.cos(angle), ny = Math.sin(angle);
        points.push({x:cx + radius * nx, y:cy + radius * ny, z, nx, ny});
      }
    }
    return points;
  }

  // A sequence of rounded sections defines each casting. Closely spaced
  // sections form the rolled lips and the recessed seam around the shell.
  function casting({x=0,y=0,z=0, horizontal=false, rings, shade=1, front=stock, back=stock, vents=false, steps=8}) {
    const depth = rings[0][3] - rings[rings.length - 1][3];
    const sections = rings.map(([w,h,r,z]) => outline(w,h,r,z,steps));
    const h = rings[0][1];
    function vertex(p, nx, ny, nz, uv, tile, tone) {
      const normalLength = Math.hypot(nx, ny, nz);
      const px = p.x + x, py = (horizontal ? -p.z : p.y) + y, pz = (horizontal ? p.y : p.z) + z;
      vertices.push(px, py, pz, nx / normalLength, (horizontal ? -nz : ny) / normalLength,
        (horizontal ? ny : nz) / normalLength, tile[0] + .001 + ((tile[2]??.5)-.002)*Math.max(0,Math.min(1,uv[0])),
        tile[1] + .001 + ((tile[3]??.5)-.002)*Math.max(0,Math.min(1,uv[1])), tone * shade);
    }
    for (let band=1; band<sections.length; band++) {
      const near=sections[band-1], far=sections[band];
      for(let i=0;i<near.length;i++) {
        const j=(i+1)%near.length;
        const sideWall = Math.abs(near[i].nx)>.999 && Math.abs(near[j].nx)>.999;
        const tiled = vents && sideWall && band>=4;
        for(const [p,idx] of [[near[i],i],[near[j],j],[far[j],j],[near[i],i],[far[j],j],[far[i],i]]) {
          const a=near[idx], b=far[idx];
          const nz=((b.x-a.x)*p.nx+(b.y-a.y)*p.ny)/(a.z-b.z);
          const along=(rings[0][3]-p.z)/depth;
          const uv=tiled ? [along,p.y/h+.5] : [along,(sideWall?p.y/h:p.x/rings[0][0])+.5];
          vertex(p,p.nx,p.ny,nz,uv,tiled?side:stock,rings[band][4]??1);
        }
      }
    }
    for(const [k,direction,tile] of [[0,1,front],[sections.length-1,-1,back]]) {
      const ring=sections[k], [width,height]=rings[k];
      for(let i=0;i<ring.length;i++) {
        for(const p of [{x:0,y:0,z:ring[i].z},ring[i],ring[(i+1)%ring.length]]) {
          vertex(p,0,0,direction,[.5+direction*p.x/width,.5+p.y/height],tile,1);
        }
      }
    }
  }
  casting({vents:true,back:rear,rings:[
    [97,80.2,3,18.9],[99.3,82.3,3.7,18],[99.8,82.8,4.1,14.1],
    [99,82,4,13.5,.65],[99.1,82.1,4,12.9],[98,81,4.4,9],
    [93,76,5.8,-11],[84,66,6.2,-23],[69,54,5.6,-33],
    [61,48,4.5,-38],[58,45,3.7,-39.2]
  ]});
  // Two swivelling pedestal castings sandwich a dark bearing.
  casting({horizontal:true,y:41.8,z:-2,shade:.83,rings:[[32,24,9,3],[36,26,10,1],[32,24,9,-4]]});
  casting({horizontal:true,y:46.8,z:-2,shade:.54,rings:[[29,23,10,2],[30,24,10,1],[30,24,10,-1.5]]});
  casting({horizontal:true,y:50,z:-2,rings:[[45,27,9,2],[57,34,8,-.5],[59,35,7,-2],[56,33,7,-2.7]]});
  casting({y:58.1,z:-1,front:drive,back:stock,vents:true,rings:[
    [101.5,11.7,1.3,28.8],[104,14,2.2,27.5],[104,14,2,24.9],
    [103.2,13.3,1.7,24.5,.5],[103.4,13.5,1.9,24],[103,13.5,2,-25],[100,12,1.6,-28]
  ]});
  for (const x of [-38,38]) casting({x,y:66,z:-1,shade:.47,rings:[[10,2.3,.7,21],[12,2.8,.8,19],[12,2.8,.8,-19],[10,2.3,.7,-21]]});

  casting({x:-28,y:58,z:-29.2,back:rear,rings:[[20,8,.7,1],[20,8,.7,-.3]]});
  for (const y of [56.1,59.5]) casting({x:14,y,z:-29.3,shade:.77,rings:[[42,2.4,.6,.8],[42,2.4,.6,-.1]]});

  // Sculpted keyboard on the same ground plane as the system-unit feet.
  casting({horizontal:true,y:65.2,z:49,shade:.91,rings:[[80,21,2.3,1.6],[82,22.2,2.5,.65],[83,22.6,2.2,-.6],[81.5,21.6,1.9,-1.65]]});
  casting({horizontal:true,y:63.1,z:48.3,shade:.44,rings:[[76,17,1,.3],[76.8,17.7,1.2,-.55]]});
  const keyRows = [["Esc", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", "Del"], ["Tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]", "\\"], ["Ctrl", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'", "Enter"], ["Shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "Shift"], ["Alt", "Fn", " ", "Alt", "<", "v", ">"]];
  const legends = [...new Set(keyRows.flat())];
  const sizes = {Esc:1.2, Del:1.55, Tab:1.55, Ctrl:1.75, Enter:2.1, Shift:2.2, Alt:1.5, Fn:1.3,' ':7.4};
  for(const [row,labels] of keyRows.entries()){
    const total=labels.reduce((v,k)=>v+(sizes[k]||1),0);
    const unit=74.5/total;
    let left=-37.25;
    for(const label of labels){
      const width=unit*(sizes[label]||1)-.38, index=legends.indexOf(label);
      const top=[.5+(index%16)/32,.75+Math.floor(index/16)/32,1/32,1/32];
      casting({horizontal:true,x:left+(width+.38)/2,y:62.35+row*.095,z:41.4+row*3.45,
        steps:2,front:top,shade:label==='Esc'?1.16:1.03,
        rings:[[width-.65,2.48,.38,.88],[width-.34,2.75,.4,.64],[width,3.14,.42,-.48]]});
      left+=width+.38;
    }
  }

  const vertexSource = `
    attribute vec3 pos,normal;
    attribute vec2 uv;
    attribute float tone;
    uniform vec2 turn, viewport;
    uniform float unit, pivot;
    varying vec2 st;
    varying vec3 n, local;
    varying float tint;
    vec3 rotate(vec3 p) {
      vec2 c=cos(turn), s=sin(turn);
      vec3 a=vec3(c.x*p.x+s.x*p.z,p.y,-s.x*p.x+c.x*p.z);
      return vec3(a.x,c.y*a.y-s.y*a.z,s.y*a.y+c.y*a.z);
    }
    void main() {
      vec3 p=rotate(pos);
      float w=1.-p.z*unit/1600.;
      gl_Position=vec4(2.*p.x*unit/viewport.x,(1.-2.*pivot/viewport.y)*w-2.*p.y*unit/viewport.y,-p.z*.006,w);
      st=uv;n=rotate(normal);local=pos;tint=tone;
    }`;
  const fragmentSource = `
    precision mediump float;
    uniform sampler2D panels;
    varying vec2 st;
    varying vec3 n,local;
    varying float tint;
    void main() {
      vec3 N=normalize(n), L=normalize(vec3(-.48,-.72,.63));
      float key=max(0.,dot(N,L));
      float spec=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),23.);
      float edge=pow(1.-abs(N.z),3.);
      float ao=1.;
      if(local.y>50. && local.y<53.) {
        float d=length(vec2(local.x/34.,(local.z+2.)/22.));
        ao=mix(.55,1.,smoothstep(.62,1.55,d));
      }
      vec3 plastic=texture2D(panels,st).rgb;
      vec3 light=vec3(.60,.66,.63)+vec3(.73,.68,.53)*key+vec3(.11,.34,.23)*max(0.,dot(N,normalize(vec3(.84,-.31,-.54))));
      gl_FragColor=vec4(plastic*light*ao*tint + vec3(.065*spec+.025*edge)+vec3(.027,.085,.06)*edge,1.);
    }`;
  function shader(type,source) {
    const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);return sh;
  }
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vertexSource));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragmentSource));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  for (const [name,size,offset] of [['pos',3,0],['normal',3,3],['uv',2,6],['tone',1,8]]) {
    const location=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,36,offset*4);
  }
  const u=Object.fromEntries(['turn','viewport','unit','pivot'].map(name=>[name,gl.getUniformLocation(program,name)]));
  let frame=0, ready=false, yaw=Number(document.querySelector('#case-angle').value);
  function draw() {
    frame=0;
    if(!ready || gl.isContextLost()) return;
    const w=canvas.clientWidth,h=canvas.clientHeight, ratio=Math.min(devicePixelRatio||1,2);
    if (!w || !h) return;
    const bw=Math.round(w*ratio),bh=Math.round(h*ratio);
    if(canvas.width!==bw) canvas.width=bw;
    if(canvas.height!==bh) canvas.height=bh;
    gl.viewport(0,0,bw,bh);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(u.viewport,w,h);
    gl.uniform1f(u.unit,scene.clientWidth/100);
    gl.uniform1f(u.pivot,cabinet.offsetHeight/2);
    gl.uniform2f(u.turn,yaw*Math.PI/180,-8*Math.PI/180);
    gl.drawArrays(gl.TRIANGLES,0,vertices.length/9);
    scene.classList.add('mesh-ready');
  }
  function schedule(){if(ready && !frame)frame=requestAnimationFrame(draw);}
  function updateTurn(event){
    yaw=event.detail;
    if(frame)cancelAnimationFrame(frame);
    draw();
  }
  scene.addEventListener('workstation-turn',updateTurn);
  const observer=window.ResizeObserver?new ResizeObserver(schedule):null;
  if(observer)observer.observe(scene);
  else window.addEventListener('resize',schedule);

  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();ready=false;
    observer?.disconnect();
    window.removeEventListener('resize',schedule);
    scene.removeEventListener('workstation-turn',updateTurn);
    scene.classList.remove('mesh-ready');
  },{once:true});
  const image=new Image();
  image.onload=()=>{
    if(gl.isContextLost())return;
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.enable(gl.DEPTH_TEST);ready=true;schedule();
  };
  image.src='assets/cabinet-panels.webp';
  }
  canvas.addEventListener('webglcontextrestored',prepare);
  prepare();
})();
