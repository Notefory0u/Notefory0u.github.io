// The Zenith character in the coordinate system of the card. The seat is at y=1.12.
// Each vertex carries a joint, a surface finish and baked ambient occlusion.
const zenithMascot = (() => {
  const vertex = `
    uniform vec4 face;  // head yaw, pitch, roll, eyelids
    uniform vec3 pose;  // greeting, step, breathing
    void animate(inout vec3 p, inout vec3 m) {
      float joint = part.x;
      if (joint==1.) {
        if (part.y==14.) p.y = 3.17 + (p.y-3.17)*face.w;
        vec3 pivot=vec3(0.,2.74,.06);
        p-=pivot;
        p.yz=turn(face.y)*p.yz; m.yz=turn(face.y)*m.yz;
        p.xz=turn(-face.x)*p.xz; m.xz=turn(-face.x)*m.xz;
        p.xy=turn(face.z)*p.xy; m.xy=turn(face.z)*m.xy;
        p+=pivot;
        p.y+=pose.z;
      } else if (joint==2.) {
        vec3 elbow=vec3(1.05,1.98,.02);
        p-=elbow;
        mat2 wave=turn(pose.x);
        p.xy=wave*p.xy; m.xy=wave*m.xy;
        p+=elbow;
      } else if (joint==3.||joint==4.) {
        vec2 knee=vec2(1.18,.71);
        mat2 kick=turn((joint==3.?1.:-1.)*pose.y);
        p.yz=knee+kick*(p.yz-knee);
        m.yz=kick*m.yz;
      } else if(joint==5.) {
        p.y+=(p.y-1.10)*pose.z*.6;
      }
    }
  `
  const fragment = `
    vec3 character(vec3 N, vec3 R, float rim, float occlusion, float grain) {
      float diffuse = dot(N,normalize(vec3(-.54,.79,.64)));
      float soft = smoothstep(-.86,.94,diffuse);
      float dull = finish==12.||finish==13. ? .28 : 1.;
      vec3 ambient = mix(vec3(.58,.42,.38),vec3(1.09,1.036,1.),soft);
      vec3 result = base*ambient;
      result += vec3(.24,.09,.017) * max(0., -N.y)*base;
      float warm = panel(R,vec3(1.,.51,-.89),4.8);
      float cool = panel(R,vec3(-.9,.45,-1.),4.);
      result += vec3(1.,.51,.12)*warm*.46 + vec3(.61,.74,.98)*cool*.39;
      float light=panel(R,vec3(-.35,.92,.16),13.);
      float stripe=panel(R,vec3(.16,.94,-.77),10.);
      float side=panel(R,vec3(-1.,.32,-.06),21.);
      vec3 spec = vec3(1.,.95,.85)*(light*.115+stripe*.27+side*.097);
      if(finish==11.) spec+=vec3(.18,.19,.2)*smoothstep(.92,.958,R.y-.24*R.x);
      if(finish==14.){
        spec=vec3(.9)*panel(R,vec3(-.49,.57,.79),49.)+vec3(.34)*panel(R,vec3(.55,.45,.85),85.);
      }
      result += dull*spec + vec3(.47,.35,.21)*rim*.42;
      result *= occlusion;
      result -= .64*max(result-.926,vec3(0.));
      return result + grain*.012;
    }
  `
  function model(data) {
    const {sin,cos,PI,abs,pow,sign,exp}=Math
    const paint=[1,.548,.008,10], yellow=[1,.752,.065,10], fold=[.81,.336,.018,10]
    const black=[.044,.045,.055,12], charcoal=[.115,.12,.14,12], pad=[.175,.18,.2,12]
    const rim=[.19,.196,.221,10], metal=[.67,.71,.76,11], silver=[.865,.9,.935,11]
    const leather=[.97,.768,.594,13], pupil=[.016,.014,.024,14]
    let joint=0
    const sp=(v,n)=>sign(v)*pow(abs(v),n)
    // Rounded surfaces. A signed exponent below one makes flatter faces with
    // softer corners. The normals follow the reciprocal superellipsoid.
    function shape(c,r,material,n=1,roll=0,pitch=0,steps=24,shade=null,arch=0) {
      const [x,y,z]=c,[a,b,d]=r
      const cz=cos(roll),sz=sin(roll),cx=cos(pitch),sx=sin(pitch)
      const rows=Math.floor(steps/2)
      const transform=(u,v,w)=>[cz*u-sz*(v*cx-w*sx),sz*u+cz*(v*cx-w*sx),w*cx+v*sx]
      let prev=[]
      for(let j=0;j<=rows;j++){
        const lat=PI*(j/rows-.5), sv=sin(lat),cv=cos(lat)
        const ring=[]
        for(let i=0;i<=steps;i++){
          const lng=2*PI*i/steps, su=sin(lng),cu=cos(lng)
          const u=sp(su*cv,n),v=sp(sv,n),w=sp(cu*cv,n)
          const p=transform(a*u,b*v,d*w)
          const normal=transform(sp(su*cv,2-n)/a,sp(sv,2-n)/b,sp(cu*cv,2-n)/d)
          if(arch) {
            p[1]-=arch*p[0]*p[0]
            normal[0]+=2*arch*p[0]*normal[1]
          }
          const len=Math.hypot(...normal)||1
          const ao=shade ? shade(u,v,w) : 1
          ring.push([x+p[0],y+p[1],z+p[2],normal[0]/len,normal[1]/len,normal[2]/len,
            material[0],material[1],material[2],joint,material[3],ao])
          if(j && i){
            if(j>1) data.push(...prev[i-1],...prev[i],...ring[i])
            if(j<rows) data.push(...prev[i-1],...ring[i],...ring[i-1])
          }
        }
        prev=ring
      }
    }

    // Suit, black harness and the two little brass buckles.
    joint=5
    shape([0,1.83,.05],[.715,.79,.562],paint,.8,0,0,32,(u,v)=>.97-.46*Math.max(v,0)-.26*Math.max(-v,0))
    shape([0,1.508,.046],[.725,.147,.578],black,.63,-.074,0,28)
    shape([.13,1.49,.62],[.174,.116,.048],metal,.34,-.07,0,16)
    shape([.13,1.49,.65],[.119,.061,.03],charcoal,.32,-.07,0,16)
    for (const s of [-1,1]){
      shape([s*.428,1.935,.492],[.09,.433,.088],black,.61,-s*.162)
      shape([s*.4,1.787,.57],[.11,.058,.03],rim,.39,-s*.162,0,16)
      shape([s*.4,1.787,.591],[.071,.023,.02],yellow,.4,-s*.162,0,12)
    }
    shape([0,1.93,.607],[.022,.33,.024],fold,.72,0,0,12)
    shape([0,2.185,.044],[.811,.24,.64],black,.77)

    // Bending legs, chunky white trainers, rubber soles and tread.
    for(const s of [-1,1]){
      joint=0
      shape([s*.408,1.354,.384],[.344,.295,.496],paint,.8,0,0,28,(u,v,w)=>.92+.19*w-.14*Math.max(v,0))
      joint=s<0?3:4
      const boot=s*.439
      shape([boot,1.137,.782],[.33,.463,.324],paint,.71,s*.056,-.125,32,(u,v)=>.967-.15*Math.max(v,0))
      shape([boot,.918,.822],[.34,.04,.32],yellow,.6,-s*.052,-.15)
      shape([boot,.822,.81],[.335,.107,.319],fold,.67,0,-.14)
      shape([boot,.714,.835],[.34,.12,.32],black,.64,0,-.14)
      shape([boot,.53,.968],[.383,.248,.433],charcoal,.69,s*.093,-.17)
      shape([boot,.54,1.142],[.37,.204,.374],silver,.717,s*.093,-.17)
      shape([boot,.38,.99],[.404,.11,.499],black,.53,s*.093,-.17)
      for (let j=0;j<4;j++) shape([boot,.266+(j-1)*.039,.705+j*.19],[.325,.071,.061],pad,.54,s*.093,-.17,12)
    }
    // Braced left hand on the top rail.
    joint=0
    shape([-.887,1.825,-.014],[.31,.602,.332],paint,.83,-.445,0,26,(u,v)=>1-.36*Math.max(0,v))
    shape([-1.094,1.452,.056],[.275,.127,.292],fold,.65,-.27)
    shape([-1.134,1.416,.075],[.295,.114,.3],black,.59,-.27)
    shape([-1.234,1.268,.163],[.354,.194,.366],charcoal,.72,-.092)
    for(let i=0;i<3;i++) shape([-1.476+i*.184,1.176,.427],[.117,.166,.149],charcoal,.83,0,-.38,16)
    shape([-1.009,1.238,.326],[.14,.136,.179],pad,.82,-.4)

    // Raised arm. The palm and fingers share the elbow pivot.
    shape([.883,2.008,-.064],[.32,.414,.329],paint,.82,.99,0,24,(u,v)=>.91-.33*Math.max(0,v))
    joint=2
    shape([1.201,2.061,.012],[.306,.436,.315],paint,.82,-.84)
    shape([1.445,2.322,.067],[.285,.115,.294],fold,.76,-.45)
    shape([1.486,2.384,.081],[.301,.116,.305],black,.66,-.45)
    shape([1.611,2.655,.135],[.361,.359,.236],charcoal,.84,-.38)
    shape([1.347,2.808,.235],[.124,.244,.134],pad,.91,.36,0,20)
    for(let i=0;i<3;i++)shape([1.525+.223*i,2.971+(i===1?.06:-.04*i)-i*.048,.149],
      [.129,.274-i*.035,.136],charcoal,.87,.088-i*.336,0,20)
    shape([1.624,2.638,.338],[.227,.197,.046],pad,.84,-.45,0,20)

    // The silhouette, silver brow, round eyes and three dark filters follow
    // the original flat mark in the app. A raised lip frames the face.
    joint=1
    shape([0,3.274,.018],[1.229,1.135,1.073],paint,.934,0,0,60,
      (u,v,w)=>1-.25*Math.max(0,-v)-.32*Math.max(w,0)*exp(-9*(u*u+v*v)))
    shape([0,3.161,.649],[1.009,.816,.507],fold,.828,0,0,48)
    shape([0,3.164,.69],[.973,.773,.524],black,.802,0,0,52)
    shape([0,3.12,.813],[.879,.651,.451],leather,.8,0,0,56,
      (u,v)=>1-.26*pow(abs(u),3)-.47*pow(Math.max(-v,0),2)-.18*exp(-40*(v-.42)**2))
    shape([0,3.583,.929],[.928,.235,.412],black,.612,0,0,52,null,.167)
    shape([0,3.59,.979],[.838,.167,.421],silver,.615,0,0,46,null,.156)
    for (const s of [-1,1]){
      shape([s*.444,3.17,1.216],[.097,.105,.068],pupil,1,0,0,26)
      shape([s*.525,2.638,1.062],[.355,.252,.253],black,.756,s*.076)
      shape([s*.565,2.647,1.199],[.281,.218,.173],charcoal,.72,s*.076)
      shape([s*.585,2.648,1.278],[.222,.161,.122],pad,.753,s*.076)
      for (let j=-1;j<=1;j++){
        shape([s*.594,2.646+.058*j,1.389-.006*abs(j)],[.124,.016,.02],black,.7,s*.076,0,12)
      }
    }
    shape([0,2.688,1.177],[.442,.424,.31],black,.94,0,0,38)
    shape([0,2.69,1.335],[.365,.355,.236],charcoal,.97,0,0,36)
    shape([0,2.69,1.48],[.294,.282,.129],rim,.93,0,0,38)
    shape([0,2.69,1.519],[.254,.243,.104],charcoal,.95,0,0,34)
  }
  return {model, vertex, fragment}
})()

