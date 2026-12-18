// Local geometry. All three assemblies come apart along their own positive Z axis.
const componentFinish = {
  board: [.058,.078,.099,6], inlay: [.028,.033,.044,0], package: [.095,.101,.12,0],
  alloy: [.235,.249,.287,1], graphite: [.119,.134,.161,1], steel: [.415,.453,.501,1],
  nickel: [.681,.712,.758,1], gold: [.936,.659,.238,7], copper: [.789,.367,.109,7],
  signal: [.425,.287,.105,7], amber: [1,.418,.016,3], honey: [1,.788,.289,3]
}

function buildProcessor({box,disc,trace,label,layer}) {
  const {board,inlay,alloy,graphite,steel,nickel,gold,copper,signal,amber}=componentFinish
  // Contact land array. A clear centre leaves room for the bypass capacitors.
  layer(0)
  box(0,0,.009,1.286,1.286,.011,board,.052,signal)
  for(let i=-11;i<=11;i++) for(let j=-11;j<=11;j++){
    if((Math.abs(i)<=4 && Math.abs(j)<=4) || Math.abs(i*j)===121) continue
    const x=i*.054, y=j*.054
    trace(x-.019,y,x+.019,y,.015,.037,gold)
    trace(x-.019,y,x+.019,y,.003,.037,gold)
  }
  for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++){
    const x=i*.087,y=j*.086
    box(x,y,.0025,.064,.03,.004,steel)
    trace(x-.019,y,x+.019,y,0,.031,graphite)
    trace(x-.027,y,x+.027,y,.015,.028,steel)
  }

  layer(1)
  const enamel=[.038,.251,.212,6], weave=[.092,.418,.365,6]
  box(0,0,.038,1.33,1.33,.046,enamel,.052,board)
  for(const s of [-1,1]){
    trace(-.605,s*.642,.605,s*.642,.062,.007,signal)
    trace(s*.642,-.605,s*.642,.605,.062,.007,signal)
    for(let i=-9;i<=9;i++){
      const a=i*.036,b=i*.062
      const foil=i%4 ? weave : signal
      trace(a,s*.21,b,s*.493,.0616,.008,foil)
      trace(b,s*.493,b,s*.578,.0616,.008,foil)
      trace(s*.325,a,s*.542,b,.0616,.008,foil)
      trace(s*.542,b,s*.581,b,.0616,.008,foil)
    }
    for(let j=-1;j<=1;j++){
      const u=j*.377
      for(const sign of [-1,1]){
        const k=u+sign*.029
        box(k,.554*s,.072,.036,.088,.021,nickel)
        box(k,.554*s,.082,.037,.048,.009,graphite)
        box(.554*s,k,.072,.088,.036,.021,nickel)
        box(.554*s,k,.082,.048,.037,.009,graphite)
      }
    }
  }
  for(let i=0;i<8;i++) trace(-.612,-.611+i*.009,-.535-.009*i,-.611+i*.009,.063,.01,gold)

  // Copper carrier and three silicon dies with different lithographic blocks.
  layer(2)
  box(0,0,.07,.87,.732,.018,copper,.042,gold)
  box(0,0,.08,.834,.699,.007,board,.031)
  const die=(x,y,w,h,rows,cols)=>{
    box(x,y,.096,w,h,.025,gold,.009,copper)
    box(x,y,.109,w-.017,h-.017,.007,[.064,.131,.215,1])
    const colors=[[.147,.398,.607,1],[.237,.345,.599,1],[.14,.533,.548,1],[.34,.269,.572,1]]
    const dx=(w-.029)/cols,dy=(h-.029)/rows
    for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
      const u=x+(c-cols/2)*dx,v=y+(r+.5-rows/2)*dy
      trace(u+.004,v,u+dx-.004,v,.113,dy-.007,colors[(r*3+c+c*r)%4])
    }
  }
  die(0,-.143,.79,.36,5,11)
  for(const s of [-1,1]) die(s*.201,.191,.384,.268,4,5)

  // Stepped spreader with recessed sides, locating ears and engraved face.
  layer(3)
  box(0,0,.138,.965,.965,.049,steel,.086,alloy)
  for(const s of [-1,1]) for(const u of [-.213,.213]){
    box(u,.509*s,.139,.194,.233,.056,nickel,.022,steel)
    box(.509*s,u,.139,.233,.194,.056,nickel,.022,steel)
    trace(u-.073,.592*s,u+.073,.592*s,.168,.006,steel)
    trace(.592*s,u-.073,.592*s,u+.073,.168,.006,steel)
  }
  box(0,0,.17,.94,.94,.017,nickel,.078,steel)
  box(0,0,.18,.907,.907,.009,[.561,.599,.646,1],.067,nickel)
  box(0,.041,.186,.72,.188,.003,graphite,.024,alloy)
  label(0,.043,.19,.59,.109)
  for(let j=0;j<3;j++){
    const x=-.352+j*.048
    trace(x,-.185,x+.028,-.111,.186,.024,j===2?amber:alloy)
  }
  for(let i=0;i<2;i++) trace(-.181,-.126-.041*i,.343-.162*i,-.126-.041*i,.186,.011,steel)
  disc(.33,.31,.186,.024,.002,inlay,12)
}

