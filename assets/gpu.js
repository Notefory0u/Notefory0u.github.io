// One camera and one set of meshes for the entire automatic assembly sequence.
(() => {
  const root=document.querySelector('.stage .workshop')
  const canvas=root.querySelector('canvas')
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  // Don't play in a hidden tab, under the programme gallery or below the fold.
  let visible=true
  let sync=()=>{}
  const active=()=>visible&&!document.hidden&&!document.querySelector('dialog[open]')
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(root)
  const dialogs=new MutationObserver(()=>sync())
  document.querySelectorAll('dialog').forEach(el=>dialogs.observe(el,{attributes:true,attributeFilter:['open']}))
  document.addEventListener('visibilitychange',()=>sync())

  // Keep the same copy through landing and through the two steps of disassembly.
  // Both renderers use the same pace, including the shorter, post-landing loop.
  const captions=root.parentElement.querySelectorAll('.hero-copy [data-scene]')
  const scenes={drop:'assembled',assembled:'assembled',spread:'spread',layers:'spread',return:'return'}
  const rates={drop:1,assembled:.5,spread:1,layers:1,return:.75}
  const loopStart=2.6
  let rate=1
  function setPhase(phase){
    if(root.dataset.phase===phase)return
    if(scenes[root.dataset.phase]!==scenes[phase]){
      for(const el of captions)el.classList.toggle('current',el.dataset.scene===scenes[phase])
    }
    rate=rates[phase]
    root.dataset.phase=phase
  }
  function sequence(t){
    setPhase(t<2.35?'drop':t<5.2?'assembled':t<7.53?'spread':t<11.85?'layers':'return')
  }

  // Only fetch the recording if the browser cannot render the scene. The
  // image also covers unsupported video codecs and blocked autoplay.
  function playRecording(){
    const video=document.createElement('video')
    video.muted=true
    video.playsInline=true
    video.disablePictureInPicture=true
    video.setAttribute('aria-hidden','true')
    video.hidden=true
    function syncFrame(time){
      if(video.hidden)return
      sequence(time)
      if(video.playbackRate!==rate)video.playbackRate=rate
    }
    if(video.requestVideoFrameCallback){
      const onFrame=(_,frame)=>{
        if(video.error)return
        syncFrame(frame.mediaTime)
        video.requestVideoFrameCallback(onFrame)
      }
      video.requestVideoFrameCallback(onFrame)
    } else {
      video.addEventListener('timeupdate',()=>syncFrame(video.currentTime))
    }
    video.addEventListener('playing',()=>{
      root.classList.add('playing')
      video.hidden=false
      syncFrame(video.currentTime)
    })
    video.addEventListener('error',()=>{
      root.classList.remove('playing')
      video.hidden=true
      setPhase('assembled')
    })
    video.addEventListener('ended',()=>{
      video.currentTime=loopStart
      sync()
    })
    video.src=new URL('zenith-board.mp4',root.querySelector('img').src).href
    root.append(video)
    sync=()=>{
      if(!active())video.pause()
      else if(video.paused&&!video.error)video.play().catch(()=>{})
    }
    sync()
  }
  if(!gl)return playRecording()

  function renderer(gl) {
  const vertex = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 tint;
    layout(location=3) in vec3 part;  // layer (or joint), surface, rotor (or occlusion)
    uniform mat3 rotation;
    uniform vec3 offset;
    uniform vec4 projection;
    uniform float distances[5];
    uniform float spin;
    uniform highp int kind;
    out vec3 world, n, base, local;
    out float occlusion;
    flat out float finish;
    mat2 turn(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
    ${zenithMascot.vertex}
    void main() {
      local = point;
      base = tint;
      finish = part.y;
      vec3 p=point, m=normal;
      occlusion=part.z;
      if (part.y>=10.) {
        animate(p,m);
        p=(p-vec3(0.,1.12,0.))*1.28+vec3(0.,1.12,0.);
      } else {
        if (part.y==8.) {
          local.xy=m.xy;
          m=vec3(0.,0.,1.);
        }
        if (abs(part.z)>.5) {
          mat2 r=turn(sign(part.z)*spin);
          vec2 hub=vec2(kind==1?part.z:0.,0.);
          p.xy=r*(p.xy-hub)+hub;
          m.xy=r*m.xy;
        }
        p.z+=distances[int(part.x)];
      }
      n=rotation*m;
      world=rotation*p+offset;
      float w=1.-world.z/24.;
      gl_Position=vec4(world.xy*projection.xy+projection.zw*w,-world.z/18.,w);
    }
  `
  const fragment = `#version 300 es
    precision highp float;
    in vec3 world, n, base, local;
    in float occlusion;
    flat in float finish;
    uniform highp int kind;
    uniform sampler2D ink;
    uniform float pulse, trail, inspection;
    uniform vec3 scan; // position of the moving plane, memory focus, highlight progress
    out vec4 pixel;
    float hash(vec2 p) {
      vec3 q = fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
      q += dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float panel(vec3 r,vec3 axis,float blur) {
      return exp((dot(r,normalize(axis))-1.)*blur);
    }
    ${zenithMascot.fragment}
    void main() {
      // Dotted mounting axes in the open assembly. The guide vertices carry
      // distance along the segment, its full length and the fade envelope.
      if(finish==9.){
        float d=base.r, lengthOfLine=base.g;
        float dash=smoothstep(.51,.68,fract(d*8.));
        float spark=exp(-pow(abs(d-lengthOfLine*trail),2.)*21.);
        float a=base.b*(.09+.44*dash+.55*spark);
        pixel=vec4(vec3(1.,.63,.24)*a,a);
        return;
      }
      vec3 N = normalize(n);
      vec3 V = normalize(vec3(0.,0.,24.)-world);
      if (dot(V,N)<0.) N = -N;
      vec3 R = reflect(-V,N);
      float rim = pow(1.-clamp(dot(N,V),0.,1.),3.);
      float grain = hash(gl_FragCoord.xy)-.5;
      if (finish>=10.) {
        pixel=vec4(character(N,R,rim,occlusion,grain),1.);
        return;
      }
      if(finish==8.){
        float a=texture(ink,local.xy).a;
        if(a<.45) discard;
        pixel=vec4(vec3(.96,.95,.89),1.);
        return;
      }
      float brush = hash(floor(vec2(local.x*8.+local.z*5.,local.y*820.)))-.5;
      float mat = finish;
      // Softbox above, narrow light strips to highlight the milled edges.
      float key = max(0.,dot(N,normalize(vec3(-.5,.9,.65))));
      float bounce = max(0.,dot(N,normalize(vec3(.6,-.5,.32))));
      float gloss = (mat==1. || mat==4.) ? 1. : (mat==2.? .58:.23);
      float spread = 12.+gloss*34.;
      vec3 light = vec3(.95,.97,1.) * (panel(R,vec3(-.55,.47,.86),9.)*.60
        + panel(R,vec3(-.2,.96,.08),spread)*.97
        + panel(R,vec3(-1.,.08,-.32),spread)*1.3);
      light += vec3(.74,.87,1.) * panel(R,vec3(.52,-.65,.43),18.)*.56;
      light += vec3(1.,.48,.13) * (panel(R,vec3(1.,.56,-.1),14.)*1.35
        + panel(R,vec3(.3,-.72,-.63),9.)*.98);
      float stripe = smoothstep(.70,.77,R.y-.23*R.x) - smoothstep(.86,.95,R.y-.23*R.x);
      float wash = exp(-2.2*pow(abs(R.x+R.y*.27+.15*world.x-.3),2.));
      vec3 shade = base*(.3 + key*.88 + bounce*.26 + wash*.46);
      vec3 spec = light + vec3(.84,.9,1.)*(stripe*.42 + wash*.16);
      vec3 col = shade + (base*.46 + .15) * gloss*spec;
      col += (vec3(.36,.45,.58) + vec3(.75,.27,.03)*max(N.x,0.)) * rim*(.36+gloss*.6);
      if (mat==0.) col *= .72;
      if (mat==1. || mat==4.) col += brush*.038;
      if (mat==2.) {
        float r = kind==1 ? length(vec2(abs(local.x)-1.14,local.y)) : length(local.xy);
        col *= .60+.40*smoothstep(.25,.55,r);
        col *= 1.-.52*smoothstep(.76,.95,r);
      }
      if (mat==3.) col = base;
      if (kind==1 && mat != 3. && local.z > .18) {
        float edge = length(vec2(abs(local.y)-1.11,local.z-.36)) + max(0.,abs(local.x)-1.98);
        float rail = length(vec2(abs(local.x)-2.28,local.z-.31)) + max(0.,abs(local.y)-.7);
        float lip = abs(length(vec2(abs(local.x)-1.14,local.y))-.217) + abs(local.z-.47);
        col+=vec3(.53,.164,.02)*(.65 * exp(-28.*min(edge,rail))+.45*exp(-56.*lip));
      }
      if (mat==4.) {
        vec2 uv = vec2((local.x+1.57)/1.62, .5+(local.z+.002)/.24);
        if (all(greaterThan(uv,vec2(0.))) && all(lessThan(uv,vec2(1.))))
          col=mix(col,vec3(1.,.96,.84),texture(ink,uv).a);
      }
      if (mat==5.) {
        float d = length(vec2(abs(local.x)-1.14,local.y));
        col *= .28+.47*smoothstep(.105,.5,d);
      }
      if(mat==6.) col=base*(.69+.67*key)+spec*.062;
      if(mat==7.) col=base*(.53+.62*key)+base*spec*.41;
      // A warm travelling reflection marks contact and release, confined to the material.
      float sweep=exp(-pow(abs(world.x*.65+world.y-pulse),2.)*1.6);
      col+=vec3(.39,.19,.042)*sweep*(.12+rim+gloss*.43);
      // The inspection plane cuts the actual meshes. Trace their edges and
      // contours in model space so the pattern follows each moving part.
      float phase=world.y+.32*world.x+.19*world.z-scan.x;
      float band=1.-smoothstep(.75,2.4,abs(phase+.83));
      vec3 amber=vec3(1.,.43,.055);
      vec3 hot=vec3(1.,.81,.43);
      float edge=clamp(length(fwidth(N))*1.6+rim,0.,1.);
      vec3 footprint=fwidth(local);
      if (band>0.) {
        vec3 grid=abs(fract(local*5.+.5)-.5);
        vec3 inkLine=(1.-smoothstep(vec3(.006),vec3(.03)+footprint*4.,grid))
                     *smoothstep(vec3(.0001),vec3(.002),footprint);
        float etch=max(inkLine.x,max(inkLine.y,inkLine.z));
        float faceLight=.11+.22*key+.38*dot(base,vec3(.3,.6,.1));
        vec3 blueprint=amber*(faceLight+etch*.38+edge*.94)+hot*edge*.29;
        col=mix(col,blueprint,band*.84);
        col+=(amber*.75*exp(-abs(phase)*5.)+hot*1.35*exp(-abs(phase)*44.));
      }
      if(kind==3) {
        float wave=exp(-abs(local.x-scan.z)*3.2);
        col+=scan.y*(amber*(.12+edge*.7+wave*.5)+hot*wave*(.15+edge*.44));
      }
      // Roll off bright metal reflections before the framebuffer clamps them to white.
      col*=1.-.53*inspection*(1.-smoothstep(3.2,4.4,world.z));
      vec3 peak=max(col-.72,vec3(0.));
      col=col-peak+.28*(1.-exp(-peak/.28));
      pixel=vec4(col+grain*.024,1.);
    }
  `
  function compile(kind,source) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    return shader
  }
  const program = gl.createProgram()
  gl.attachShader(program,compile(gl.VERTEX_SHADER, vertex))
  gl.attachShader(program,compile(gl.FRAGMENT_SHADER, fragment))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)

  // A tiny local texture for the engraving on the upper edge.
  const label = document.createElement('canvas')
  label.width=512
  label.height=80
  const ctx=label.getContext('2d')
  ctx.font='900 70px Arial, sans-serif'
  ctx.textAlign='center'
  ctx.fillText('Z E N I T H',256,67)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,label)
  gl.generateMipmap(gl.TEXTURE_2D)

  function createMesh(make) {
    const {hypot} = Math
    const v=[]
    let layer=0, rotor=0
    const sub=(a,b)=>a.map((x,i)=>x-b[i])
    const unit=a=>{ const len=hypot(...a)||1;return a.map(x=>x/len) }
    const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
    function pt(p,m,t) {
      v.push(...p,...m,t[0],t[1],t[2],layer,t[3],rotor)
    }
    function quad(a,b,c,d,t,m=unit(cross(sub(b,a),sub(c,a))),n=m,o=m,p=m) {
      pt(a,m,t);pt(b,n,t);pt(c,o,t);pt(a,m,t);pt(c,o,t);pt(d,p,t)
    }
    function box(x,y,z,w,h,d,t,bevel=0,edge=t) {
      if (bevel) {
        const a=w/2,b=h/2,j=bevel
        prism([[-a+j,-b],[a-j,-b],[a,-b+j],[a,b-j],[a-j,b],[-a+j,b],[-a,b-j],[-a,-b+j]]
          .map(([u,v])=>[u+x,v+y]),z-d/2,z+d/2,t,edge)
        return
      }
      const l=x-w/2,r=x+w/2,b=y-h/2,f=y+h/2,u=z+d/2,k=z-d/2
      const A=[l,b,u], B=[r,b,u], C=[r,f,u], D=[l,f,u], E=[l,b,k], F=[r,b,k], G=[r,f,k], H=[l,f,k]
      quad(A,B,C,D,t);quad(E,H,G,F,t)
      quad(A,D,H,E,t);quad(B,F,G,C,t)
      quad(A,E,F,B,t);quad(D,C,G,H,t)
    }
    function prism(poly,back,front,t,edge=t) {
      const a=poly.map(p=>[...p,front]), b=poly.map(p=>[...p,back])
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length
        quad(a[i],b[i],b[j],a[j],edge)
        if(i>0&&j) {
          for (const k of [0,i,j]) pt(a[k],[0,0,1],t)
          for (const k of [0,j,i]) pt(b[k],[0,0,-1],t)
        }
      }
    }
    function disc(x,y,z,r,d,t,sides=20,edge=t) {
      const points=Array.from({length:sides},(_,i)=>{
        const a=i*Math.PI*2/sides
        return [x+r*Math.cos(a),y+r*Math.sin(a)]
      })
      prism(points,z-d/2,z+d/2,t,edge)
    }
    function trace(x,y,u,w,z,size,t) {
      const k=size*.5/(hypot(u-x,w-y)||1), a=(w-y)*k, b=(x-u)*k
      quad([x+a,y+b,z],[u+a,w+b,z],[u-a,w-b,z],[x-a,y-b,z],t)
    }
    function engraving(x,y,z,w,h) {
      const a=w/2,b=h/2
      quad([x-a,y-b,z+.001],[x+a,y-b,z+.001],[x+a,y+b,z+.001],[x-a,y+b,z+.001],
        [1,1,1,8],[0,1,0],[1,1,0],[1,0,0],[0,0,0])
    }
    make({box,disc,prism,trace,quad,unit,cross,sub,label:engraving,
      layer:i=>{layer=i},rotor:i=>{rotor=i}}, v)
    const vao=gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW)
    for (let i=0;i<4;i++) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,i*12)
    }
    return {vao,count:v.length/12}
  }

  const flat=new Float32Array(5)
  const uniforms={}
  for(const name of ['rotation','offset','projection','face','pose','spin','distances','kind','pulse','trail','scan','inspection']){
    uniforms[name]=gl.getUniformLocation(program,name==='distances'?'distances[0]':name)
  }
  gl.enable(gl.DEPTH_TEST)
  function paint(mesh,m,position,kind=0,gaps=flat,mode=gl.TRIANGLES){
    gl.uniformMatrix3fv(uniforms.rotation,false,m)
    gl.uniform3fv(uniforms.offset,position)
    gl.uniform1i(uniforms.kind,kind)
    gl.uniform1fv(uniforms.distances,gaps)
    gl.bindVertexArray(mesh.vao)
    gl.drawArrays(mode,0,mesh.count)
  }
  return {createMesh, paint, uniforms, flat}
  }

  const {sin,cos,PI,abs,min,max}=Math
  const clamp=x=>max(0,min(1,x))
  const lerp=(a,b,t)=>a+(b-a)*t
  const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t))
  const add=(a,b)=>a.map((v,i)=>v+b[i])
  const sub=(a,b)=>a.map((v,i)=>v-b[i])
  // Quintic interpolation gives zero velocity and acceleration at both ends.
  function ease(t,from,to){
    const u=clamp((t-from)/(to-from))
    return u*u*u*(10+u*(6*u-15))
  }
  const turn=([x,y,z])=>{
    const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z)
    return [c*e,c*f,-d,b*d*e-a*f,b*d*f+a*e,b*c,a*d*e+b*f,a*d*f-b*e,a*c]
  }
  const rotate=(m,[x,y,z])=>[0,1,2].map(i=>m[i]*x+m[i+3]*y+m[i+6]*z)
  const product=(a,b)=>[0,3,6].flatMap(i=>rotate(a,b.slice(i,i+3)))

  const {createMesh,paint,uniforms,flat}=renderer(gl)
  const mascot=createMesh((_,v)=>zenithMascot.model(v))
  const board=createMesh(buildBoard),memory=createMesh(buildMemory)
  const distances=new Float32Array(5)

  // Guides are genuine 3D segments. The depth test hides them inside the
  // hardware, and no marks remain once the parts have returned to their slots.
  const guides=new Float32Array(2*24*12)
  const guideMesh={vao:gl.createVertexArray(),count:0}
  const guideBuffer=gl.createBuffer()
  gl.bindVertexArray(guideMesh.vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,guideBuffer)
  gl.bufferData(gl.ARRAY_BUFFER,guides.byteLength,gl.DYNAMIC_DRAW)
  for(let i=0;i<4;i++){
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,i*12)
  }
  const identity=turn([0,0,0])
  function guide(a,b,opacity){
    if(opacity<=0)return
    const length=Math.hypot(...sub(b,a))
    for(const v of [a,b]){
      guides.set([...v,0,0,1,v===a?0:length,length,opacity,0,9,0],guideMesh.count*12)
      guideMesh.count++
    }
  }
  function drawGuides(seconds){
    if(!guideMesh.count)return
    gl.bindBuffer(gl.ARRAY_BUFFER,guideBuffer)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,guides,0,guideMesh.count*12)
    gl.uniform1f(uniforms.trail,(seconds*.37)%1.4-.2)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    gl.depthMask(false)
    paint(guideMesh,identity,[0,0,0],0,flat,gl.LINES)
    gl.depthMask(true)
    gl.disable(gl.BLEND)
    guideMesh.count=0
  }

  // Local mounting points, free-flight positions and rotations in the same 3D space.
  // The two DIMMs share the same geometry, but each has its own path.
  const parts=[
    {mesh:createMesh(buildProcessor),at:[-.31,1.1,.078],center:.095,
      start:.2,side:-1.9,delay:.34,lift:1.55,angle:[-.76,-.38,.21],
      target:[-4.64,-1.23,1.12],layers:4,gap:.68,pin:[.49,.46],socket:[-.31,1.1,.19]},
    {mesh:memory,kind:3,at:[1.4,1.1,.405],center:0,
      start:.34,side:1.95,delay:.14,lift:1.15,angle:[-.76,-.22,.29],
      target:[4.51,3.86,-.35],layers:4,gap:.48,pin:[1.03,0]},
    {mesh:memory,kind:3,inspect:true,at:[2,1.1,.405],center:0,
      start:.47,side:2.55,delay:.06,lift:1.46,angle:[-.76,-.22,.29],
      target:[4.62,1.34,.1],layers:4,gap:.48,pin:[1.03,0]},
    {mesh:createMesh(buildStorage),at:[-.38,-.34,.084],center:.07,
      start:.58,side:2.14,delay:.25,lift:1.51,angle:[-.83,-.36,.27],
      target:[4.32,-2.67,.6],layers:4,gap:.6,pin:[1.04,0],socket:[.88,-.34,.25]},
    {mesh:createMesh(buildGraphics),kind:1,at:[-.28,-1.69,.864],center:0,
      start:.72,side:-2.5,delay:.025,lift:1.76,angle:[-1.09,-.24,.185],
      target:[.08,-4.86,.43],layers:5,gap:.61,pin:[1.92,.32],socket:[-.56,-2.34,.25]},
    {mesh:createMesh(buildCooler),kind:2,at:[-.31,1.1,.269],center:.52,
      start:.89,side:-2.1,delay:0,lift:2.7,angle:[-.79,-.41,.2],
      target:[-4.66,3.10,.37],layers:5,gap:.72,pin:[.59,.51],socket:[-1.15,1.92,.24]}
  ]

  // Start under gravity, then brake into the socket. Only the mascot bounces.
  function fall(t,start,duration){
    const u=clamp((t-start)/duration)
    return (1-u*u)**3
  }
  function separate(count,gap,elapsed){
    // Outermost layer releases first. Each subsequent seam opens in sequence.
    // Centre the stack so it stays balanced during the movement.
    distances[0]=0
    for(let i=1;i<count;i++){
      const lag=(count-1-i)*.112
      distances[i]=distances[i-1]+gap*ease(elapsed,lag,lag+1.12)
    }
    const mid=distances[count-1]*.5
    for(let i=0;i<count;i++)distances[i]-=mid
    return distances
  }

  let width,height,lookX=0,lookY=0,mouseX=0,mouseY=0
  function draw(seconds,t){
    if(!width||!height)return
    sequence(t)
    const open=ease(t,5.25,7.46)-ease(t,13.43,15.87)
    const release=min(t-7.53,13.57-t)
    const split=ease(release,0,1.75)
    const entry=fall(t,0,.98)
    const sway=sin(seconds*.83)
    const bob=sin(1.63*seconds)*.068
    // Ease the visible span ahead of the cooler and DIMMs, then keep the
    // wider framing until they clear the edges on the return trip.
    const framing=ease(t,5.08,7.22)-ease(t,13.50,15.95)
    const close=max(8.35/width,11.9/height)
    const wide=max(14.55/width,15.14/height)
    const zoom=1/lerp(close,wide,framing)
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform4f(uniforms.projection,2*zoom/width,2*zoom/height,0,0)
    gl.uniform1f(uniforms.spin,seconds*1.78)
    const flash=t<5.2?t-1.42:t<11.85?t-8.28:t-14.79
    gl.uniform1f(uniforms.pulse,flash*10-6)
    const focus=ease(t,6.45,7.77)-ease(t,11,12.25)
    const scanY=lerp(-8,8,clamp((t-3.66)/2.45))
    // Let one DIMM approach the camera for the inspection, clear of the face.
    const closeup=ease(t,8.48,9.82)-ease(t,10.97,12.58)
    gl.uniform1f(uniforms.inspection,closeup)
    gl.uniform3f(uniforms.scan,scanY,focus,lerp(-2,2,clamp((t-7.5)/2.9)))

    // The PCB changes from a vertical three-quarter view to a low tabletop
    // angle. Its top edge is the mascot's seat throughout the entire shot.
    const bank=ease(t,3.8,5.55)-ease(t,5.55,7.4)
    const upright=[.205+.03*cos(seconds)+.21*lookY,-.44+.135*sway+.52*lookX+.54*bank,.137+.025*sin(seconds*.9)-.22*bank]
    const table=[-1.03-.155*split,-.2+.07*sway+.22*lookX,.255+.03*cos(seconds*.92)]
    const angles=add(mix(upright,table,open),[-.66*entry,.59*entry,-.44*entry])
    const m=turn(angles)
    const mounted=rotate(m,[0,-2.04,-.42])
    const pos=add(mix(mounted,[0,.37+.12*split,-.48],open),[-1.4*entry,bob+9*entry,-entry])
    const plates=separate(5,.69,release-.22)
    paint(board,m,pos,0,plates)
    const axis=plates[3]
    if(split>0){
      for(const x of [-2.41,2.41])for(const y of [-2.7,2.7]){
        guide(add(pos,rotate(m,[x,y,plates[0]])),add(pos,rotate(m,[x,y,plates[4]])),.9*split)
      }
    }
    const seat=add(pos,rotate(m,[0,2.9,plates[4]]))

    for(const p of parts){
      const k=ease(t,5.22+p.delay,7.04+p.delay)-ease(t,13.54-p.delay,15.79-p.delay)
      const lift=ease(t,5.18+p.delay,5.92+p.delay)-ease(t,15.1-p.delay,15.84-p.delay)
      const air=fall(t,p.start,.99)
      const arc=4*k*(1-k)
      const out=p.target
      const center=add(pos,rotate(m,add(p.at,[0,0,p.center])))
      const anchor=mix(center,out,k)
      // Travel in front of the sockets, then lower onto the board.
      const clearance=1-ease(t,p.start+.46,p.start+.96)
      let target=add(anchor,[
        p.side*(air+.115*arc),
        air*(13.4-p.start*2)+arc*.48+k*(.25+.105*sin(seconds*1.39+p.side)),
        (clearance+lift*(1-k))*p.lift+arc*(p.kind===1?1.82:.78)+(p.kind===1?1.8:0)*clearance
      ])
      const aim=add(p.angle,[
        .42*(1-split)+.045*sin(seconds+p.delay*9),
        .085*sin(seconds*.82+p.side),.036*sway
      ])
      const rot=add(mix(angles,aim,k),[-air*.81,p.side*air*.44,air*p.side*.25+arc*p.side*.09])
      let facing=turn(rot)
      if(p.mesh===memory)facing=product(facing,turn([(1-k)*1.37,0,(1-k)*PI/2]))
      if(p.inspect && closeup>0) {
        const angles=mix(rot,[-.54+.095*sway,-.32+.14*sway,.16],closeup)
        const scale=1+closeup*.87
        facing=turn(angles).map(v=>v*scale)
        target=mix(target,[.27,-.23,6.35],closeup)
      }
      const offset=sub(target,rotate(facing,[0,0,p.center]))
      const gaps=separate(p.layers,p.gap,release-p.delay*1.34)
      paint(p.mesh,facing,offset,p.kind,gaps)
      if(k>.12){
        const socket=add(pos,rotate(m,add(p.socket||p.at,[0,0,axis])))
        const mount=(x,y,z)=>add(offset,rotate(facing,[x,y,z]))
        guide(socket,mount(0,0,gaps[0]),ease(k,.12,.87)*.77)
        const [u,v]=p.pin
        for(const s of [-1,1]){
          guide(mount(u*s,v*s,gaps[0]),mount(u*s,v*s,gaps[p.layers-1]+2*p.center),split*.8)
        }
      }
    }

    // Land last, soften the impact, wave and look around the moving parts.
    const hop=fall(t,1.09,1.24)
    const impact=max(0,t-1.96)
    const bounce=-.16*sin(impact*15)*Math.exp(-impact*5)
    const body=turn(add(mix(upright,[.045,-.22+.07*sway,.023],open),[hop*.23,hop*.57,bounce*.25-hop*.22]))
    const base=add(seat,[1.15*hop,hop*9.7+bounce,.65*hop])
    const waveAt=clamp((t-2.65)/1.93)
    const wave=sin(waveAt*PI)*sin(waveAt*PI*6)
    const blink=max(.07,min(1,abs(seconds%4.85-3.13)*10,abs(seconds%8.6-5.45)*12))
    gl.uniform4f(uniforms.face,.29+lookX+.23*open*sin(seconds*1.23)+.37*focus-.39*closeup,-.16+lookY+.36*open+.17*closeup,-.093+.044*sin(seconds*1.6)-.058*wave-.09*focus,blink)
    gl.uniform3f(uniforms.pose,-.11+.36*wave+.055*sin(seconds*2),.12*sin(seconds*2.7)+bounce,.025*sin(seconds*2.24))
    paint(mascot,body,sub(base,rotate(body,[0,1.12,0])))
    drawGuides(seconds)
  }

  // Keep the scene clock on visible time, including after scrolling back up.
  let lost=false,request=0,previous=null,seconds=0,sceneTime=0
  function schedule(){
    if(lost||!active()){
      if(request)cancelAnimationFrame(request)
      request=0
      previous=null
    } else if(!request)request=requestAnimationFrame(loop)
  }
  function loop(now){
    request=0
    if(lost||!active()){previous=null;return}
    const dt=previous===null?0:min(.12,(now-previous)/1000)
    if(previous===null||dt>=.015){
      previous=now
      seconds+=dt
      // Only retime the assembly. Fans, blinks and pointer tracking stay in real time.
      sceneTime+=dt*rate
      if(sceneTime>=16)sceneTime-=16-loopStart
      const easeIn=1-Math.exp(-dt*6)
      lookX=lerp(lookX,mouseX,easeIn)
      lookY=lerp(lookY,mouseY,easeIn)
      draw(seconds,sceneTime)
    }
    schedule()
  }
  function resize(){
    width=root.clientWidth
    height=root.clientHeight
    if(!width||!height)return
    const ratio=min(max(window.devicePixelRatio||1,1.26),2,Math.sqrt(1296000/(width*height)))
    const w=Math.round(width*ratio),h=Math.round(height*ratio)
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    schedule()
  }
  window.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse'||!visible)return
    mouseX=(event.clientX/innerWidth-.62)*.58
    mouseY=(event.clientY/innerHeight-.5)*.23
  },{passive:true})
  document.documentElement.addEventListener('pointerleave',()=>{mouseX=mouseY=0})
  new ResizeObserver(resize).observe(root)
  sync=schedule
  canvas.addEventListener('webglcontextlost',()=>{
    lost=true
    schedule()
    root.classList.remove('ready')
    playRecording()
  })
  resize()
  draw(0,0)
  root.classList.add('ready')
})()
