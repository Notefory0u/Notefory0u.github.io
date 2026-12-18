// Bottom of the contact plate is z=0. Only the impeller spins; the bearing
// badge stays legible when the assembly is shown at full speed.
function buildCooler({ box, disc, trace, layer, rotor, quad }) {
  const { PI, sin, cos, abs, max, hypot } = Math
  const tau = 2 * PI
  const dark = [.041,.043,.049,0], rubber = [.078,.081,.09,0]
  const carbon = [.112,.119,.135,1], gunmetal = [.192,.203,.22,1]
  const steel = [.32,.34,.38,1], silver = [.61,.635,.675,1]
  const copper = [.82,.369,.135,7], brass = [.9,.56,.248,7]
  const blade = [.185,.198,.222,2], orange = [1,.455,.018,3]
  const amber = [1,.77,.31,3], diffuser = [.53,.169,.018,3]
  const unit = a => {
    const length = hypot(...a) || 1
    return a.map(x => x / length)
  }

  // Contact plate and floating mounting brackets.
  layer(0)
  rotor(0)
  box(0,0,.043,1.164,1.14,.086,copper,.095,brass)
  box(0,0,.097,1.074,1.058,.031,copper,.074)
  for (const sign of [-1,1]) {
    box(0,sign*.603,.065,1.712,.223,.076,steel,.067,silver)
    for (const x of [-.741,.741]) {
      disc(x,sign*.603,.112,.081,.028,dark,16,carbon)
      disc(x,sign*.603,.137,.057,.032,silver,12,steel)
      trace(x-.033,sign*.603-.018,x+.033,sign*.603+.018,.155,.014,dark)
    }
  }

  // Four seamless U-shaped copper tubes. Each ring is perpendicular to
  // the tangent of the bend, including at the join with the straight run.
  layer(1)
  const tubeRadius = .054, bend = .157, reach = .692
  const base = .159, tip = .665, sides = 10
  const path = [[-reach,tip,-PI/2]]
  for (const sign of [-1,1]) {
    for (let i=0; i<=5; i++) {
      const angle = sign * PI * (sign>0 ? i : 5-i) / 10
      path.push([sign*(reach-bend) + bend*sin(angle),base + bend*(1-cos(angle)),angle])
    }
  }
  path.push([reach,tip,PI/2])
  for (const y of [-.376,-.125,.125,.376]) {
    let prev
    for (const [x,z,bendAngle] of path) {
      const ring = []
      for (let i=0; i<=sides; i++) {
        const a = i*tau/sides
        const n = [-sin(bendAngle)*sin(a),cos(a),cos(bendAngle)*sin(a)]
        const p = [x+tubeRadius*n[0],y+tubeRadius*n[1],z+tubeRadius*n[2]]
        ring.push({p,n})
        if (prev && i) {
          const a0 = prev[i-1], a1 = prev[i], b0 = ring[i-1]
          quad(a0.p,a1.p,p,b0.p,copper,a0.n,a1.n,n,b0.n)
        }
      }
      prev = ring
    }
    for (const x of [-reach,reach]) {
      disc(x,y,tip,.054,.03,copper,sides,brass)
      disc(x,y,tip+.022,.036,.014,brass,sides,copper)
    }
  }

  // Thin, alternating cut fins with bright milled edges and a pair of tie bars.
  layer(2)
  for (let i=-18; i<=18; i++) {
    const x = i*.046
    if (abs(abs(x)-reach) < tubeRadius) continue
    const len = 1.674 - .07*max(0,abs(i)-15) - (i%2 ? .04 : 0)
    box(x,0,.427,.019,len,.436,gunmetal)
    box(x,0,.648,.019,len,.012,steel)
  }
  for (const s of [-1,1]) {
    box(0,s*.542,.291,1.654,.093,.079,steel)
    box(0,s*.742,.56,1.63,.085,.157,carbon)
    for (const x of [-.742,.742]) {
      disc(x,s*.742,.46,.085,.459,carbon,14,steel)
      disc(x,s*.742,.684,.044,.017,dark,12)
    }
  }

  // One continuous square-to-round shroud. The bevel follows the octagonal
  // perimeter while the recessed diffuser and its highlight remain circular.
  layer(3)
  const circle = (a,r,z) => [r*cos(a),r*sin(a),z]
  const profile = [
    [.803,.682,dark],[.803,.969,dark],[.824,.999,gunmetal],
    [.837,.999,steel],[.844,.986,diffuser],[.879,.986,orange],
    [.885,.993,amber],[.891,1.001,carbon],[.925,1.001,carbon,true],
    [.945,.979,steel,true],[.945,.707,gunmetal,true],[.923,.682,carbon,true],
    [.803,.682,dark]
  ]
  function ringPoint(a,[radius,z,,square]) {
    const c = abs(cos(a)), s = abs(sin(a))
    const r = square ? radius/max(c,s,(c+s)/1.726) : radius
    return circle(a,r,z)
  }
  for (let i=0; i<80; i++) {
    const a = i*tau/80, b = (i+1)*tau/80
    for (let j=1; j<profile.length; j++) {
      const p = profile[j-1], q = profile[j]
      quad(ringPoint(a,p),ringPoint(b,p),ringPoint(b,q),ringPoint(a,q),q[2])
    }
  }
  // Four swept braces carry the central motor and bearings.
  for (let i=0; i<4; i++) {
    const a = (i+.5)*PI/2
    const x = .742 * Math.sign(cos(a)), y = .742 * Math.sign(sin(a))
    disc(x,y,1.01,.094,.026,rubber,16,dark)
    disc(x,y,1.025,.066,.015,steel,14,gunmetal)
    disc(x,y,1.034,.036,.007,dark,6)
    const left = circle(a-.038,.817,.704), right = circle(a+.038,.817,.704)
    const heel = circle(a-.58,.169,.704), toe = circle(a-.1,.169,.704)
    quad(left,right,toe,heel,rubber)
    trace(heel[0],heel[1],left[0],left[1],.705,.008,steel)
  }
  disc(0,0,.721,.223,.062,dark,36,gunmetal)
  disc(0,0,.784,.074,.066,brass,24,steel)

  // Twisted blades with a thinner trailing edge. Smooth normals from the
  // two surface derivatives keep the reflections continuous as the fan turns.
  layer(4)
  rotor(1)
  const delta = .0001
  const derivative = (b,a) => b.map((v,i) => (v-a[i])/delta)
  for (let bladeIndex=0; bladeIndex<9; bladeIndex++) {
    function foil(u,v) {
      const radius = .203+.566*u+.012*sin(PI*v)
      const a = bladeIndex*tau/9 + .09*u - .651*u*u + (.878-.289*u)*v
      const z = .861+.148*(v-.5)*(.56+.44*u)+.033*sin(PI*v)+.015*sin(PI*u)
      return circle(a,radius,z)
    }
    let prev
    for (let j=0; j<=12; j++) {
      const row = [], u = j/12
      for (let k=0; k<=5; k++) {
        const v = k/5
        const p = foil(u,v)
        const [x,y,z] = derivative(foil(u+delta,v),p)
        const [a,b,c] = derivative(foil(u,v+delta),p)
        const n = unit([y*c-z*b,z*a-x*c,x*b-y*a])
        row.push({p,n})
        if (j && k) {
          const l = prev[k-1], r = row[k-1], t = prev[k]
          quad(l.p,r.p,p,t.p,blade,l.n,r.n,n,t.n)
        }
      }
      if (j) {
        const p = prev[0].p, q = row[0].p
        quad(p,q,[q[0],q[1],q[2]-.014],[p[0],p[1],p[2]-.014],steel)
      }
      prev = row
    }
  }
  disc(0,0,.875,.231,.213,gunmetal,56,carbon)
  rotor(0)
  disc(0,0,.987,.217,.022,steel,56,gunmetal)
  disc(0,0,1.001,.191,.011,orange,56,diffuser)
  disc(0,0,1.015,.181,.019,carbon,56,dark)
  disc(0,0,1.028,.158,.014,rubber,56,gunmetal)
  for (const x of [-.064,0,.064]) trace(x-.024,-.077,x+.024,.077,1.037,.039,orange)
}
