// gcc -O3 -march=native -ffast-math -shared -fPIC syn.c -o syn.so -lm
#include <math.h>
#include <stdlib.h>
#define SR 44100.0
#define TAU 6.283185307179586
static unsigned rs=22222;static inline float rnd(){rs=rs*1664525u+1013904223u;return (int)rs*(1.0f/2147483648.0f);}
static inline float blep(float t,float dt){if(t<dt){t/=dt;return t+t-t*t-1;}if(t>1-dt){t=(t-1)/dt;return t*t+t+t+1;}return 0;}
typedef struct{float a,b;}S;
static inline float svf(S*s,float x,float g,float k,int mode){float a1=1/(1+g*(g+k)),a2=g*a1,a3=g*a2,v3=x-s->b,v1=a1*s->a+a2*v3,v2=s->b+a2*s->a+a3*v3;s->a=2*v1-s->a;s->b=2*v2-s->b;return mode==0?v2:mode==1?v1:x-k*v1-v2;}
static inline float env(double t,double dur,float A,float D,float Su,float Re){float e;if(t<A)e=t/A;else e=Su+(1-Su)*expf(-(t-A)/D);if(t>dur){float e1=dur<A?dur/A:Su+(1-Su)*expf(-(dur-A)/D);e=e1*expf(-(t-dur)/Re*4.6f);}return e;}
// p: 0 voices 1 detune(cents) 2 square 3 sub 4 noise 5 cutoff 6 envOct 7 envDecay 8 reso 9 A 10 D 11 S 12 R 13 gain 14 pan 15 vibCents 16 vibHz 17 glideFrom 18 glideTime 19 drive 20 spread 21 attackFilter 22 pwm
void synth(float*L,float*R,int N,double t0,double dur,double f,const float*p){
  int n0=t0*SR,len=(dur+p[12]*1.1+.01)*SR,V=p[0];if(V>9)V=9;double ph[9];float dt[9],pl[9],pr[9];S s1={0,0},s2={0,0},s3={0,0},s4={0,0};
  for(int v=0;v<V;v++){ph[v]=(rnd()+1)*.5;float x=V>1?(2.f*v/(V-1)-1):0;dt[v]=powf(2,x*p[1]/1200);float q=x*p[20]*((v&1)?1:-1);pl[v]=sqrtf(.5f*(1-q));pr[v]=sqrtf(.5f*(1+q));}
  double sub=0;float pL=cosf((p[14]+1)*.7854f)*1.414f,pR=sinf((p[14]+1)*.7854f)*1.414f,nv=1/sqrtf(V);
  for(int i=0;i<len;i++){int k=n0+i;if(k<0)continue;if(k>=N)break;double t=i/SR;float e=env(t,dur,p[9],p[10],p[11],p[12]);
    double fr=f;if(p[17]>0&&t<p[18])fr=p[17]*pow(f/p[17],t/p[18]);if(p[15]>0)fr*=pow(2,p[15]/1200*sin(TAU*p[16]*t)*fmin(1,t/.35));
    float a=0,b=0;for(int v=0;v<V;v++){double d=fr*dt[v]/SR;ph[v]+=d;if(ph[v]>=1)ph[v]-=1;float x=(2*ph[v]-1-blep(ph[v],d));if(p[2]>0){double w=.5+p[22]*sin(TAU*.7*t+v);double q=ph[v]+w;if(q>=1)q-=1;float y=x-(2*q-1-blep(q,d));x=x*(1-p[2])+y*p[2]*.8f;}a+=x*pl[v];b+=x*pr[v];}
    a*=nv;b*=nv;if(p[3]>0){sub+=fr*.5/SR;if(sub>1)sub-=1;float y=sinf(TAU*sub)*p[3];a+=y;b+=y;}if(p[4]>0){a+=rnd()*p[4];b+=rnd()*p[4];}
    float fe=(p[21]>0&&t<p[21]?t/p[21]:expf(-(t-p[21])/p[7]));float c=p[5]*powf(2,p[6]*fe);if(c>17000)c=17000;float g=tanf(3.14159f*c/SR),kq=2-1.9f*p[8];
    a=svf(&s2,svf(&s1,a,g,1.4f,0),g,kq,0);b=svf(&s4,svf(&s3,b,g,1.4f,0),g,kq,0);
    if(p[19]>0){a=tanhf(a*(1+p[19]*4))/(1+p[19]*.9f);b=tanhf(b*(1+p[19]*4))/(1+p[19]*.9f);}
    L[k]+=a*e*p[13]*pL;R[k]+=b*e*p[13]*pR;}}
// p: 0 ratio 1 index 2 idxDecay 3 A 4 D 5 S 6 R 7 gain 8 pan 9 ratio2 10 idx2 11 idx2Decay 12 trem 13 idxSustain
void fm(float*L,float*R,int N,double t0,double dur,double f,const float*p){int n0=t0*SR,len=(dur+p[6]*1.1+.01)*SR;double c=0,m=0,m2=0;float pL=cosf((p[8]+1)*.7854f)*1.414f,pR=sinf((p[8]+1)*.7854f)*1.414f;
  for(int i=0;i<len;i++){int k=n0+i;if(k<0)continue;if(k>=N)break;double t=i/SR;float e=env(t,dur,p[3],p[4],p[5],p[6]);c+=f/SR;m+=f*p[0]/SR;m2+=f*p[9]/SR;float I=p[1]*(p[13]+(1-p[13])*expf(-t/p[2])),J=p[10]*expf(-t/fmaxf(p[11],.001f));
    float x=sin(TAU*c+I*sin(TAU*m)+J*sin(TAU*m2))*e*p[7];float tr=p[12]*sin(TAU*4.6*t);L[k]+=x*pL*(1+tr);R[k]+=x*pR*(1-tr);}}