function buildMemory({box,disc,trace,label,layer}) {
  const {board,inlay,package:chip,alloy,graphite,steel,nickel,gold,signal,amber,honey}=componentFinish
  layer(0)
  // Edge connector with the registration notch offset from centre.
  box(0,-.013,-.064,2.8,.438,.046,board,.023,graphite)
  box(-.743,-.268,-.064,1.31,.104,.045,board,.008)
  box(.679,-.268,-.064,1.438,.104,.045,board,.008)
  for(let i=0;i<84;i++){
    const x=-1.349+.0325*i
    if(x>-.101 && x<-.024) continue
    box(x,-.278,-.064,.021,.078,.052,gold)
    const lane=i%4===0 ? signal : graphite
    trace(x,-.236,x,-.195,-.04,.006,lane)
    trace(x,-.195,x+.046,-.149,-.04,.006,lane)
  }
  for(let j=0;j<16;j++) {
    const x=(j-7.5)*.167
    box(x,.159,-.037,.068,.026,.008,nickel)
    box(x,.159,-.031,.036,.027,.005,inlay)
  }

  layer(1)
  for(let i=0;i<8;i++){
    const x=(i-3.5)*.318+Math.sign(i-3.5)*.065
    box(x,-.035,-.028,.292,.326,.026,graphite,.009,alloy)
    box(x,-.035,-.009,.276,.312,.014,chip,.014,inlay)
    disc(x-.1,-.15,-.001,.009,.002,steel,8)
    for(let j=0;j<3;j++)
      trace(x-.08,.012-.024*j,x+.078-.025*j,.012-.024*j,-.001,.006,alloy)
  }
  box(0,-.006,-.022,.113,.23,.033,alloy,.012,graphite)
  for(let j=0;j<5;j++) trace(-.042,.057-j*.032,.042,.057-j*.032,-.004,.012,chip)

  // Brushed armour with milled flutes, chamfered ends and an inset nameplate.
  layer(2)
  box(0,.028,.013,2.8,.462,.03,graphite,.044,steel)
  box(0,.023,.038,2.771,.413,.023,alloy,.038,graphite)
  box(0,-.161,.052,2.553,.014,.006,inlay)
  box(0,.02,.057,.873,.238,.019,inlay,.047,steel)
  label(0,.022,.068,.703,.117)
  for(const s of [-1,1]){
    for(let i=0;i<11;i++){
      const x=s*(.476+i*.071)
      trace(x,-.137,x+s*.101,.225,.051,.035,inlay)
      trace(x+.019*s,-.137,x+s*.12,.225,.052,.006,steel)
    }
    box(1.307*s,.023,.059,.093,.36,.027,graphite,.019,steel)
    for(const y of [-.101,.145]){
      disc(1.307*s,y,.077,.025,.009,nickel,10)
      disc(1.307*s,y,.082,.014,.004,inlay,6)
    }
    trace(.471*s,-.128,.557*s,.188,.053,.019,amber)
  }

  layer(3)
  box(0,.247,.057,2.621,.116,.044,inlay,.045,alloy)
  box(0,.269,.047,2.583,.102,.069,amber,.042,honey)
  box(0,.273,.086,2.486,.025,.008,honey,.009)
  for(const s of [-1,1]) for(let i=0;i<3;i++){
    const x=s*(.96+i*.118)
    trace(x,.22,x+s*.047,.314,.09,.024,graphite)
  }
}

