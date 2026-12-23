// Road-space reflections. A reflected view ray meets each span plane and
// the nearest lamp row analytically. Water breaks up the image by the depth
// of the puddle, with elongated highlights in the direction of travel.
export const rainUniforms=/* glsl */`
  uniform vec3 roadEye;
  uniform vec3 roadTruck;
  uniform vec3 roadGates;
  uniform sampler2D roadBoard;
  uniform float roadSeconds;
  float rainEdge(float d,float extent,float blur) {
    return 1.-smoothstep(extent-.7*blur,extent+blur,abs(d));
  }
`;

export const wetFilm=/* glsl */`
  if(roadWet>.005 && dist<146. && roadEye.z>.04 && roadEye.z<36.) {
    vec2 ripple=texture2D(roadGrain,p*.019+roadSeconds*vec2(.004,-.015)).rg-.5;
    vec2 ray=p-roadEye.xy;
    float path=max(.05,length(ray));
    vec2 axis=ray/path;
    vec2 across=vec2(axis.y,-axis.x);
    float broken=mix(1.,.22,puddle);
    float smear=(.54*track+.88*stone+.43*ripple.g+.51*grit)*broken;
    ray+=across*path*(.028*smear+.005*ripple.x);
    float rise=roadEye.z*max(.5,1.+.42*smear-.047*ripple.y);
    float forward=ray.y<0.?-1.:1.;
    float invS=forward/max(abs(ray.y),.023);
    float side=ray.x<0.?-1.:1.;
    float edgeAngle=1.-clamp(roadEye.z/max(.08,dist),0.,1.);
    float wetView=roadWet*(.37+.63*puddle)*(1.-smoothstep(78.,146.,dist))*
                  (1.-smoothstep(22.,36.,roadEye.z));
    float strength=wetView*(.216+.62*edgeAngle*edgeAngle);
    vec3 wetColor=outgoingLight;

    // Main tower legs and the four cross struts seen through each puddle.
    float span=forward*(forward*p.y < -640. ? -640. : 640.);
    float k=(span-p.y)*invS;
    if(k>0. && k*rise<174.) {
      float height=k*rise;
      float acrossSpan=abs(p.x+ray.x*k);
      float radius=mix(3.72,1.8,smoothstep(34.,145.,height));
      float softness=.15+abs(span-p.y)*(.025+.017*broken);
      float columns=rainEdge(acrossSpan-13.716,radius,softness);
      float strap=abs(mod(height-20.,37.)-18.5);
      float portal=rainEdge(strap,5.,softness*1.7)*rainEdge(acrossSpan,14.,softness)*
                   smoothstep(24.,34.,height);
      float iron=max(columns,portal)*(1.-smoothstep(153.,169.,height))*
                 (1.-smoothstep(155.,410.,abs(span-p.y)));
      wetColor=mix(wetColor,vec3(.129,.034,.028),.87*strength*iron);
    }

    // Dark railing with small, warm circles from the light boxes under the poles.
    float right=(side*(roadMargin+.34)-p.x)*side/max(.025,abs(ray.x));
    float railZ=p.y+ray.y*right;
    float railH=rise*right;
    float onSpan=smoothstep(-1410.,-1404.,railZ)*(1.-smoothstep(1326.,1332.,railZ));
    float rail=rainEdge(railH-1.39,.12,.25)+.5*rainEdge(railH-.31,.27,.23);
    float poleK=right+.395/max(.025,abs(ray.x));
    float poleGap=mod(p.y+ray.y*poleK,30.47619)-15.238095;
    float pole=rainEdge(poleGap*abs(axis.x),.081,.123+.048*rise*poleK)*
               (1.-smoothstep(4.7,5.81,rise*poleK));
    wetColor=mix(wetColor,vec3(.125,.043,.026),strength*onSpan*min(1.,rail+pole));
    float fixtures=mix(7.41,5.56,onSpan);
    vec2 lampHit=p+ray*(fixtures/rise);
    float row=abs(lampHit.x)-mix(8.9,8.665,onSpan);
    float dz=mod(lampHit.y,30.47619)-15.238095;
    float rowS=lampHit.y-dz;
    vec2 error=vec2(row*sign(lampHit.x),dz);
    float reach=length(lampHit-roadEye.xy);
    float width=.39+(.014+.007*broken)*reach;
    float along=1.15+min(10.,.166*reach);
    vec2 oval=vec2(dot(error,across)/width,dot(error,axis)/along);
    float pool=1.-smoothstep(0.,1.,dot(oval,oval));
    // Match the unlit bays at the plaza, Vista Point and portal signs.
    float enabled=roadLampAt(rowS)*(1.-smoothstep(75.,153.,reach));
    if(roadGates.y<.5&&roadEye.x>6.&&lampHit.x>0.&&abs(rowS-roadTruck.y)<23.)enabled=0.;
    wetColor+=vec3(.52,.299,.119)*roadLamps*enabled*wetView*pool*(.52+.48*pool);

    // The northern gantry and the much broader canopy at the toll plaza.
    float heading=p.y>300. ? 1802.-.572*forward : -1510.-4.886*forward;
    float range=heading-p.y;
    if(range*forward>0. && abs(range)<127.) {
      k=range*invS;
      float sx=p.x+ray.x*k, sy=rise*k;
      float spread=.17+.024*abs(range);
      if(heading>0.) {
        float mast=rainEdge(sx-4.55,4.07,spread)*rainEdge(sy-7.46,1.58,spread);
        float matrix=rainEdge(sx+4.575,3.64,spread)*rainEdge(sy-7.34,1.93,spread);
        wetColor=mix(wetColor,vec3(.031,.115,.097),strength*mast);
        // Use the same electronics as the live 3/4 LANES sign. The LED
        // shapes dissolve into a softer amber reflection in choppy water.
        vec2 boardUV=vec2(forward*(sx+4.575)/6.94,(sy-7.34)/3.56)+.5;
        vec3 led=textureLod(roadBoard,boardUV,clamp(3.24+1.2*broken+.036*abs(range),3.2,6.6)).rgb;
        wetColor=mix(wetColor,vec3(.024,.035,.053),.81*strength*matrix);
        wetColor+=vec3(.81,.347,.053)*matrix*wetView*roadGates.z*(.052+max(led.r-led.b,0.));
      } else if(roadGates.y>.5) {
        float canopy=rainEdge(sy-6.32,1.,spread)*rainEdge(sx,33.,spread);
        float dial=(heading+forward*4.886-p.y)*invS;
        float clock=rainEdge(length(vec2(p.x+ray.x*dial,rise*dial-9.23)),2.13,spread*1.3);
        wetColor=mix(wetColor,vec3(.339,.251,.158),.71*strength*clock);
        wetColor=mix(wetColor,vec3(.139,.041,.028),strength*canopy);
        float cap=rainEdge(sy-7.,.18,spread)*rainEdge(sx,33.,spread);
        wetColor+=cap*wetView*vec3(.071,.055,.034);
        float lane=abs(mod(sx,4.3)-2.15);
        float glow=rainEdge(lane,.46,spread)*rainEdge(sy-6.45,.45,spread*2.)*
                   smoothstep(8.,9.,abs(sx))*rainEdge(sx,30.,spread);
        bool open=forward*sx>0. && abs(sx)<(sx>0.?17.2:21.5);
        vec3 stopGlow=vec3(.268,.041,.021),goGlow=vec3(.041,.229,.11);
        wetColor+=glow*wetView*(open?goGlow:stopGlow);
        // One reversible indicator faces each approach. The back of the
        // opposite board always shows red beyond the canopy.
        bool north=forward>0.;
        float reversible=rainEdge(sx-(north?1.525:-3.55),.437,spread)*
                         rainEdge(sy-5.29,.398,spread*2.12);
        float green=north?1.-roadGates.x:roadGates.x;
        float rear=(heading+9.48*forward-p.y)*invS;
        float back=rainEdge(p.x+ray.x*rear-(north?-3.55:1.525),.422,spread*1.21)*
                   rainEdge(rise*rear-5.29,.36,spread*2.16);
        wetColor+=wetView*(reversible*mix(stopGlow,goGlow,green)+.87*back*stopGlow);
      }
    }

    // The machine has a long yellow side panel and a dark windscreen on
    // each short end. Intersect its oriented footprint before the fog pass.
    if(abs(p.y-roadTruck.y)<35.) {
      mat2 yaw=mat2(1.,roadTruck.z,-roadTruck.z,1.);
      vec2 vehicle=yaw*(p-roadTruck.xy), dir=yaw*ray;
      vec2 invDir=mix(vec2(-1.),vec2(1.),step(vec2(0.),dir))/max(abs(dir),vec2(.001));
      vec2 enter=(-vec2(1.71,7.76)-vehicle)*invDir;
      vec2 exitP=(vec2(1.71,7.76)-vehicle)*invDir;
      vec2 lo=min(enter,exitP),hi=max(enter,exitP);
      float hit=max(lo.x,lo.y),leave=min(hi.x,hi.y);
      float h=rise*hit;
      float soft=.073+.018*path;
      float edge=smoothstep(-soft,soft,(leave-hit)*path);
      float body=rainEdge(h-2.32,1.67,soft*1.52)*edge;
      float glass=smoothstep(-soft,soft,(lo.y-lo.x)*path)*rainEdge(h-2.56,.75,soft);
      vec3 yellow=mix(vec3(.64,.316,.05),vec3(.042,.057,.099),glass);
      wetColor=mix(wetColor,yellow,strength*.71*body);
    }
    outgoingLight=wetColor;
  }
`;
