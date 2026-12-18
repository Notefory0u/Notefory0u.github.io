// ATX assembly in board space. +Z points out of the component side, PCB face at Z=0.
// Layer numbers run from the support plate through to the removable heat sinks.
function buildBoard({box,disc,trace,label,layer}) {
  const black=[.035,.04,.05,0], rubber=[.081,.089,.104,0], graphite=[.143,.151,.172,0]
  const carbon=[.117,.128,.145,1], alloy=[.197,.209,.232,1], steel=[.32,.338,.37,1]
  const nickel=[.53,.55,.586,1], silver=[.704,.719,.72,1], brass=[.81,.513,.178,7]
  const copper=[.57,.289,.076,7], amber=[1,.485,.057,3], light=[1,.791,.331,3]
  const pcb=[.059,.075,.082,6], wire=[.177,.179,.153,6], signal=[.392,.239,.123,7]
  const silkscreen=[.4,.425,.422,6], silicon=[.057,.069,.089,6]
  const holes=[[-2.412,2.707],[.752,2.707],[2.415,2.707],[-2.41,-.59],
    [2.414,-.59],[-2.412,-2.712],[.752,-2.712],[2.414,-2.712]]

  function screw(x,y,z,r=.046) {
    disc(x,y,z,r,.014,steel,10,black)
    trace(x-r*.67,y,x+r*.67,y,z+.009,r*.28,black)
    trace(x,y-r*.67,x,y+r*.67,z+.009,r*.28,black)
  }
  // Parallel bus lanes with a pair of forty-five degree knees.
  function bus(x,y,run,rise,end,n,step,vertical=false) {
    const sign=Math.sign(rise), len=Math.abs(rise)
    for(let i=0;i<n;i++) {
      const gap=i*step, a=x+run-gap*.41, b=y+gap*sign, c=a+len
      const color=i%6===1?signal:wire
      const line=(u,v,r,s)=>vertical?trace(v,u,s,r,.003,.009,color):trace(u,v,r,s,.003,.009,color)
      line(x,b,a,b)
      line(a,b,c,b+rise)
      line(c,b+rise,end,b+rise)
    }
  }
  function cap(x,y,r=.064,h=.174,color=nickel) {
    disc(x,y,h*.5,r,h,color,12,carbon)
    const z=h+.002
    trace(x-r*.79,y-r*.35,x+r*.79,y-r*.35,z,r*.38,steel)
    trace(x-r*.45,y+r*.24,x+r*.45,y+r*.24,z,r*.17,alloy)
  }
  function chip(x,y,w,h,t=.066) {
    box(x,y,t*.5,w,h,t,silicon,.018,black)
    for(const s of [-1,1]) {
      for(let j=0;j<8;j++){
        const yy=y+h*(j-3.5)/9
        trace(x+s*w/2,yy,x+s*(w/2+.039),yy,.019,.016,steel)
      }
    }
    trace(x-w*.34,y+h*.32,x-w*.24,y+h*.32,t+.002,.02,steel)
  }
  // Through-hole headers, with two rows of recessed contacts.
  function header(x,y,n,vertical=false) {
    const len=n*.115+.04
    box(x,y,.111,vertical?.281:len,vertical?len:.281,.222,graphite,.018,rubber)
    for(const s of [-1,1])for(let i=0;i<n;i++) {
      const u=(i-(n-1)/2)*.115
      const a=x+(vertical?s*.06:u), b=y+(vertical?u:s*.06)
      box(a,b,.224,.095,.095,.004,black)
      trace(a-.023,b,a+.023,b,.228,.023,brass)
    }
    box(x+(vertical?-.153:0),y+(vertical?0:-.153),.102,
      vertical?.048:.195,vertical?.195:.048,.138,rubber)
  }

  layer(0)
  box(0,0,-.139,5.15,5.746,.092,carbon,.142,steel)
  // Shallow relief on the inside of the support plate, below the PCB.
  box(0,0,-.092,4.94,5.54,.005,rubber,.132)
  box(-.31,1.1,-.088,1.93,1.93,.006,graphite,.132,alloy)
  box(-.31,1.1,-.084,1.4,1.4,.004,carbon,.11)
  for(let i=0;i<21;i++){
    const x=-2.24+i*.177
    trace(x,-2.47,x+.816,-1.27,-.086,.092,black)
    trace(x,-2.43,x+.76,-1.31,-.085,.024,i===16||i===17 ? copper:alloy)
  }
  for(const [x,y] of holes) {
    disc(x,y,-.086,.082,.01,alloy,12,black)
    disc(x,y,-.08,.044,.006,black,12)
  }
  box(0,0,-.188,4.981,5.591,.015,rubber,.113)
  box(-.31,1.1,-.206,1.94,1.94,.04,alloy,.137,steel)
  box(-.31,1.1,-.224,1.535,1.532,.01,black,.093)
  for(const s of [-1,1])for(const t of [-1,1]) {
    disc(-.31+.842*s,1.1+.842*t,-.223,.071,.02,nickel,12,black)
  }
  for(let i=0;i<24;i++){
    const x=-2.30+i*.147
    trace(x,-2.437,x+.861,-1.296,-.198,.064,carbon)
    trace(x,-2.383,x+.793,-1.332,-.199,.015,i===7||i===8?amber:alloy)
  }
  for(const [x,y] of holes) {
    disc(x,y,-.185,.089,.034,steel,12,carbon)
    disc(x,y,-.204,.047,.01,black,12)
  }

  layer(1)
  box(0,0,-.044,5.197,5.797,.088,pcb,.103,graphite)
  // Exposed copper edge and solder mask.
  box(0,0,-.05,5.2,5.8,.013,signal,.104)
  for(const s of [-1,1]){
    trace(-2.401,2.862*s,2.401,2.862*s,.003,.012,wire)
    trace(2.562*s,-2.698,2.562*s,2.698,.003,.012,wire)
  }
  bus(-2.19,1.47,.38,-.421,.034,14,.044)
  bus(-.36,.557,.724,-.327,2.28,10,.041)
  bus(-.27,1.451,.673,.37,2.35,13,.042)
  bus(-1.628,-.143,.581,.361,2.198,12,.037,true)
  bus(-1.94,-.77,1.29,.552,2.16,11,.033)
  bus(-1.886,-1.341,.996,-.599,1.984,12,.034)
  bus(-2.134,-2.545,.899,.47,1.807,9,.038)
  bus(-2.433,1.124,.546,.81,2.46,7,.046,true)
  bus(-2.301,-1.264,.851,.294,-.113,11,.034,true)
  for(const [x,y] of holes) {
    disc(x,y,.001,.108,.009,steel,16)
    disc(x,y,.006,.078,.007,brass,16)
    disc(x,y,.01,.057,.006,black,16)
  }
  // Solder pads visible from both sides when the board is taken apart.
  for(let j=0;j<4;j++)for(let i=0;i<29;i++){
    const x=1.106+j*.3, y=-.166+i*.091
    trace(x-.036,y,x+.036,y,.007,.022,brass)
    trace(x-.052,y,x+.052,y,-.091,.028,nickel)
  }
  for(let i=0;i<55;i++){
    const x=-1.927+i*.05
    for(const y of [-.89,-2.345]){
      trace(x,y-.05,x,y+.05,.005,.021,brass)
      trace(x,y-.062,x,y+.062,-.09,.027,nickel)
    }
  }
  for(let i=0;i<36;i++) {
    const x=-2.02+i*.112
    trace(x,2.754,x,2.801,.005,.039,steel)
    trace(x,-2.788,x,-2.766,.005,.047,steel)
  }

  layer(2)
  // Two rows of VRM inductors, with dark ferrite cases and metal can capacitors.
  for(let i=0;i<9;i++){
    const y=.256+i*.209
    box(-1.428,y,.092,.218,.173,.184,alloy,.012,graphite)
    trace(-1.492,y-.034,-1.363,y-.034,.186,.018,steel)
    box(-1.676,y,.035,.15,.154,.07,silicon)
    if(i>0&&i<8) cap(-1.215,y,.067)
  }
  for(let i=0;i<8;i++){
    const x=-1.039+i*.205
    box(x,2.136,.09,.171,.218,.18,steel,.016,graphite)
    box(x,2.361,.038,.153,.14,.076,silicon)
    if(i>0&&i<7) cap(x,1.929,.066)
  }
  for(let i=0;i<5;i++) cap(-2.396,-1.055-i*.327,.079,.208,brass)
  for(let i=0;i<4;i++) cap(.794,.49+i*.383,.059)
  chip(-1.92,-.283,.304,.375)
  chip(-1.951,-1.59,.257,.388)
  chip(-.46,-1.571,.444,.431)
  chip(1.601,-1.54,.651,.665,.114)
  chip(1.587,-.664,.55,.268)
  for(let i=0;i<5;i++){
    const x=.088+i*.12
    box(x,.137,.03,.067,.117,.06,rubber)
    trace(x-.027,.184,x+.027,.184,.062,.025,nickel)
  }
  // CMOS cell and its spring clip.
  disc(.577,-1.608,.052,.323,.104,graphite,32,black)
  disc(.577,-1.608,.109,.281,.067,silver,32,steel)
  disc(.577,-1.608,.142,.248,.007,nickel,32)
  trace(.452,-1.608,.702,-1.608,.149,.024,steel)
  trace(.577,-1.733,.577,-1.483,.149,.024,steel)
  box(.294,-1.608,.134,.125,.129,.062,steel)

  layer(3)
  // Socket, contact grid, retention frame and lock.
  box(-.31,1.1,.035,1.665,1.657,.07,black,.08,graphite)
  for(let y=-11;y<=11;y++)for(let x=-11;x<=11;x++){
    if((Math.abs(x)<=4&&Math.abs(y)<=4)||Math.abs(x*y)===121) continue
    const px=-.31+x*.054,py=1.1+y*.054
    trace(px-.015,py-.016,px+.015,py+.016,.076,.029,x%4?brass:copper)
  }
  for(const s of [-1,1]){
    box(-.31,1.1+s*.744,.101,1.493,.126,.071,nickel,.025,steel)
    box(-.31+s*.746,1.1,.102,.127,1.36,.072,steel,.025,nickel)
    for(const t of [-1,1]) {
      const x=-.31+.844*s, y=1.1+.843*t
      disc(x,y,.061,.092,.122,alloy,12,steel)
      screw(x,y,.127)
    }
  }
  box(.557,1.083,.116,.046,1.447,.05,silver)
  box(.624,.367,.119,.172,.042,.052,silver)
  // Four DIMM slots. The populated pair is the second and fourth.
  for(let j=0;j<4;j++) {
    const x=1.1+j*.3
    box(x,1.1,.08,.173,2.758,.16,j%2?graphite:alloy)
    box(x,1.1,.155,.079,2.57,.021,black)
    box(x,1.038,.164,.075,.047,.024,steel)
    for(const s of [-1,1]){
      box(x,1.1+s*1.382,.102,.187,.178,.204,steel,.022,graphite)
      box(x,1.1+s*1.404,.197,.133,.097,.043,j%2?amber:black)
      trace(x+.113*s,-.189,x+.113*s,2.38,.006,.012,silkscreen)
    }
  }
  // M.2 support and two reinforced full-length PCIe slots.
  box(-1.636,-.34,.04,.171,.526,.08,rubber)
  disc(.877,-.34,.041,.086,.082,brass,12,copper)
  disc(.877,-.34,.083,.045,.009,black,12)
  for(const [x,y,w] of [[-.561,-.893,2.956],[-1.331,-1.547,1.014],[-.561,-2.346,2.956]]) {
    box(x,y,.107,w,.205,.214,w>2?steel:graphite,.027,graphite)
    box(x,y,.214,w-.055,.152,.025,rubber)
    box(x,y,.226,w-.086,.077,.014,black)
    box(x-w/2+.451,y,.229,.05,.106,.017,alloy)
    if(w>2) {
      box(x+w/2+.057,y,.133,.18,.233,.267,graphite,.024,carbon)
      box(x+w/2+.074,y,.265,.089,.151,.028,amber,.016)
    }
  }
  header(2.352,1.362,12,true)
  header(-2.004,2.677,4)
  header(-1.394,2.677,4)
  for(let i=0;i<5;i++) {
    const x=-1.96+i*.518
    box(x,-2.675,.057,.429,.173,.114,rubber)
    for(let j=0;j<6;j++){
      box(x+(j-2.5)*.064,-2.672,.131,.026,.032,.151,brass)
    }
  }
  for(let i=0;i<4;i++){
    const y=-1.083-i*.327
    box(2.363,y,.138,.42,.297,.276,graphite,.014,rubber)
    box(2.573,y,.138,.015,.228,.171,black)
    box(2.58,y,.163,.009,.176,.045,copper)
  }
  // Stacked rear I/O housings along the left edge.
  for(let i=0;i<6;i++) {
    const y=.213+i*.391
    box(-2.202,y,.195,.806,.344,.39,steel,.025,nickel)
    for(const z of [.118,.264]){
      box(-2.611,y,z,.022,.268,.108,black)
      box(-2.625,y,z+.019,.015,.213,.033,i%3?alloy:amber)
    }
  }

  layer(4)
  // Top heat spreader with recessed cooling fins.
  box(-.19,2.451,.212,1.862,.372,.16,carbon,.055,steel)
  for(let i=0;i<25;i++){
    box(-1.054+i*.072,2.455,.341,.036,.323,.123,alloy,0,carbon)
  }
  box(-.19,2.292,.377,1.808,.034,.057,amber)
  // Faceted I/O shield and the left VRM cooler.
  box(-2.036,1.212,.412,1.115,2.485,.091,steel,.113,alloy)
  box(-2.034,1.213,.471,1.065,2.435,.056,carbon,.105,graphite)
  for(let i=0;i<7;i++){
    const y=1.359+i*.11
    trace(-2.494,y,-1.589,y+.361,.501,.059,black)
    trace(-2.494,y+.024,-1.589,y+.385,.503,.013,steel)
  }
  trace(-2.489,1.246,-1.591,1.604,.502,.061,amber)
  trace(-2.489,1.246,-1.591,1.604,.504,.014,light)
  label(-2.04,1.024,.502,.839,.149)
  for(let i=0;i<4;i++){
    const x=-2.456+i*.089
    trace(x,.304,x+.321,.683,.501,.039,i===3?amber:alloy)
  }
  screw(-2.443,2.313,.502)
  screw(-1.671,.149,.502)

  // Chipset heat sink, low enough to clear the graphics card.
  box(1.605,-1.693,.169,.951,1.563,.108,alloy,.09,steel)
  box(1.605,-1.689,.224,.892,1.511,.047,carbon,.079,graphite)
  for(let i=0;i<11;i++) {
    const y=-2.329+i*.079
    trace(1.216,y,1.983,y+.33,.249,.04,black)
    trace(1.216,y+.018,1.983,y+.348,.25,.011,steel)
  }
  for(let i=0;i<3;i++){
    const x=1.352+i*.147
    trace(x,-1.309,x+.153,-1.038,.251,.082,amber)
  }
  screw(1.984,-2.319,.251)
}
