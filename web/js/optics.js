// Lens variation of the finishing shader. Only the still camera and selected
// cinematic shots compile the finite-aperture sampler.
export const glass=/* glsl */`
uniform float focusDistance, iris, tint;
float confusion(float distanceToLens) {
  return clamp((1.-focusDistance/max(.001,distanceToLens))*1.31,-1.,1.);
}
vec3 photograph(vec3 source,out float softenContact){
  softenContact=0.;
  if(iris<.00005)return source;
  float z=eyeDepth(vUv);
  float disc=confusion(z);
  float extent=abs(disc)*iris/texel.y;
  if(extent<.49)return source;
  softenContact=smoothstep(.51,5.8,extent);
  float weight=1.,start=noise(gl_FragCoord.xy)*6.283185307;
  vec2 stepRay=vec2(cos(start),sin(start));
  vec3 sum=source;
  for(int j=1;j<=28;j++){
    stepRay=mat2(-.7373689,.6754903,-.6754903,-.7373689)*stepRay;
    float ring=sqrt((float(j)-.625)/28.);
    vec2 uv=clamp(vUv+stepRay*ring*extent*texel,vec2(0.),vec2(1.));
    float neighbor=eyeDepth(uv);
    float other=confusion(neighbor);
    float admit=smoothstep(-.12,.07,abs(other)-ring*abs(disc));
    // An in-focus silhouette keeps an out-of-focus background behind it.
    if(disc>0. && neighbor<z)admit*=smoothstep(-.1,.17,other);
    if(disc<0. && neighbor>z)admit*=smoothstep(-.18,.33,-other);
    vec3 light=texture2D(picture,uv).rgb;
    admit*=1.+.41*smoothstep(.68,2.,max(light.r,max(light.g,light.b)));
    sum+=light*admit;
    weight+=admit;
  }
  return sum/weight;
}
`;

// Read one pixel from the depth attachment. A logarithmic two-byte encoding
// resolves the block pins at arm's length and the skyline kilometers away.
export const meter=/* glsl */`
uniform vec2 spot;
void main(){
  float d=eyeDepth(spot);
  float code=floor(clamp((log2(max(.008,d))+7.)/21.,0.,1.)*65535.+.5);
  gl_FragColor=vec4(floor(code/256.)/255.,mod(code,256.)/255.,0.,1.);
}
`;
