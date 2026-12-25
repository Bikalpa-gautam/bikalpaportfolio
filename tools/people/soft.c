// small software rasteriser: triangle id and barycentrics per pixel (x right, y down, smaller z in front)
#include <math.h>
#include <stdlib.h>
#include <string.h>
#define MIN(a,b) ((a)<(b)?(a):(b))
#define MAX(a,b) ((a)>(b)?(a):(b))
void raster(const float*p,int nt,const int*t,int W,int H,int*id,float*bc,float*zb){
  for(int i=0;i<W*H;i++){if(id)id[i]=-1;zb[i]=1e30f;}
  for(int k=0;k<nt;k++){const float*a=p+3*t[3*k],*b=p+3*t[3*k+1],*c=p+3*t[3*k+2];
    float ar=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(fabsf(ar)<1e-12f)continue;float ia=1/ar;
    int x0=MAX(0,(int)floorf(MIN(a[0],MIN(b[0],c[0]))-.5f)),x1=MIN(W-1,(int)ceilf(MAX(a[0],MAX(b[0],c[0])))),y0=MAX(0,(int)floorf(MIN(a[1],MIN(b[1],c[1]))-.5f)),y1=MIN(H-1,(int)ceilf(MAX(a[1],MAX(b[1],c[1]))));
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float px=x+.5f,py=y+.5f;
      float w1=((px-a[0])*(c[1]-a[1])-(py-a[1])*(c[0]-a[0]))*ia,w2=((b[0]-a[0])*(py-a[1])-(b[1]-a[1])*(px-a[0]))*ia,w0=1-w1-w2;
      if(w0<-1e-5f||w1<-1e-5f||w2<-1e-5f)continue;float z=a[2]*w0+b[2]*w1+c[2]*w2;int i=y*W+x;if(z<zb[i]){zb[i]=z;if(id){id[i]=k;bc[3*i]=w0;bc[3*i+1]=w1;bc[3*i+2]=w2;}}}}}
// openness of the sky for points with normals: nd directions, each a depth picture of S x S
void ao(const float*v,int nv,int nt,const int*t,const float*p,const float*n,int np,const float*dirs,int nd,int S,float bias,float*out,float*wsum){
  float*q=malloc(sizeof(float)*3*nv),*zb=malloc(sizeof(float)*S*S);float mn[3]={1e9,1e9,1e9},mx[3]={-1e9,-1e9,-1e9};
  for(int i=0;i<nv;i++)for(int k=0;k<3;k++){mn[k]=MIN(mn[k],v[3*i+k]);mx[k]=MAX(mx[k],v[3*i+k]);}
  float c[3]={(mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2},r=0;for(int k=0;k<3;k++)r+=(mx[k]-mn[k])*(mx[k]-mn[k])/4;r=sqrtf(r);
  for(int d=0;d<nd;d++){const float*D=dirs+4*d;float up[3]={fabsf(D[1])>.9f?1:0,fabsf(D[1])>.9f?0:1,0},X[3],Y[3];
    X[0]=up[1]*D[2]-up[2]*D[1];X[1]=up[2]*D[0]-up[0]*D[2];X[2]=up[0]*D[1]-up[1]*D[0];float l=1/sqrtf(X[0]*X[0]+X[1]*X[1]+X[2]*X[2]);for(int k=0;k<3;k++)X[k]*=l;
    Y[0]=D[1]*X[2]-D[2]*X[1];Y[1]=D[2]*X[0]-D[0]*X[2];Y[2]=D[0]*X[1]-D[1]*X[0];float s=S*.5f/r;
    for(int i=0;i<nv;i++){float a[3]={v[3*i]-c[0],v[3*i+1]-c[1],v[3*i+2]-c[2]};q[3*i]=(a[0]*X[0]+a[1]*X[1]+a[2]*X[2])*s+S*.5f;q[3*i+1]=(a[0]*Y[0]+a[1]*Y[1]+a[2]*Y[2])*s+S*.5f;q[3*i+2]=-(a[0]*D[0]+a[1]*D[1]+a[2]*D[2]);}
    raster(q,nt,t,S,S,0,0,zb);
    for(int i=0;i<np;i++){float nd_=n[3*i]*D[0]+n[3*i+1]*D[1]+n[3*i+2]*D[2];if(nd_<=0.02f)continue;float a[3]={p[3*i]+n[3*i]*bias-c[0],p[3*i+1]+n[3*i+1]*bias-c[1],p[3*i+2]+n[3*i+2]*bias-c[2]};
      int x=(int)((a[0]*X[0]+a[1]*X[1]+a[2]*X[2])*s+S*.5f),y=(int)((a[0]*Y[0]+a[1]*Y[1]+a[2]*Y[2])*s+S*.5f);float z=-(a[0]*D[0]+a[1]*D[1]+a[2]*D[2]);float w=nd_*D[3];wsum[i]+=w;if(x<0||y<0||x>=S||y>=S||z<zb[y*S+x]+bias)out[i]+=w;}}
  free(q);free(zb);}
