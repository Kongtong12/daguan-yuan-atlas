// Four-second portrait cinematograph. Reconstruct camera-space geometry from
// monocular inverse depth. Rigid portrait plane at head height, expanding ribs
// below the clavicles, soft reflected light and a small breeze at the hair tips.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
using namespace std;
constexpr int U=192,V=240;
constexpr float tau=6.28318530718f;
float ramp(float x) { x=clamp(x,0.f,1.f); return x*x*(3-2*x); }
struct Vertex { float x,y,z,s,t,glow; };
int W,H;
vector<unsigned char> tex,frame;
vector<float> depth;
float values[V][U];
Vertex grid[V][U];
void raster(Vertex a,Vertex b,Vertex c) {
    int x0=max(0,(int)ceil(min({a.x,b.x,c.x}))),x1=min(W-1,(int)floor(max({a.x,b.x,c.x})));
    int y0=max(0,(int)ceil(min({a.y,b.y,c.y}))),y1=min(H-1,(int)floor(max({a.y,b.y,c.y})));
    float area=(b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y);
    if(abs(area)<1e-5)return;
    for(int y=y0;y<=y1;y++) for(int x=x0;x<=x1;x++){
        float v=((x-a.x)*(c.y-a.y)-(y-a.y)*(c.x-a.x))/area;
        float w=((y-a.y)*(b.x-a.x)-(x-a.x)*(b.y-a.y))/area;
        float u=1-v-w;
        if(min({u,v,w})<-.0001)continue;
        u/=a.z;v/=b.z;w/=c.z;
        float z=1/(u+v+w);
        int pos=y*W+x;
        if(z>=depth[pos])continue;
        depth[pos]=z;
        float s=clamp(z*(a.s*u+b.s*v+c.s*w),0.f,W-1.001f);
        float t=clamp(z*(a.t*u+b.t*v+c.t*w),0.f,H-1.001f);
        int p=((int)t*W+(int)s)*3; s-=(int)s;t-=(int)t;
        float glow=(a.glow*u+b.glow*v+c.glow*w)*z;
        for(int k=0;k<3;k++,p++){
            float l=(tex[p]*(1-s)+tex[p+3]*s)*(1-t)+(tex[p+W*3]*(1-s)+tex[p+W*3+3]*s)*t;
            frame[pos*3+k]=clamp(int(.5f+l+(l*.8f+44)*glow*(1-.15f*k)),0,255);
        }
    }
}
int main(int argc,char**argv){
    if(argc!=6)return 1;
    W=atoi(argv[3]);H=atoi(argv[4]);int id=atoi(argv[5]);
    tex.resize(W*H*3);depth.resize(W*H);
    FILE *rgb=fopen(argv[1],"rb"),*inv=fopen(argv[2],"rb");
    if(!rgb||!inv||fread(tex.data(),1,tex.size(),rgb)!=tex.size()||fread(values,4,U*V,inv)!=U*V)return 2;
    float side[13]={.36,.28,.74,.31,.35,.31,.68,.33,.27,.25,.69,.76,.32};
    float anchor=side[id];
    for(int i=0;i<125;i++){
        float phase=(i-29)*tau/96,breath=.5f-.5f*cos(phase),sway=sin(phase*2)+.29f*sin(phase*3);
        float flame=.034f*sin(phase)+.006f*sin(phase*2)+.003f*sin(phase*3);
        frame=tex; fill(depth.begin(),depth.end(),10.f);
        for(int j=0;j<V;j++)for(int k=0;k<U;k++){
            float s=k*1.f/(U-1),t=j*1.f/(V-1);
            float d=values[j][k],z=1/(.63f+.45f*d);
            float x=(s-.5f)*.54f*z,y=(t-.5f)*.72f*z;
            float chest=ramp((t-.60f)*5.4f)*ramp((d-.18f)*3.6f)*ramp((1.16f-t)*4.2f);
            float tendril=expf(-powf((s-anchor)*39,2)-powf((t-.47f)*8,2))*ramp((d-.18f)*4);
            float f=chest*breath;
            float dx=values[j][min(k+1,U-1)]-values[j][max(k-1,0)];
            float dy=values[min(j+1,V-1)][k]-values[max(j-1,0)][k];
            float nx=dx*21,ny=dy*19,nz=1.f;
            float lampX=.31f+.04f*sway-x,lampY=.22f-y,lampZ=z-.55f;
            float l2=lampX*lampX+lampY*lampY+lampZ*lampZ;
            float lambert=clamp((nx*lampX+ny*lampY+nz*lampZ)/sqrtf((nx*nx+ny*ny+nz*nz)*l2),0.f,1.f);
            float glow=flame*(.17f+.83f*lambert)*.34f/(l2+.075f);
            z-=.0044f*f; y-=.0027f*f; x+=.0012f*tendril*sway+x*.003f*f;
            grid[j][k]={(.5f+x/(.54f*z))*(W-1),(.5f+y/(.72f*z))*(H-1),z,s*(W-1),t*(H-1),glow};
        }
        for(int j=1;j<V;j++)for(int k=1;k<U;k++){
            auto a=grid[j-1][k-1],b=grid[j-1][k],c=grid[j][k],d=grid[j][k-1];
            raster(a,b,c);raster(a,c,d);
        }
        if(fwrite(frame.data(),1,frame.size(),stdout)!=frame.size())return 3;
    }
}
