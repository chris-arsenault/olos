import { value } from '../score';
import type { Passage } from '../../core/programme';
import type { ParameterBinding } from '../../core/bindings';
import { character, defineShaderPlugin } from '../define';

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform vec2 uResolution;
uniform sampler2D uSource;
uniform float uReducedMotion;
uniform float uPhase;
uniform float uTravel;
uniform float uTurn;
uniform float uTwist;
uniform float uView;
uniform float uFold;
uniform float uHue;
uniform float uPower;
uniform float uFlare;
uniform float uPush;
uniform float uSplit;

mat2 rot(float a){
    float c=cos(a),s=sin(a);
    return mat2(c,s,-s,c);
}
vec3 glass(float h){
    vec3 c=.5+.5*cos(6.283185*(h+vec3(0.,.667,.333)));
    return c*c;
}
float line(float d, float k){
    return 1./(1.+k*k*d*d);
}

// Fold into the fundamental region of a cube. The largest coordinate
// is the distance along the normal of the closest face from inside.
vec3 chamber(vec3 p){
    p=abs(p);
    if(p.x<p.y)p.xy=p.yx;
    if(p.x<p.z)p.xz=p.zx;
    if(p.y<p.z)p.yz=p.zy;
    return p;
}

mat2 xy, yz, xz;
float scale, offset;
vec3 domain(vec3 p){
    p=chamber(p);
    vec3 n=vec3(-1.,1.,1.)*.57735027;
    p-=2.*max(dot(p,n)-offset,0.)*n;
    return chamber(p);
}

// Menger sponge with a moving local frame. Translate to a child before
// rotating. Reflected siblings inherit opposite handedness, and the inner
// copies tumble about an additional axis without turning the parent.
vec3 child(vec3 p,int depth){
    p=p*scale-vec3(scale-1.,scale-1.,0.);
    p.z=1.-abs(p.z-1.);
    if(depth>0)p.xz=xz*p.xz;
    p.xy=xy*p.xy;
    p.yz=yz*p.yz;
    return chamber(p);
}

const int LEVELS=3;
float distanceToVault(vec3 p){
    p=domain(p);
    float size=1.;
    for(int i=0;i<LEVELS;i++){
        p=child(p,i);
        size*=scale;
    }
    return (p.x-1.)/size;
}

// Follow the same orbit at the surface. Each ancestor contributes its
// own leading and coloured bevels in its local coordinate system.
vec3 enamel(vec3 surface,float h,float travel){
    float chord=abs(surface.y-surface.z);
    // Tie the palette to position within a cell. Adjacent faces keep
    // different hues even when the track holds a single chord.
    float localHue=h+.37*sin(10.*surface.x+13.*chord+travel)+.49*surface.z;
    vec3 p=surface;
    vec3 col=vec3(0.);
    float spread=.24+.09*sin(travel)*sin(travel);
    vec3 dispersion=vec3(-1.,0.,1.)*(.006+.014*uSplit);
    for(int i=0;i<=LEVELS;i++){
        float k=float(i);
        float rim=min(abs(p.y-.26),abs(p.z-.3));
        float edge=abs(p.x-p.y);
        float phase=localHue+.38*k+spread*sin(9.*p.x+5.*p.z+k+travel);
        vec3 hue=glass(phase);
        float stripe=.5+.5*cos(167.*abs(rim-.11));
        float high=line(edge,125.)+line(rim,103.);
        vec3 metal=vec3(.065,.06,.075)+hue*.62;
        vec3 fine=glass(phase+.45*sin(25.*edge-2.*k))*(.17+line(rim-.09,110.));
        col+=(metal*(.06+.87*stripe*stripe+line(edge,25.))+fine*stripe+high*(hue+vec3(.21,.16,.11)))*pow(.68,k);
        float lip=abs(p.y-.23)-.06;
        vec3 prism=lip+dispersion;
        col+=(hue*line(lip,44.)*1.7+.62/(1.+prism*prism*14400.))*pow(.62,k);
        if(i<LEVELS)p=child(p,i);
    }
    vec2 uv=fract(.5+.48*p.yz);
    vec3 inlay=texelFetch(uSource,ivec2(uv*vec2(textureSize(uSource,0))),0).rgb;
    float seam=surface.x-.585;
    vec3 rail=seam-dispersion;
    col+=glass(localHue-.23)*line(chord-.096,68.)*2.8;
    col+=2.1/(1.+rail*rail*17550.)+glass(localHue+.38)*(line(seam,37.)*2.4+1.8*line(seam+.066,149.));
    col+=glass(localHue+.14)*line(chord-.061,127.)*2.2;
    col*=.28+.47*line(seam,21.)+.31*line(chord,7.);
    float fluting=abs(surface.y-.215)+.33*abs(surface.x-.62);
    float gold=.5+.5*cos(305.*fluting);
    col*=.56+.69*gold;
    col+=glass(localHue+sin(31.*fluting)*.4)*(.26+1.24*line(fluting-.18,113.))*gold*gold;
    col+=vec3(.5,.48,.44)*line(abs(chord-.093)-.017,240.);
    col+=inlay*(.14+.74*line(chord-.09,26.));
    // Remove the white shared by overlapping filaments before lighting the edges.
    float white=min(col.r,min(col.g,col.b));
    vec3 pigment=.30+glass(localHue)*1.12;
    vec3 highlights=glass(localHue+.52)*(line(chord-.082,175.)+line(fluting-.09,98.));
    vec3 glints=glass(localHue+.43+fluting)*(.12+1.13*line(fluting-.17,62.));
    return (col-.71*white)*pigment+glints*gold+highlights+vec3(.8,.6,.32)*line(seam,212.);
}