// p: 0 f0 1 f1 2 pitchDecay 3 ampDecay 4 click 5 drive 6 gain 7 hold
void kick(float*L,float*R,int N,double t0,const float*p){int n0=t0*SR,len=(p[3]*6+p[7])*SR;double ph=0;for(int i=0;i<len;i++){int k=n0+i;if(k<0)continue;if(k>=N)break;double t=i/SR;double f=p[1]+(p[0]-p[1])*exp(-t/p[2]);ph+=f/SR;float e=t<p[7]?1:expf(-(t-p[7])/p[3]);float x=sin(TAU*ph)*e+rnd()*p[4]*expf(-t/.0025);x=tanhf(x*(1+p[5]*5))/tanhf(1+p[5]*5);x*=p[6]*fminf(1,i/20.f);L[k]+=x;R[k]+=x;}}
// p: 0 freq 1 q 2 mode(0 lp,1 bp,2 hp) 3 A 4 D 5 gain 6 pan 7 sweepTo 8 sweepTime 9 width
void nois(float*L,float*R,int N,double t0,const float*p){int n0=t0*SR,len=(p[3]+p[4]*7)*SR;S a={0,0},b={0,0},a2={0,0},b2={0,0};float pL=cosf((p[6]+1)*.7854f)*1.414f,pR=sinf((p[6]+1)*.7854f)*1.414f;for(int i=0;i<len;i++){int k=n0+i;if(k<0)continue;if(k>=N)break;double t=i/SR;float e=t<p[3]?t/p[3]:expf(-(t-p[3])/p[4]);float f=p[0];if(p[7]>0)f=p[0]*powf(p[7]/p[0],fmin(1,t/p[8]));float g=tanf(3.14159f*fminf(f,18000)/SR),q=1/p[1];float n=rnd(),m=n*(1-p[9])+rnd()*p[9];float x=svf(&a,n,g,q,p[2]),y=svf(&b,m,g,q,p[2]);if(p[2]==2){x=svf(&a2,x,g,q,2);y=svf(&b2,y,g,q,2);}L[k]+=x*e*p[5]*pL;R[k]+=y*e*p[5]*pR;}}
// sampler: src mono, step = playback ratio; p: 0 A 1 R 2 gain 3 pan 4 cutoff 5 bendFrom(semis) 6 bendTime 7 vib 8 loopStart(s) 9 loopEnd(s)
void samp(float*L,float*R,int N,double t0,double dur,const float*s,int M,double step,const float*p){int n0=t0*SR,len=(dur+p[1])*SR;double x=0;S a={0,0};float pL=cosf((p[3]+1)*.7854f)*1.414f,pR=sinf((p[3]+1)*.7854f)*1.414f,g=tanf(3.14159f*fminf(p[4],18000)/SR);
  for(int i=0;i<len;i++){int k=n0+i;double t=i/SR;int j=x;if(j+1>=M)break;float fr=x-j,y=s[j]*(1-fr)+s[j+1]*fr;double st=step;if(p[5]!=0&&t<p[6])st*=pow(2,p[5]/12*(1-t/p[6]));if(p[7]>0)st*=pow(2,p[7]/1200*sin(TAU*5.4*t)*fmin(1,fmax(0,(t-.18)/.3)));x+=st;if(p[9]>0&&x>p[9]*SR)x-=(p[9]-p[8])*SR;if(k<0)continue;if(k>=N)break;float e=t<p[0]?t/p[0]:1;if(t>dur)e*=1-(t-dur)/p[1];y=svf(&a,y,g,1.41f,0)*e*p[2];L[k]+=y*pL;R[k]+=y*pR;}}
void lim(float*L,float*R,int N,float ceil,float rel){int la=220;float g=1;float*q=(float*)malloc(sizeof(float)*N);for(int i=0;i<N;i++){float m=fmaxf(fabsf(L[i]),fabsf(R[i]));q[i]=m>ceil?ceil/m:1;}
  // look-ahead minimum, then smooth
  float*w=(float*)malloc(sizeof(float)*N);for(int i=N-1;i>=0;i--){float a=q[i];if(i+1<N){float d=w[i+1]+1.f/la;if(d<a)a=d;}w[i]=a;}for(int i=0;i<N;i++){g=w[i]<g?w[i]:g+(w[i]-g)*rel;L[i]*=g;R[i]*=g;}free(q);free(w);}
void filt(float*x,int N,float f,float q,int mode){S a={0,0};float g=tanf(3.14159f*f/SR);for(int i=0;i<N;i++)x[i]=svf(&a,x[i],g,1/q,mode);}
// slow filter sweep over the whole track: cutoff per block of 64
void sweep(float*x,int N,const float*fc,int mode){S a={0,0},b={0,0};for(int i=0;i<N;i++){float g=tanf(3.14159f*fminf(fc[i/64],18000)/SR);x[i]=svf(&b,svf(&a,x[i],g,1.41f,mode),g,1.41f,mode);}}
