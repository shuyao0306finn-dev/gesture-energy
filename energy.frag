uniform vec4 uControl; // mirrored x, bottom-up y, pinch, openness
uniform vec4 uMotion;  // elapsed time, tracking, release pulse, unused
layout(location=0) out vec4 fragColor;
const float TAU = 6.28318530718;
float hash(float n) { return fract(sin(n*127.1+311.7)*43758.5453); }
float segment(vec2 p, vec2 a, vec2 b) {
    vec2 v=b-a; return length(p-a-v*clamp(dot(p-a,v)/max(dot(v,v),0.00001),0.,1.));
}
void main() {
    vec2 uv=vUV.st;
    vec2 aspect=vec2(1.6,1.);
    vec2 p=(uv-.5)*aspect;
    float t=uMotion.x;
    float pinch=uControl.z, spread=uControl.w;
    vec2 center=(uControl.xy-.5)*aspect*.88;
    vec2 q=p-center;
    float radius=mix(.32,.095,pinch)+.10*spread;
    vec3 cyan=vec3(.055,.76,1.);
    vec3 purple=vec3(.70,.12,1.);
    vec3 col=vec3(.004,.008,.023);
    col+=vec3(.007,.018,.045)*exp(-length(q)*2.0);
    // Fine atmospheric grid, strongest near the field.
    vec2 grid=abs(fract((p+vec2(t*.006,0.))*18.)-.5);
    float gr=1.-smoothstep(.005,.025,min(grid.x,grid.y));
    col+=cyan*gr*.018*exp(-length(q)*1.7);
    float r=length(q);
    float a=atan(q.y,q.x);
    // Two broken orbital rings and a pulsing release shockwave.
    float ring=exp(-abs(r-radius)*210.)*(.38+.62*pow(.5+.5*sin(a*3.+t*.9),4.));
    float ring2=exp(-abs(r-radius*1.22)*180.)*pow(.5+.5*cos(a*5.-t*.5),10.);
    col+=cyan*ring*.48+purple*ring2*.25;
    float shockRadius=(1.-uMotion.z)*.75+.06;
    col+=mix(cyan,purple,.5)*exp(-abs(r-shockRadius)*100.)*uMotion.z*.8;
    // Analytical particles, with short luminous trails and soft bloom.
    for(int i=0;i<112;i++) {
        float fi=float(i), h=hash(fi), h2=hash(fi+17.);
        float speed=(.16+h*.38)*mix(1.,2.8,pinch);
        float theta=fi*2.39996323+t*speed;
        float band=.24+.76*sqrt(h2);
        float rad=radius*band*(1.+.12*sin(t*.7+fi));
        rad+=uMotion.z*.22*h;
        vec2 pos=vec2(cos(theta),sin(theta)) *rad;
        pos.y*=.64+.25*sin(fi*.7+t*.12);
        pos+=vec2(sin(t*.6+fi),cos(t*.45+fi*1.3))*.035*(1.-pinch);
        vec2 prev=pos-vec2(-sin(theta),cos(theta))*(.008+.014*h);
        float d=segment(q,prev,pos);
        float core=exp(-d*d/(.0000035+.000003*h));
        float glow=.000022/(d*d+.00008);
        vec3 c=mix(cyan,purple,h);
        col+=c*(core*.72+glow*.045)*(0.55+.45*sin(fi+t)*sin(fi+t));
    }
    float nucleus=exp(-r*r/(.0009+.0015*(1.-pinch)));
    col+=mix(cyan,vec3(1.,.78,1.),pinch)*nucleus*(.12+pinch*.9);
    // Quiet background stars, independent of hand input.
    vec2 cell=floor(uv*vec2(90.,56.));
    float rnd=hash(dot(cell,vec2(17.,93.)));
    vec2 local=fract(uv*vec2(90.,56.))-.5;
    col+=vec3(.35,.5,.8)*step(.992,rnd)*exp(-dot(local,local)*180.)*(.3+.2*sin(t+rnd*60.));
    col*=1.-smoothstep(.20,1.15,length((uv-.5)*vec2(1.,.8)));
    col=1.-exp(-col*1.45);
    fragColor=TDOutputSwizzle(vec4(col,1.));
}