function buildStorage({box,disc,trace,label,layer}) {
  const {board,inlay,package:chip,alloy,graphite,steel,nickel,gold,copper,signal,amber}=componentFinish
  layer(0)
  // M-key connector and an open, plated screw seat on the other end.
  box(.011,0,.014,2.437,.55,.028,board,.021,graphite)
  for(const s of [-1,1]){
    box(1.245,.168*s,.0135,.15,.212,.027,board,.023)
    box(1.257,.098*s,.03,.123,.064,.006,gold,.015)
  }
  trace(1.188,-.094,1.188,.094,.031,.028,gold)
  box(-1.248,-.063,.014,.144,.391,.024,board)
  box(-1.248,.222,.014,.144,.074,.024,board)
  for(let i=0;i<26;i++){
    const y=-.248+.0198*i
    if(y>.126 && y<.19) continue
    box(-1.256,y,.014,.118,.012,.028,gold)
    trace(-1.196,y,-1.08,.67*y,.029,.005,signal)
  }
  for(let i=0;i<14;i++){
    const y=-.193+.028*i
    trace(-.922,y,.053,y*.35,.029,.005,signal)
    trace(.053,y*.35,.77,y,.029,.005,signal)
  }
  for(let i=0;i<15;i++){
    const x=-.99+i*.139
    for(const s of [-1,1]){
      box(x,s*.246,.033,.049,.024,.01,nickel)
      box(x,s*.246,.04,.027,.025,.006,graphite)
    }
  }

  layer(1)
  for(const x of [.211,.803]){
    box(x,0,.041,.537,.422,.023,alloy,.009,chip)
    box(x,0,.062,.519,.403,.023,chip,.011,inlay)
    disc(x-.211,-.157,.074,.012,.002,steel,9)
    for(let j=0;j<4;j++) trace(x-.112,.044-.03*j,x+.13-.016*j,.044-.03*j,.074,.009,alloy)
  }
  box(-.793,0,.037,.421,.421,.015,copper,.018)
  box(-.793,0,.059,.395,.395,.03,graphite,.021,inlay)
  label(-.793,.017,.075,.321,.065)
  box(-.316,.026,.052,.289,.339,.046,chip,.012,alloy)
  for(let i=0;i<8;i++){
    const y=.175-i*.042
    box(-.514,y,.049,.063,.025,.04,nickel)
    box(-.514,y,.067,.041,.026,.009,inlay)
  }

  layer(2)
  const pad=[.215,.338,.398,6]
  box(-.66,0,.085,1.021,.441,.019,pad,.021,steel)
  box(.5,0,.085,1.135,.441,.019,pad,.021,steel)

  layer(3)
  box(-.02,0,.103,2.261,.51,.017,copper,.048,gold)
  box(-.02,0,.118,2.27,.532,.016,graphite,.041,steel)
  for(let i=0;i<17;i++){
    const x=.017+i*.059
    box(x,0,.132,.029,.457,.012,alloy,.009,inlay)
  }
  box(-.566,0,.132,.994,.415,.012,chip,.044,steel)
  label(-.587,.016,.14,.739,.128)
  for(let i=0;i<3;i++){
    const x=.158+i*.083
    trace(x,-.218,x+.172,.218,.14,.031,amber)
  }
  for(const x of [-1.093,1.037]){
    disc(x,0,.132,.031,.012,nickel,12)
    disc(x,0,.138,.019,.004,inlay,6)
  }
}
