// Graphics card, from the vented back plate to the two independent rotors.
function buildGraphics({layer,rotor,quad,box,prism,unit,sub,cross,trace,label}) {
  const {sin,cos,PI,abs,max}=Math, tau = PI*2
  const black=[.035,.04,.05,0], rubber=[.085,.087,.096,0], steel=[.31,.32,.335,1],
    gunmetal=[.185,.193,.21,1], satin=[.125,.132,.155,1], chrome=[.55,.56,.58,1],
    graphite=[.105,.113,.129,0], blade=[.13,.14,.16,2], copper=[.63,.304,.081,1],
    grille=[.225,.237,.255,5], amber=[1,.47,.02,3], glow=[1,.78,.26,3],
    brass=[.72,.47,.18,1], pcb=[.059,.063,.071,0], neon=[.97,.41,.035,1]
  // Spin a profile around a fan axle. Flat/smooth radial sections share vertices.
  function lathe(x,y,path,segments=80) {
    for(let i=0;i<segments;i++){
      const a=i/segments*tau,b=(i+1)/segments*tau
      const at=(angle,r,z)=>[x+r*cos(angle),y+r*sin(angle),z]
      for(let j=1;j<path.length;j++){
        const [r,z]=path[j-1], [R,Z,t]=path[j]
        const norm=angle=>unit([(z-Z)*cos(angle),(z-Z)*sin(angle),R-r])
        const u=norm(a),w=norm(b)
        quad(at(a,r,z),at(a,R,Z),at(b,R,Z),at(b,r,z),t,u,u,w,w)
      }
    }
  }
  function bolt(x,y,z,size=.044){
    lathe(x,y,[[.001,z],[size*.46,z,black],[size*.47,z+.009,steel],
      [size*.78,z+.009,satin],[size,z,chrome],[size*1.32,z-.001,black]],12)
    box(x,y,z+.01,size*1.17,size*.24,.003,black)
  }
  function bars(x,y,z,count=3,w=.045,h=.14,t=amber){
    for (let i=0;i<count;i++){
      const a=x+(i-(count-1)/2)*w*1.7-w*.5,b=y-h*.5,k=h*.23
      prism([[a-k,b],[a+w-k,b],[a+w+k,b+h],[a+k,b+h]],z,z+.006,t)
    }
  }

  // Backplate, board, the gold edge connector and the mounting bracket.
  layer(1)
  box(.02,0,-.344,4.52,2.01,.07,pcb,.12)
  layer(0)
  box(0,0,-.43,4.61,2.03,.072,gunmetal,.15,steel)
  box(0,0,-.392,4.4,1.82,.006,graphite,.11)
  for(let i=0;i<19;i++) {
    const x=-1.98+i*.189
    trace(x,-.77,x+.55,.77,-.386,.088,black)
    trace(x,-.76,x+.54,.76,-.385,.016,i===15||i===16?copper:gunmetal)
  }
  for(const x of [-2.08,2.08]) for(const y of [-.79,.79]) bolt(x,y,-.393,.045)
  box(.06,0,-.472,4.36,1.8,.019,graphite,.16)
  for (let i=0;i<24;i++) {
    const x=-1.85+i*.16
    box(x,0,-.491,.063,1.36,.018,black,.023)
  }
  for (const x of [-1.77,-.32,.32,1.77]) for (const y of [-.84,.84]) bolt(x,y,-.485,.042)
  layer(1)
  for(const [x,w,k] of [[-1.82,.35,9],[-.46,2.21,55]]){
    box(x,-1.077,-.35,w,.32,.052,graphite,.03)
    for(let j=0;j<k;j++){
      box(x-w/2+.03+j*(w-.06)/(k-1),-1.152,-.35,.025,.134,.056,brass)
    }
  }
  for(let i=0;i<40;i++) {
    box(-2.01+.102*i,-.926,-.296,.07,.07,.058, i%4===0 ? steel:graphite)
    box(-2.01+.102*i,.936,-.296,.073,.035,.04,copper)
  }
  // GPU package, GDDR chips and a bank of power stages.
  const core=-.42
  for(let i=0;i<14;i++){
    const y=(i-6.5)*.064
    for (const side of [-1,1]) {
      trace(core,y,core+side*1.03,y,-.303,.01,gunmetal)
      trace(core+side*1.03,y,core+side*1.34,y*1.59,-.303,.01,gunmetal)
    }
  }
  box(core,0,-.278,1.07,1.07,.06,[.054,.185,.16,6],.042,brass)
  box(core,0,-.242,.775,.775,.022,steel,.034)
  box(core,0,-.226,.703,.703,.013,graphite,.035)
  box(core,0,-.211,.624,.624,.022,[.182,.273,.402,1],.018)
  label(core,0,-.198,.455,.091)
  for(const s of [-1,1]) for(const step of [-.46,0,.46]){
    box(core+step,s*.707,-.266,.343,.239,.088,satin,.018,black)
    box(core+s*.724,step,-.266,.236,.34,.088,satin,.018,black)
    trace(core+s*.724-.074,step+.1,core+s*.724+.014,step+.1,-.22,.013,steel)
  }
  for(let i=0;i<8;i++){
    const y=-.765+i*.214
    box(.88,y,-.27,.28,.16,.082,black,.012)
    box(1.194,y,-.241,.252,.175,.136,steel,.017,satin)
    box(1.572,y,-.275,.305,.149,.061,gunmetal,.01)
    trace(1.51,y+.026,1.655,y+.026,-.24,.014,brass)
    box(-1.884,y,-.256,.19,.163,.125,gunmetal,.022)
  }
  box(-2.385,.004,-.05,.068,2.27,.942,steel)
  box(-2.375,1.14,-.05,.31,.05,.942,chrome)
  box(-2.39,-1.175,-.06,.052,.26,.574,steel)
  for(let i=0;i<35;i++) {
    box(-2.424,.928-i*.056,.164,.018,.023,.34,black)
  }
  for(let i=0;i<4;i++){
    const y=-.727+i*.46
    box(-2.427,y,-.22,.025,.355,.17,chrome)
    box(-2.447,y,-.22,.029,.317,.143,black)
    box(-2.47,y,-.22,.01,.25,.033,gunmetal)
  }
  // Cooling fins, copper pipes, standoffs and an 8-pin power socket.
  layer(2)
  box(0,0,-.123,4.58,1.88,.088,black,.08)
  box(core,0,-.181,1.05,1.08,.028,copper,.05)
  for (let i=0;i<108;i++) {
    const x=-2.242+i*.042
    if(abs(x)<.073)continue
    const h=abs(x)>2.12 ? 1.87:1.955
    box(x,0,-.007,.014,h,.325,grille)
    box(x,0,.161,.014,h-.08,.013,graphite)
  }
  for(const side of [-1,1]){
    box(0,.92*side,-.191,4.34,.067,.057,copper,.02)
    box(0,.91*side,.147,4.24,.058,.055,gunmetal)
    for(const x of [-2.16,-.1,.1,2.16]) box(x,side*.88,-.08,.068,.134,.49,satin)
  }
  for(let j=0;j<3;j++){
    box(2.267,-.52+j*.48,-.034,.122,.128,.145,copper,.04)
    box(2.33,-.52+j*.48,-.034,.016,.082,.093,brass)
  }
  box(1.82,1.006,-.145,.65,.156,.34,rubber,.02)
  for(const z of [-.21,-.076]) for(let i=0;i<4;i++){
    box(1.61+i*.14,1.09,z,.104,.016,.103,black)
    box(1.61+i*.14,1.102,z,.037,.008,.037,brass)
  }
  // Cast frame with a stepped bevel and an inset ring around each opening.
  layer(3)
  function surround(x) {
    const toRim=(u,r,z)=>{
      const c=cos(u), s=sin(u)
      const d=r/max(abs(c),abs(s),(abs(c)+abs(s))/1.76)
      return [x+c*d,s*d,z]
    }
    const circ=(u,r,z)=>[x+cos(u)*r,sin(u)*r,z]
    const path=[[.935,.25,black],[.935,.412,graphite],[.958,.442,gunmetal],
      [.974,.441,black],[.982,.449,steel],[1.028,.45,satin],[1.037,.444,black]]
    lathe(x,0,path,96)
    for(let i=0;i<96;i++){
      const a=tau*i/96,b=tau*(i+1)/96
      const inner=u=>circ(u,1.037,.444)
      const panel=u=>toRim(u,1.046,.456)
      const edge=u=>toRim(u,1.078,.43)
      const lip=u=>toRim(u,1.078,.224)
      quad(inner(a),inner(b),panel(b),panel(a),gunmetal)
      quad(panel(a),panel(b),edge(b),edge(a),steel)
      quad(edge(a),edge(b),lip(b),lip(a),satin)
      quad(lip(a),lip(b),circ(b,.935,.25),circ(a,.935,.25),graphite)
    }
    for(const sx of [-1,1]) for(const sy of [-1,1]){
      bolt(x+.862*sx,.867*sy,.462,.035)
    }
  }
  for(const x of [-1.14,1.14]){
    surround(x)
    box(x,0,.214,.142,1.9,.04,black)
    box(x,0,.214,1.9,.142,.04,black)
  }
  box(0,0,.284,.162,2.02,.185,graphite,.03)
  prism([[-.073,-1.062],[.074,-1.062],[.074,1.062],[-.073,1.062]],.333,.43,satin)
  // Angular accents machined into opposite corners.
  for(const s of [-1,1]){
    const corner=(points,a,b,t)=>prism(points.map(([x,y])=>[x*s,y*s]),a,b,t)
    corner([[-.534,1.073],[-.095,.59],[.092,.59],[.534,1.073]],.245,.469,gunmetal)
    corner([[-.49,1.074],[-.084,.614],[.082,.614],[.494,1.074]],.47,.487,satin)
    corner([[-.389,1.074],[-.018,.656],[.082,.656],[-.285,1.074]],.488,.495,neon)
    corner([[-.317,1.074],[.052,.656],[.074,.656],[-.296,1.074]],.496,.5,glow)
    corner([[1.74,1.082],[2.233,.562],[2.233,.893],[2.034,1.082]],.193,.46,steel)
    corner([[1.78,1.082],[2.233,.607],[2.233,.841],[2.004,1.082]],.461,.478,satin)
    corner([[1.78,1.082],[2.232,.605],[2.232,.664],[1.834,1.082]],.478,.487,amber)
    box(0,s*1.059,.291,4.155,.079,.236,satin,.028)
    box(0,s*1.101,.353,3.98,.021,.029,amber)
    box(0,s*1.114,.353,3.92,.008,.012,glow)
    box(s*2.235,0,.293,.074,1.734,.295,gunmetal,.035)
    box(s*2.261,0,.306,.031,1.476,.13,graphite,.013)
    box(s*2.281,0,.31,.017,1.39,.039,amber)
    box(s*2.26,0,.44,.017,1.493,.009,steel)
  }
  box(-.76,1.09,.004,1.71,.053,.365,[.125,.132,.155,4])
  box(.365,1.09,.008,.48,.052,.34,gunmetal)
  for(let i=0;i<8;i++)box(.205+i*.046,1.12,.016,.02,.008,.197,black)
  bars(.001,0,.439,3,.016,.077)
  // Separate rotors with swept and twisted airfoil blades.
  layer(4)
  for(const x of [-1.14,1.14]){
    rotor(x)
    const sign=Math.sign(x)
    for(let i=0;i<11;i++){
      const airfoil=(u,v)=>{
        const r=.205+.70*u+.014*sin(PI*v)
        const a=tau*i/11+sign*(.09+.12*u-.576*u*u+v*(.739-.25*u))
        const h=.347+.119*(v-.5)*(.57+.43*u)+.033*sin(PI*v)+.023*sin(PI*u)
        return [x+r*cos(a),r*sin(a),h]
      }
      const normalAt=(u,v)=>unit(cross(sub(airfoil(u+.001,v),airfoil(u-.001,v)),sub(airfoil(u,v+.001),airfoil(u,v-.001))))
      for(let j=0;j<12;j++){
        const a=j/12,b=(j+1)/12
        for(let k=0;k<5;k++){
          const l=k/5,r=(k+1)/5
          quad(airfoil(a,l),airfoil(b,l),airfoil(b,r),airfoil(a,r),blade,
            normalAt(a,l),normalAt(b,l),normalAt(b,r),normalAt(a,r))
        }
        const end=airfoil(a,0),tip=airfoil(b,0)
        quad(end,tip,[tip[0],tip[1],tip[2]-.014],[end[0],end[1],end[2]-.014],graphite)
        quad(airfoil(a,.973),airfoil(b,.973),airfoil(b,1),airfoil(a,1),gunmetal)
      }
    }
    lathe(x,0,[[0,.472],[.169,.472,graphite],[.18,.478,satin],
      [.191,.478,gunmetal],[.199,.47,steel],[.209,.47,black],
      [.218,.47,amber],[.239,.454,satin],[.254,.431,gunmetal],[.254,.218,graphite]],64)
    rotor(0)
    // Fixed engraved bearing caps.
    lathe(x,0,[[0,.483],[.166,.483,graphite],[.169,.477,satin]],48)
    bars(x,0,.49,3,.037,.142)
  }
}
