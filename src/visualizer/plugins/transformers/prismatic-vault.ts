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
uniform float uFold;
uniform float uHue;
uniform float uPower;
uniform float uFlare;
uniform float uPush;
uniform float uSplit;

const float TAU = 6.2831853;
mat2 rotate(float a) {
    float c=cos(a), s=sin(a);
    return mat2(c,s,-s,c);
}
vec3 glass(float hue) {
    vec3 c=.5+.5*cos(TAU*(hue+vec3(0.,.667,.333)));
    return c*c*c;
}
float ridge(float d, float sharpness) {
    return 1./(1.+d*d*sharpness*sharpness);
}

void main(){
    float motion=1.-uReducedMotion;
    float travel=uTravel*motion;
    float bend=uFold*motion;
    vec2 p=(vUv-.5)*uResolution/min(uResolution.x,uResolution.y);
    // Swing a second mirror through the foreground as the tunnel rolls.
    // Its reflected vanishing point comes into view, then rejoins the first.
    float swing=max(0.,bend-.14)*(.64+.36*sin(1.9*travel));
    p=rotate(uTurn*motion)*p;
    p.y=abs(p.y+.97-1.78*swing)-.97+1.46*swing;
    float r=length(p);
    p=rotate(bend*r*r)*p;
    // Reflect the three walls into one half-wall. The perpendicular distance
    // to it sets depth, so a cross-section has straight sides all the way out.
    p.x=abs(p.x);
    vec2 n=vec2(.5,.8660254);
    p-=2.*max(dot(n,p),0.)*n;
    float radius=max(.0001,-p.y);
    float side=abs(p.x)/radius;
    float z=log2(radius/.165)-travel-.09*uPush*motion;
    float seam=abs(fract(.5*z+.5)-.5)*2.;
    float arch=sin(3.141593*z);
    // Fold the ribs back on themselves as each lintel passes.
    float joint=abs(seam-.36);
    float facet=abs(side-.86-.27*bend*arch-.24*joint+.09*abs(joint-.21));
    float beam=seam+.045*bend*facet+.045*max(.35-facet,0.);
    float inset=max(facet-.29,abs(seam-.66)-.18);
    float bevel=abs(inset)-.053;

    // Project the reflected plate into each bay. Repeated bevels cut the
    // surface into long flutes, stepped recesses and inset glass panels.
    vec2 q=vec2(facet,abs(seam-.52));
    q.y+=bend*.09*sin(9.*q.x+travel);
    vec2 uv=fract(.5+q*vec2(1.15,1.8));
    vec3 jewel=texelFetch(uSource,ivec2(uv*vec2(textureSize(uSource,0))),0).rgb;

    float hue=uHue+.055*sin(uPhase+travel+z*1.5)+.29*sin(1.7*travel)*abs(sin(travel));
    hue+=swing*(.68*sin(4.*side+travel)+.51*arch);
    float fire=.5+.5*cos(uPhase+.85*travel+z*2.22);
    vec3 base=glass(hue);
    vec3 metal=.08+base;
    vec3 relief=vec3(0.);
    float scale=1.;
    for(int i=0;i<4;i++){
        q=abs(q-vec2(.32,.17));
        if(q.y>q.x) q=q.yx;
        float d=min(q.y,abs(q.x-.28));
        float glint=ridge(d,64.);
        relief+=scale*(metal*(.09+.82*glint)+glass(hue+.16*float(i))*.33*ridge(d-.025,69.));
        q*=1.67;
        scale*=.73;
    }
    float flute=facet+.18*abs(arch)+.19*abs(seam-.61);
    float grooves=cos(73.*flute+2.*sin(21.*flute));
    float rails=ridge(abs(flute-.39)-.055,81.)+.48*ridge(flute-.11,86.);
    vec3 pigment=glass(hue+.34*sin(22.*flute+travel));
    vec3 walls=relief*(.39+.23*grooves)+pigment*(.09+.084*grooves+rails);
    walls+=jewel*(.24+1.4*ridge(inset,19.));
    walls+=glass(hue+.37)*ridge(bevel,97.)+metal*ridge(inset,63.);
    walls+=vec3(.17,.14,.13)*ridge(abs(bevel)-.034,85.);
    walls*=clamp(11.*inset+1.35,.015,1.);

    // Neighbouring wavelengths leave each bevel at different angles.
    vec3 edge=beam+vec3(-1.,0.,1.)*(.019+.036*uSplit);
    vec3 spectrum=1./(1.+edge*edge*2700.);
    float trim=ridge(beam-.13,67.)+.56*ridge(beam-.22,90.);
    float rib=facet-.62+.26*abs(joint-.21);
    float crossbar=(ridge(rib,59.)+ridge(rib-.07,74.))*ridge(beam,3.5);
    vec3 neon=base*(1.22*ridge(beam,10.)+trim)+glass(hue+.11)*crossbar;
    neon+=spectrum*(.48+base*1.24)+vec3(1.,.74,.31)*crossbar*ridge(beam,10.)*3.;
    float lamp=.021+1.4*uPower*uPower+.53*uFlare;
    float falloff=1./(1.+3.6*r*r);
    vec3 light=(walls+neon*(.86+1.28*fire))*lamp*falloff;
    // Limit subpixel repeats near the vanishing point with a faceted cap.
    float cap=max(radius,.91*abs(p.x));
    light*=clamp((cap-.019)*13.,0.,1.);
    float star=cap+.004*cos(9.*atan(p.x,max(radius,.0001))+travel);
    light+=glass(hue+.43)*(ridge(star-.021,370.)*.37+ridge(cap,130.));
    light+=base*ridge(cap-.043,260.)*(.21+lamp);
    fragColor=vec4(light,1.);
}`;

export function vaultBindings(passage: Passage): ParameterBinding[] {
    const answer = passage === 'answer';
    return [
        { ...value('travel', 'bass', 0, answer ? 0.87 : 0.52), mode: 'rate' },
        { ...value('turn', 'mid', 0, answer ? 1.34 : 0.125), mode: 'rate' },
        value('fold', 'unfold', answer ? 0.24 : 0, answer ? 0.59 : 0.28),
        value('hue', 'accent', -0.47, 0.49, 0.26),
        value('power', 'rms', 0, 1, 0.09, 0.26),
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
        activationWeight: 0, fragment: FRAGMENT,
        character: character({ geometricOrder: 0.97, motionEnergy: 0.76 }),
        bindings: vaultBindings('opening'),
        parameters: { travel: 0, turn: 0, fold: 0, hue: 0, power: 0.6, flare: 0, push: 0, split: 0.3 },
    });
}