void main(){
    float motion=1.-uReducedMotion;
    float travel=uTravel*motion;
    float turn=uTurn*motion;
    float twist=uTwist*motion;
    offset=.039+.036*sin(travel+.43)+.013*uPush*motion;
    scale=2.52+.085*sin(turn+.71)+.065*uFold*motion;
    xy=rot(.17*sin(travel+.52));
    yz=rot(.175*sin(turn-.64));
    xz=rot(twist+.12);

    // Look out from the central cavity along a body diagonal. Widen
    // stereographically as the view moves towards an edge.
    float view=uView*motion;
    float tilt=sin(view);
    float wide=tilt*tilt*tilt*tilt;
    vec2 uv=(vUv-.5)*uResolution/min(uResolution.x,uResolution.y);
    // The short edge spans 4*atan(factor/2), about 139 to 189 degrees.
    vec2 q=uv*(1.39+.78*wide);
    vec3 ray=vec3(2.*q,1.-dot(q,q))/(1.+dot(q,q));
    ray.xy=rot(1.64*wide*sin(1.29*view))*ray.xy;
    ray.yz=rot(-.61548+.49*wide)*ray.yz;
    ray.xz=rot(.7854+.15*sin(.75*view)*tilt)*ray.xz;
    vec3 eye=vec3(.02+.03*cos(view*1.29));

    float depth=.02;
    float steps=0.;
    float pixel=1./min(uResolution.x,uResolution.y);
    for(int i=0;i<40;i++){
        float gap=distanceToVault(eye+ray*depth);
        if(gap<.48*pixel*depth||depth>2.3)break;
        depth+=gap;
        steps+=1.;
    }
    if(depth>2.3){
        fragColor=vec4(.002,.002,.004,1.);
        return;
    }
    float dye=sin(.86*travel);
    vec3 col=enamel(domain(eye+ray*depth),uHue+.66*dye*dye+.04*sin(uPhase),travel);
    float light=.018+.92*uPower+.37*uFlare;
    fragColor=vec4(col*light*exp(-.045*steps),1.);
}`;

export function vaultBindings(passage: Passage): ParameterBinding[] {
    const answer = passage === 'answer';
    return [
        { ...value('travel', 'bass', 0, answer ? 1.17 : 0.94), mode: 'rate' },
        { ...value('turn', 'mid', 0, answer ? 1.54 : 1.21), mode: 'rate' },
        { ...value('twist', 'highMid', 0, answer ? -1.08 : 0.83), mode: 'rate' },
        { ...value('view', 'lowMid', 0, answer ? 0.68 : 0.44), mode: 'rate' },
        value('fold', 'unfold', answer ? 0.24 : 0, answer ? 0.59 : 0.28),
        value('hue', 'accent', -0.47, 0.49, 0.26),
        value('power', 'rms', 0, 1, 0.17, 0.37),
        value('flare', 'strike', 0, 1),
        value('push', 'thump', 0, 1),
        value('split', 'trebleExcite', 0.2, 1, 0.03, 0.22),
    ];
}

export function createPrismaticVault() {
    return defineShaderPlugin({
        id: 'PrismaticVault', category: 'transformer', capabilities: ['perspective'],
        inputs: [{ name: 'source', type: 'color-texture', required: true }],
        outputs: [{ name: 'color', type: 'color-texture' }],
        activationWeight: 0, fragment: FRAGMENT, gpuCost: 2,
        character: character({ geometricOrder: 0.97, motionEnergy: 0.76 }),
        bindings: vaultBindings('opening'),
        parameters: { travel: 0, turn: 0, twist: 0, view: 0, fold: 0, hue: 0, power: 0.6, flare: 0, push: 0, split: 0.3 },
    });
}
