// Orthographic landscape plate. Distances in projected drawing units. The
// same geometry, ink washes and list of luminaires are used at both hours.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <random>
#include <functional>
#include <fstream>
using namespace std;
extern "C" {
struct cairo;
struct surface;
surface *cairo_image_surface_create_for_data(unsigned char*,int,int,int,int);
cairo *cairo_create(surface*);
void cairo_destroy(cairo*);
void cairo_surface_flush(surface*);
void cairo_surface_mark_dirty(surface*);
void cairo_surface_destroy(surface*);
void cairo_scale(cairo*,double,double);
void cairo_set_line_width(cairo*,double);
void cairo_set_line_cap(cairo*,int);
void cairo_set_line_join(cairo*,int);
void cairo_set_source_rgba(cairo*,double,double,double,double);
void cairo_move_to(cairo*,double,double);
void cairo_line_to(cairo*,double,double);
void cairo_close_path(cairo*);
void cairo_stroke(cairo*);
void cairo_fill(cairo*);
void cairo_fill_preserve(cairo*);
void cairo_paint(cairo*);
void cairo_save(cairo*);
void cairo_restore(cairo*);
void cairo_translate(cairo*,double,double);
void cairo_rotate(cairo*,double);
void cairo_arc(cairo*,double,double,double,double,double);
}
struct P{
 double x,y;
 P operator+(P b)const{return {x+b.x,y+b.y};}
 P operator-(P b)const{return {x-b.x,y-b.y};}
 P operator*(double f)const{return {x*f,y*f};}
};
using Line=vector<P>;
#include "layout.inc"
using Pixel=uint32_t;
constexpr int ink=0x233534, ivory=0xf7eac5,gold=0xf5cb75, red=0x963e29;
constexpr double pi=M_PI;
int S,W,H;
vector<Pixel> mask(4096*2304),paper,unbuilt(2560*1440);
vector<float> elevation(4096*2304);
surface *page;
cairo *c;
mt19937 rng(1879);
double R(double a=0,double b=1){return a+(b-a)*rng()/4294967296.;}
double sat(double d){return clamp(d,0.,1.);}
double lerp(double a,double b,double t){return a+t*(b-a);}
int byteVal(double d){return clamp(int(d),0,255);}
int rgb(double r,double g,double b){return (byteVal(r)<<16)+(byteVal(g)<<8)+byteVal(b);}
int mix(int a,int b,double t){
 t=sat(t);
 return rgb(lerp(a>>16&255,b>>16&255,t),lerp(a>>8&255,b>>8&255,t),lerp(a&255,b&255,t));
}
int add(int a,double d){return rgb((a>>16&255)+d,(a>>8&255)+d,(a&255)+d);}
double grainHash(int x,int y){
 uint32_t a=uint32_t(x)*1597334677u+uint32_t(y)*3812015801u;
 a^=a>>16;a*=0x7feb352du;a^=a>>15;a*=0x846ca68bu;a^=a>>16;
 return (a/2147483648.)-1;
}
double noise(double x,double y){
 int i=floor(x),j=floor(y);
 x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y);
 return lerp(lerp(grainHash(i,j),grainHash(i+1,j),x),lerp(grainHash(i,j+1),grainHash(i+1,j+1),x),y);
}
double wash(double x,double y){
 return noise(x,y)+.5*noise(x*2.17,y*2.17)+.24*noise(x*4.4,y*4.4)+.13*noise(x*9,y*9)+.073*noise(x*19,y*19);
}
void openPage(vector<Pixel>&buf,int s){
 page=cairo_image_surface_create_for_data((unsigned char*)buf.data(),1,2048*s,1152*s,2048*s*4);
 c=cairo_create(page);cairo_scale(c,s,s);cairo_set_line_cap(c,1);cairo_set_line_join(c,1);
}
void closePage(){cairo_surface_flush(page);cairo_destroy(c);cairo_surface_destroy(page);}
void color(int col,double a=1){cairo_set_source_rgba(c,(col>>16&255)/255.,(col>>8&255)/255.,(col&255)/255.,a);}
void stroke(int col,double w,double a=1){color(col,a);cairo_set_line_width(c,w);cairo_stroke(c);}
void trace(const Line&v){cairo_move_to(c,v[0].x,v[0].y);for(size_t k=1;k<v.size();k++)cairo_line_to(c,v[k].x,v[k].y);}
void line(const Line&v,int col,double w=.35,double a=1){trace(v);stroke(col,w,a);}
void seg(P a,P b,int col,double w=.35,double f=1){cairo_move_to(c,a.x,a.y);cairo_line_to(c,b.x,b.y);stroke(col,w,f);}
void fill(int col,double a=1,double w=0,int edge=ink){
 color(col,a);if(w>0){cairo_fill_preserve(c);stroke(edge,w,a);}else cairo_fill(c);
}
void poly(const Line&v,int col,double w=.34,int edge=ink,double a=1){trace(v);cairo_close_path(c);fill(col,a,w,edge);}
void oval(P p,double rx,double ry,int col,double a=1,double angle=0,double w=0,int edge=ink){
 cairo_save(c);cairo_translate(c,p.x,p.y);if(angle)cairo_rotate(c,angle);cairo_scale(c,rx,ry);cairo_arc(c,0,0,1,0,2*pi);cairo_restore(c);fill(col,a,w,edge);
}
double len(P p){return hypot(p.x,p.y);}
Line curve(const Line &v,double step=1,vector<double>*width=nullptr){
 Line out{v.front()};vector<double> ramp;
 if(width)ramp.push_back(width->front());
 for(int j=1;j<int(v.size());j++){
  P p=v[max(j-2,0)],a=v[j-1],b=v[j],q=v[min(j+1,int(v.size())-1)];
  auto m=a+(b-p)*.13,n=b-(q-a)*.13;
  int count=max(1,int(len(b-a)/step));
  for(int i=1;i<=count;i++){
   double t=double(i)/count,u=1-t;
   out.push_back(a*(u*u*u)+m*(3*t*u*u)+n*(3*t*t*u)+b*(t*t*t));
   if(width)ramp.push_back(lerp((*width)[j-1],(*width)[j],t));
  }
 }
 if(width)*width=ramp;
 return out;
}
Pixel at(P p){return mask[clamp(int(p.y*2),0,2303)*4096+clamp(int(p.x*2),0,4095)];}
P ripple(P p){
 return p+P{wash(p.x/46,p.y/33)*11,wash(64+p.x/51,p.y/37)*7};
}
bool wet(P p){return (at(ripple(p))&255)>120;}
void survey(){
 openPage(mask,2);
 for(int j=0;j<int(canals.size());j++){
  auto r=widths[j];auto v=curve(canals[j],1,&r);
  for(size_t i=0;i<v.size();i++)oval(v[i],r[i]*.51,r[i]*.5,255);
 }
 for(auto [x,y,w,h]:lakes)oval({x,y},w,h,255);
 // Dry terraces project into the lake. The two landings remain in water.
 oval({501,479},110,58,0);
 oval({553,500},64,32,0);
 oval({1310,660},91,36,0);
 poly({{1333,571},{1371,564},{1462,563},{1501,577},{1540,630},{1435,670},{1340,661},{1302,617}},0,0);
 oval({1363,598},64,28,0);
 oval({297,621},78,42,0);
 oval({835,814},65,37,0);
 oval({1020,805},54,32,0);
 oval({925,888},60,23,0);
 oval({994,834},32,33,0);
 oval({855,843},32,46,0);
 oval({1160,810},118,63,0);
 closePage();
 vector<Pixel> reserve(mask.size());openPage(reserve,2);
 for(auto &v:roads)line(curve(v),0x00ff00,14);
 cairo_surface_flush(page);
 for(size_t i=0;i<mask.size();i++)mask[i]|=reserve[i]&0xff00;
 closePage();
}
struct Peak{double x,y,w,d,h;};
vector<Peak> peaks={
 {129,245,132,131,173},{295,141,165,96,130},{497,151,170,100,185},{646,134,107,120,111},
 {909,62,160,68,98},{1311,74,145,50,93},{1655,146,125,91,136},{1822,191,213,145,217},
 {1997,394,191,186,247},{1793,302,185,107,145},{1687,322,87,46,64},
 {1940,581,76,139,130},{2003,915,149,229,278},{1834,835,148,132,247},
 {1644,800,149,105,183},{1570,737,83,104,115},{1755,747,150,157,150},
 {1646,993,167,108,111},{1903,1117,173,115,189},
 {118,524,120,185,239},{260,420,98,89,85},{496,403,131,95,122},{597,391,61,73,83},
 {89,813,172,170,209},{239,950,113,85,114},{480,921,85,65,51},
 {322,1139,190,102,146},{70,1173,194,144,214},{2034,1143,138,126,222},
 {997,975,110,53,73},{922,962,50,41,62},{857,981,56,42,56},
 {872,596,91,146,117},{834,549,78,89,102},{1094,574,71,79,86},
 {1491,699,54,88,85},{1327,242,47,25,34},{585,721,32,56,42},{597,625,56,46,37},
 {1084,462,53,30,56},{709,223,52,46,55},{707,318,46,35,45}
};
// Sweep from the far bank toward the viewer, keeping occlusion on steep faces.
// Rock grain is sampled in ground space so it follows the folds of the cliffs.
void terrain(){

 #pragma omp parallel for
 for(int j=0;j<2304;j++){
  for(int i=0;i<4096;i++){
   double x=i*.5,y=j*.5,h=0;
   for(auto m:peaks){
    if(abs(x-m.x)>m.w*1.3||abs(y-m.y)>m.d*1.3)continue;
    double u=(x-m.x)/m.w,v=(y-m.y)/m.d;
    double a=max(0.,1.-.69*(u*u+v*v));
    h=max(h,m.h*a*a*a);
   }
   if(h>.01)h*=.94+wash(x/39,y/49)*.22+wash(x/8,y/18)*.057;
   // Raised shelf on the south face of the eastern ridge. Taper the toe
   // into the through road. Ruled bench at elevation 79 projects to y=748.
   double u=(x-1685)/136,v=(y-786)/62;
   h=lerp(h,79,sat(5*(1-max(abs(u),abs(v)))));
   h*=1-sat((y-828)/31)*sat((x-1510)/55)*sat((1840-x)/45);
   elevation[j*4096+i]=h;
  }
 }
 #pragma omp parallel for
 for(int i=0;i<4096;i++){
  vector<float> z(2304);
  for(int j=0;j<2304;j++){
   double h=elevation[j*4096+i];
   int t=max(0,int(j-2*h));
   int prev=j>0?max(0,int(j-1-2*elevation[(j-1)*4096+i])):t;
   for(int k=min(t,prev);k<=t;k++)z[k]=.5*(j-k);
  }
  for(int j=0;j<2304;j++)elevation[j*4096+i]=z[j];
 }
 // Paint washes at half-unit spacing, interpolate the underpainting at print
 // resolution and add the final dry brush fibres after all architecture.
 vector<Pixel> pigments(elevation.size());
 #pragma omp parallel for
 for(int j=0;j<2304;j++)for(int i=0;i<4096;i++){
  double x=i*.5,y=j*.5;
  auto z=[&](int dx,int dy){return elevation[4096*clamp(j+dy,0,2303)+clamp(i+dx,0,4095)];};
  double h=z(0,0),s=wash(x/70,y/65),f=wash(x/6,y/4),pig=wash(x/16,y/20);
  P q=ripple({x,y});
  bool water=(at(q)&255)>120;
  int col;
  if(water){
   double a=0;
   for(int k:{4,12,24,54})a+=(at(q-P{0,double(k)})&255)<120?.14:0;
   double waves=wash(x/19,y*1.8);
   col=mix(0x154d50,0x69b4a1,.61+.22*s+.07*pig-a);
   col=add(col,waves*8+8*noise(x/42,y*.12));
   if(waves>1)col=mix(col,0xe9e4ae,.47*(waves-1));
  }else{
   double nx=(z(2,0)-z(-2,0))*.5,ny=(z(0,2)-z(0,-2))*.5;
   double n=(nx-.15*ny+.5)/sqrt(1+nx*nx+ny*ny);
   double rough=wash(x*.26,y*.073);
   int rock=mix(0x133941,0x48888a,.49+.43*n+.23*s+.16*rough);
   rock=mix(rock,0x9ba374,.45*n+.1+.14*pig);
   if(abs(nx)>3.4||abs(ny)>6)rock=mix(rock,n>0?0xc6ad6d:0x162f32,.48);
   int lawn=mix(0x375c49,0xced08a,.55+.2*s+.14*pig+.1*f);
   col=mix(lawn,rock,(h-3)/29);
   col=add(col,9*rough+f*7);
   if((at(q+P{0,2.5})&255)>120)col=0x514f37;
   else if((at(q-P{0,1.8})&255)>120)col=0xc9bd84;
  }
  pigments[j*4096+i]=col;
 }
 #pragma omp parallel for
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
  double x=2.*i/S,y=2.*j/S;
  int a=min(4094,int(x)),b=min(2302,int(y)),k=a+4096*b;
  paper[j*W+i]=mix(mix(pigments[k],pigments[k+1],x-a),mix(pigments[k+4096],pigments[k+4097],x-a),y-b);
 }
}
struct Lamp{P p;double r,power;};
vector<Lamp> lights;
void lamp(P p,double r,double power=1){lights.push_back({p,r,power});}
void shadow(P p,double w,double d,double a=.34){
 for(int i=1;i<=4;i++)oval(p,w*(.6+.1*i),d*(.55+.115*i),0x0e2a2c,a*.29);
}
void stone(P p,double w,double h){
 int col=mix(0x284348,0x739583,R());
 shadow(p,w*1.3,h*.18);
 Line v;double lean=R(-.4,.4);
 for(int i=0;i<14;i++){
  double theta=pi*i/13,t=sin(theta)*R(.73,1.18);
  v.push_back(p+P{w*(cos(theta)+t*lean),-h*t});
 }
 for(int k=0;k<8;k++)v.push_back(p+P{w*(k/4.-.92),h*R(-.09,.15)});
 poly(v,col,.4);
 for(int i=1;i<13;i++){
  P q=v[i]+P{w*R(-.36,.14),0};
  q.y=p.y-R()*h*.15;
  line({v[i],(v[i]+q)*.5+P{R(-1,1),0},q},i<6?ink:0xead197,R(.2,1.5),R(.15,.65));
 }
 line(Line(v.begin(),v.begin()+14),0xf3cb78,.32,.83);
 for(int j=0;j<15;j++)oval(v[int(R(1,13))],R(.54,2),R(.32,1.13),mix(0x24432f,0xb8b666,R()),.89);
}
enum Tree{PINE,GREEN,PEACH,WHITE,PLUM,WILLOW,BAMBOO,AMBER};
void tree(P p,double h,int kind){
 if(kind==BAMBOO){
  for(int i=0;i<8;i++){
   P a=p+P{R(-6,6),R(-2,2)},b=a+P{R(-9,9),-h*R(.66,1.15)};
   seg(a,b,ink,.8);seg(a,b,0xa6ad56,.39);
   for(int j=0;j<7;j++){
    P base=a+(b-a)*R(.39,1),tip=base+P{R(-7,7),R(-6,1)};
    seg(base,tip,0x33492b,.28);
    for(int k=0;k<7;k++){
     P l=tip+P{R(-4,4),R(-4,4)};
     poly({tip,(l+tip)*.5+P{.6,-.3},l},mix(0x164734,0xaab549,R()),.09);
    }
   }
  }
  return;
 }
 bool pine=kind==PINE, flower=kind>=PEACH&&kind<=PLUM;
 shadow(p+P{h*.16,0},h*.43,h*.09,.5);
 P a=p,b=a+P{R(-.2,.2)*h,-.37*h},t=b+P{R(-.14,.14)*h,-.39*h};
 auto twig=[&](P p,P q,double w){
  seg(p,q,0x1f302c,w);seg(p-P{w*.25,0},q-P{w*.25,0},0xb58a57,w*.25,.84);
 };
 twig(a,b,h*.086);twig(b,t,h*.055);
 int dark[]={0x132f30,0x1a4030,0x8c3937,0xa89168,0x651e22,0x356342,0,0x864e22};
 int light[]={0x759161,0xa3ae54,0xffc5b8,0xfff8d9,0xe94442,0xbcd65d,0,0xf9bc4f};
 double shade=R(-.23,.16);
 for(int j=0;j<10;j++){
  double sign=j%2?1:-1,k=j/10.;
  P e=b+(t-b)*k,u=e+P{sign*R(.13,.45)*(1-.65*k)*h,-h*R(.09,.28)};
  P mid=(e+u)*.5+P{0,h*.048};
  twig(e,mid,h*.043);twig(mid,u,h*.027);
  double w=h*R(.11,.23),d=w*(pine?.39:.81);
  int col=mix(dark[kind],light[kind],.2+.38*k+shade);
  if(!flower){
   oval(u,w,d,col,1,0,.3);
   for(int i=0;i<16;i++){
    double ang=R(0,6.28);
    P l=u+P{cos(ang)*w*.83,sin(ang)*d*.88};
    oval(l,w*R(.21,.46),d*R(.33,.68),mix(dark[kind],col,R(.45,1.5)-.37*sin(ang)),1,0,.16,ink);
   }
  }
  if(kind==WILLOW){
   for(int k=0;k<18;k++){
    P start=u+P{R(-w,w),R(-d,0)},end=start+P{R(-5,3),h*R(.23,.52)};
    Line v=curve({start,start+P{R(-3,3),h*.11},end});
    line(v,mix(0x39643c,0xc5d967,R()),.62);
    for(int m=0;m<7;m++){
     P l=v[int(R()*v.size())];seg(l,l+P{R(-1,1),R(.7,2.7)},0xe5cc67,.32,.66);
    }
   }
  }else{
   for(int i=0;i<(flower?60:23);i++){
    double ang=R(0,6.28),r=sqrt(R());
    P l=u+P{w*cos(ang)*r*1.32,d*sin(ang)*r*1.3};
    double size=R(.009,.039)*h;
    int pigment=flower?mix(dark[kind],light[kind],R(.29,1.24)):mix(col,0xe9cb6d,R(.03,.65)-.26*sin(ang));
    oval(l,size,size*(pine?.46:1),pigment,.92,0,.11,flower?0x9f583c:ink);
    if(flower&&i%3==0)oval(l,size*.42,size*.4,kind==PLUM?gold:ivory);
   }
  }
 }
}
void wall(const Line&,double,int);
void landscape(){
 cairo_surface_flush(page);
 for(int j=0;j<1440;j++)for(int i=0;i<2560;i++)
   unbuilt[j*2560+i]=paper[int(j*S*.8)*W+int(i*S*.8)];
 // Walls recede into cloud and groves instead of slicing across the ridges.
 for(auto v:vector<Line>{{{149,858},{105,735},{76,542},{108,355},{99,156},{210,137},{312,124},{460,91},{575,87},{706,46}},
 {{1572,54},{1717,73},{1797,110},{1933,157},{1957,404},{1918,696},{1901,919}},
 {{131,848},{246,895},{414,948},{523,956},{695,985},{824,989},{925,1019}},
 {{1003,1019},{1211,1007},{1357,993},{1610,971},{1833,953},{1901,919}}})
  wall(curve(v,19),9,0xcbc29f);
 for(int i=0;i<49000;i++){
  P p={R(0,2048),R(0,1152)};
  if(wet(p)){
   seg(p,p+P{R(.6,9),R(-.33,.33)},i%3?0xc6e2c1:0x1f635a,R(.12,.53),R(.08,.55));
   if(i%4==0&&!wet(p+P{0,-12}))stone(p,R(1,6),R(1.5,8));
   if(i%12==0&&!wet(p+P{12,15}))for(int j=0;j<16;j++){
    P q=p+P{R(-10,10),R(-4,4)};
    if(wet(q))oval(q,R(.9,3),R(.65,1.3),mix(0x487449,0xc5ce7b,R()),.96,0,.17);
   }
  }else{
   if((at(p)&0xff00)>0)continue;
   if(!wet(p+P{0,4})){
    for(int j=0;j<5;j++){
     P a=p+P{R(-1,4),R(-2,1)};
     seg(a,a+P{R(-1.3,1.4),R(-2.5,.2)},i%3?0x274c38:0xead786,R(.13,.66),.55);
    }
   }else stone(p,R(1,7),R(1,7));
  }
 }
 // Fine stone paving and a narrower serried tread up the mountain.
 for(auto &v:roads){
  auto a=curve(v,1.5);
  double w=v.size()>7?7:5;
  line(a,0x594d35,w+2,.75);line(a,0xead6a0,w+.65);line(a,0xb7a878,w-.4);
  line(a,0xe6d7ae,w-1.4,.79);
  for(size_t i=1;i<a.size();i++){
   P t=a[i]-a[i-1],n=P{-t.y,t.x}*(w/len(t)*.5);
   if(i%2==0)seg(a[i]-n,a[i]+n,0x594526,.23,.57);
   if(i%21==1)lamp(a[i]+n*1.5,6,.48);
  }
 }
 for(auto &v:roads){
  if(v.front().x==stairs.front().x&&v.back().x==sites[6].x)continue;
  auto road=curve(v,2);
  for(size_t i=1;i<road.size();i++){
   P p=road[i];
   if(!wet(p))continue;
   if((p.x>850&&p.x<1007&&p.y>790&&p.y<895)||
      (p.x>1270&&p.x<1460&&p.y>550&&p.y<670)||
      (p.x>603&&p.x<647&&p.y>470&&p.y<520)||
      (p.x>1300&&p.x<1340&&p.y>235&&p.y<282))continue;
   P t=p-road[i-1],n=P{-t.y,t.x}*(4.6/len(t));
   seg(p-n,p+n,0x946544,2.4);seg(p-n,p+n,0xf5d38e,1.96);
   for(auto q:{p-n,p+n}){
    if(i%3==1)seg(q,q-P{0,4},red,1.1);
    seg(q-P{0,3},q-t-P{0,3},red,.94);
   }
  }
 }
 vector<pair<P,double>> forest;
 for(int i=0;i<8800;i++){
  P p={R(0,2048),R(0,1180)};
  if((at(p)&0xff00)||wet(p))continue;
  double grove=wash(p.x/53,p.y/28);
  if(grove<-.48||wet(p-P{0,10}))continue;
  double h=R(6,20)+max(0.,grove)*22;
  if((at(p-P{0,h*.57})&0xff00))continue;
  if((p.x>1600&&p.x<1810&&p.y>760&&p.y<856)||(p.x>890&&p.x<1010&&p.y>807&&p.y<890))continue;
  forest.push_back({p,h});
 }
 sort(forest.begin(),forest.end(),[](auto a,auto b){return a.first.y<b.first.y;});
 for(auto [p,h]:forest){
  int t=R()<.75?PINE:GREEN;
  if(noise(p.x/65,p.y/38)>.57)t=R()<.4?AMBER:WHITE;
  if(wet(p+P{0,16})&&R()<.49)t=WILLOW;
  if(p.x>190&&p.x<480&&p.y<312)t=WHITE;
  tree(p,h,t);
 }
}
enum Style{SLATE,PALACE,STRAW,JADE,CINNABAR};
void roof(P p,double w,double h,int style){
 int shades[]={0x263c40,0x855021,0x7b542e,0x164743,0x233638};
 int tiles[]={0x648384,0xf2ae44,0xdcaa60,0x4b9477,0x607979};
 int edge=style==PALACE?0xffde7c:style==STRAW?0xc99554:0xc0a56a;
 double inset=min(.23,h*.91/w);
 auto face=[&](double u,double t){
  double k=abs(u);
  return p+P{w*u*(.5-inset*t)-t*h*.14,-h*(.55*t+.45*t*t)-h*(style==STRAW?.09:.34)*k*k*k*k*(1-.42*t)};
 };
 auto eave=[&](double t){
  Line v;for(int i=-32;i<=32;i++)v.push_back(face(i/32.,t));return v;
 };
 auto lower=eave(0),ridge=eave(1),v=lower;
 for(auto &q:v)q.y+=h*.15;
 v.insert(v.end(),ridge.rbegin(),ridge.rend());
 poly(v,0x2f231c,.45);
 line(eave(-.21),edge,.6);
 int n=max(10,int(w/(style==STRAW?.46:1.23)));
 for(int j=0;j<n;j++){
  double x=j*2./n-1;
  seg(face(x,0),face(x,-.22),j%2?0xb6723b:0xf2ba67,.44);
 }
 for(int j=0;j<8;j++){
  Line band=eave(j/8.),next=eave((j+1)/8.);
  band.insert(band.end(),next.rbegin(),next.rend());
  poly(band,mix(shades[style],tiles[style],.35+.52*sin(.31*(j+1))),.15,shades[style]);
 }
 for(int j=0;j<=n;j++){
  double x=j*2./n-1;
  Line tile;
  for(int k=0;k<=6;k++)tile.push_back(face(x,k/6.));
  line(tile,shades[style],.78);
  for(auto &q:tile)q.x-=.25;
  line(tile,mix(tiles[style],edge,R(.03,.75)),style==STRAW?.22:.33,.92);
  oval(face(x,0),.39,.32,edge,1,0,.13);
 }
 if(style==STRAW||abs(p.x-965)<.1&&p.y>983)return;
 for(int sign:{-1,1}){
  P a=face(sign,0),b=face(sign,1),tip=a+P{sign*h*.21,-h*.25};
  Line spine=curve({tip,a,face(sign,.46),b,b+P{sign*h*.11,-h*.24}},.35);
  line(spine,ink,1.5);line(spine,edge,.82);
  for(int j=0;j<(style==PALACE?6:2);j++){
   auto q=face(sign,.15+j*.085);oval(q-P{0,.69},.5,.85,edge,1,0,.18);
  }
  P fin=b+P{sign*h*.09,-h*.22};
  oval(fin,1,1,edge,1,0,.25);
 }
 line(ridge,ink,1.95);line(ridge,edge,1.23);
 for(auto &q:ridge)q.y-=.54;
 line(ridge,ivory,.24);
}
void lantern(P p,double s=1){
 seg(p,p+P{0,5*s},0x5c3a27,.36);
 oval(p+P{0,2*s},1.25*s,1.55*s,0xc03e20,1,0,.29);
 seg(p+P{-.9*s,3.6*s},p+P{.9*s,3.6*s},gold,.56);
 lamp(p+P{0,2*s},9*s,1.3);
}
void flight(P a,P b,double w,int count){
 P n={w*.5,0};
 poly({a-n,a+n,b+n,b-n},0xb5a789,.52);
 for(int i=0;i<count;i++){
  P p=a+(b-a)*(double(i)/count);
  seg(p-n,p+n,0x605744,1.05);seg(p-n-P{0,.5},p+n-P{0,.5},ivory,.58);
 }
 for(int k:{-1,1}){
  seg(a+n*k,b+n*k,ink,2.7);seg(a+n*k,b+n*k,ivory,1.95);
 }
}
void rail(P a,P b,double h,int pigment=0x9a422a){
 int count=max(1,int(len(b-a)/5));
 for(int i=0;i<=count;i++){
  P p=a+(b-a)*(double(i)/count);
  seg(p,p-P{0,h+1},ink,1.29);
  seg(p,p-P{0,h+1},pigment,.81);oval(p-P{0,h+1},.68,.56,gold,1,0,.19);
 }
 for(double j:{.3,.85}){
  P q={0,h*j};seg(a-q,b-q,ink,1);seg(a-q,b-q,pigment,.63);
 }
}
void house(P p,double w,double h,int bays,int style=SLATE,int levels=1,bool open=false){
 double d=h*.74;
 P u={w/2,0},v={-d*.72,-d*.68};
 shadow(p+P{4,0},w*.8,h*.54,.56);
 poly({p-u+v,p+u+v,p+u,p-u},0x8c7757);
 seg(p-u-P{2,0},p+u+P{2,0},ink,3.6);
 seg(p-u-P{2,.5},p+u+P{2,-.5},0xe2d3ac,2.51);
 for(int k=0;k<levels;k++){
  P a=p-P{0,h*k*1.31};
  double width=w*(1-k*.105),span=width/bays;
  int posts=style==PALACE||style==CINNABAR?0xaa3926:0x71412b;
  P left=a-P{width/2,0},right=a+P{width/2,0},z={0,h};
  if(open){
   for(int i=0;i<=bays;i++){
    P q=left+v+P{i*span,0};
    seg(q,q-z,posts,1.31);
   }
   poly({left,right,right-z,left-z},0x30281c,0,ink,.18);
  }else{
   poly({left,left+v,left+v-z,left-z},0xa09778);
   poly({left,right,right-z,left-z},0xe3d7b3);
  }
  for(int j=0;j<=bays;j++){
   P base=left+P{j*span,0};
   if(j<bays){
    P l=base+P{span*.13,-h*.13},r=base+P{span*.87,-h*.13},up={0,h*.7};
    bool door=j==bays/2&&k==0;
    if(door){l.y=a.y;r.y=a.y;up.y=h*.81;}
    if(!open){
     poly({l,r,r-up,l-up},door?0x41382b:0x766047,.68,0x442e1c);
     if(!door||bays>3){
      P sill={0,h*.175};
      poly({l-sill,r-sill,r-up,l-up},door?0x6e4b30:0xc2ac7d,.51,posts);
      for(int f=1;f<=7;f++){
       P b=l+(r-l)*(f/8.);
       seg(b-sill,b-up,0x55341f,f%2?.21:.44);
      }
      for(int f=1;f<6;f++){
       P b=sill+(up-sill)*(f/6.);seg(l-b,r-b,0x5b3623,.24);
      }
     }
     for(int f=0;f<4;f++)lamp(l+(r-l)*((f+.5)/4.)-up*.62,span*.49,door?.3:.51);
    }
    seg(base-z,base+P{span,-h},0x5d2619,h*.29);
    seg(base-z,base+P{span,-h},0xd2a35c,.44);
    for(int f=1;f<=3;f++)oval(base+P{span*f/4,-h},.69,.62,0x6a926f,1,0,.16);
   }
   seg(base,base-z,ink,2.19);seg(base,base-z,posts,1.59);seg(base-P{.38,0},base-z-P{.38,0},0xf1b56a,.34);
   seg(base-P{1,0},base+P{1,0},0xddc597,1.38);
   if(style!=STRAW&&p.y<990&&(j==1||j==bays-1))lantern(base+P{.5,-h*.83},h/16.);
  }
  if(k>0)rail(left,right,h*.28,style==PALACE?ivory:red);
  roof(a-z-P{0,h*.126},width+h*1.05,h*(levels>1&&k==0?.61:.98),style);
  if(style!=STRAW&&bays>1){
   P center=a-P{0,h*.88};
   seg(center-P{3,0},center+P{3,0},gold,2.89);seg(center-P{3,0},center+P{3,0},0x143e3f,2.28);
   for(int i=-1;i<=1;i++)seg(center+P{i*1.44,-.65},center+P{i*1.44,.54},gold,.47);
  }
 }
}
void wall(const Line&v,double h=8,int col=0xeee5c5){
 P z={0,h};
 for(size_t i=1;i<v.size();i++){
  P a=v[i-1],b=v[i];
  poly({a,b,b-z,a-z},col,.53);
  seg(a,b,0x74644e,1.8);seg(a-z,b-z,ink,2.64);seg(a-z-P{0,.85},b-z-P{0,.85},0x7b8680,1.31);
  int n=int(len(b-a)/1.36);
  for(int k=0;k<n;k++){
   P s=a+(b-a)*(double(k)/n)-z;
   seg(s-P{.54,1.5},s,0xc9ad73,.31);
  }
  if(h>6&&abs(b.y-a.y)<10)for(int k=1;k<=int(len(b-a)/26);k++){
   P s=a+(b-a)*(double(k)/(int(len(b-a)/26)+1))-z*.5;
   oval(s,2.63,2.22,0x465444,1,0,.38);
   for(int j=-1;j<=1;j++)seg(s+P{j*1.35,-1.65},s+P{j*1.35,1.65},0xccc19c,.32);
  }
 }
}
void court(P p,double w,double d,int style,int flora,int levels=1){
 P u={w*.5,0},v={-d*.18,-d*.47},b=p-v;
 int plaster=style==CINNABAR?0xbe6147:0xede4c7;
 shadow(p,w*.68,d*.77,.51);
 poly({p+v-u,p+v+u,b+u,b-u},0xb3aa7c);
 for(int j=0;j<180;j++)oval(p+P{R(-w*.47,w*.47),R(-d*.46,d*.46)},R(.4,2),R(.26,.7),0x696743,.45);
 wall({b-u,p+v-u,p+v+u,b+u},8,plaster);
 for(int sign:{-1,1}){
  P side=p+u*(sign*.77);
  tree(side-P{0,9},R(28,44),flora);
  house(side+P{3,9},w*.18,10,3,style);
  stone(side+P{4,22},8,6);
 }
 flight(p+P{0,10},b,w*.146,9);
 house(p+P{0,10},w*.51,16,w>142?5:3,style,levels);
 for(int sign:{-1,1}){
  wall({b+u*sign,b+P{sign*10.,0}},8,plaster);
  tree(b+u*(sign*.55)-P{3,6},R(17,27),flora);
 }
 house(b,20,8,1,style,1,true);
}
// Covered walks stand on piles. The open bamboo gangway has its own landing.
void walk(const Line&v,bool covered){
 for(size_t j=1;j<v.size();j++){
  P a=v[j-1],b=v[j],n=P{a.y-b.y,b.x-a.x}*((covered?5.:3.)/len(b-a));
  int count=max(1,int(len(b-a)/11));
  for(int i=0;i<=count;i++){
   P q=a+(b-a)*(double(i)/count);
   seg(q,q+P{0,8},ink,2);seg(q,q+P{0,7},0x794b32,1.46);
   seg(q-P{2,-8},q+P{4,8},ivory,.24);
  }
  seg(a,b,ink,2*len(n)+1.2);
  seg(a,b,covered?0xd9b783:0xc9a353,len(n)*2);
  for(int i=0;i<int(len(b-a));i++){
   P m=a+(b-a)*(i/len(b-a));seg(m-n,m+n,0x754a2e,.21);
  }
  for(int k:{-1,1})rail(a+n*k,b+n*k,3.6,covered?red:0xba8b49);
  if(!covered)continue;
  P z={0,13};
  for(int i=0;i<=count;i++){
   P q=a+(b-a)*(double(i)/count);
   seg(q,q-z,ink,1.94);seg(q,q-z,red,1.42);if(i%2==0)lantern(q-P{0,10},.77);
  }
  seg(a-z,b-z,ink,14);seg(a-z,b-z,0x365353,12.81);
  for(int i=0;i<int(len(b-a));i++){
   P m=a+(b-a)*(i/len(b-a))-z;
   seg(m-n*1.26,m+n*1.26,0x879081,.31);
  }
  seg(a-z,b-z,gold,.64);
 }
}
void banquet(){
 for(auto &v:galleries)walk(v,true);
 walk(bamboo,false);
 P p=sites[16];
 for(int i=0;i<2;i++)tree({1171.+i*24.,475.},35,AMBER);
 for(int j=0;j<13;j++){
  P q=p+P{(j-6)*11.,18};
  seg(q,q+P{0,10},0x4c3426,3);
  for(int i=0;i<5;i++)seg(q+P{R(-6,-1),10.+i*1.5},q+P{R(1,7),10.+i*1.5},ivory,.36,.5);
 }
 poly({p+P{-78,-14},p+P{58,-14},p+P{72,19},p+P{-66,19}},0xd1ac73,1.47);
 seg(p+P{-66,19},p+P{72,19},0x8b482b,3);
 for(int sign:{-1,1}){
  house(p+P{sign*60.,11},27,11,3,JADE,1,true);
  rail(p+P{sign*8.,18},p+P{sign*67.,18},4.6);
 }
 house(p+P{0,13},95,18,7,CINNABAR);
 for(int j=0;j<6;j++){
  P a=p+P{-56.+j*1.54,2.+j*1.38};
  seg(a,a-P{0,10},0xc69b63,1.1);
 }
 for(int side:{-1,1}){
  P a=p+P{side*60.,8};
  seg(a,a-P{0,4},red,2.5);oval(a-P{0,4},4,1.7,0xc99655,1,0,.3);
 }
 flight(p+P{0,14},p+P{0,23},14,5);
 for(int i=-6;i<=6;i++){
  P q=p+P{10.*i,24};
  for(int j=0;j<27;j++){
   P v=q+P{R(-6,6),j*1.25};
   if(wet(v))seg(v,v+P{R(2,10),0},j%3?0x214141:0xc39055,R(.2,1.3),.31*(1-j/29.));
  }
 }
}
void palace(){
 P a=sites[3];
 poly({{866,136},{1087,136},{1116,277},{856,277}},0xc6b688);
 for(int j=0;j<58;j++)seg({864.,139.+j*2.4},{1105.,139.+j*2.4},0xe9d9ab,.31);
 wall({{860,263},{849,143},{1098,143},{1118,263}},9,0xaf5239);
 for(int k:{-1,1}){
  house(a+P{90.*k,13},58,15,5,PALACE);
  house(a+P{85.*k,48},44,12,3,PALACE);
  tree(a+P{125.*k,75},40,PINE);
  house(a+P{70.*k,99},39,11,3,JADE);
 }
 for(int x:{-43,0,43})flight(a+P{double(x),9},a+P{double(x),43},21,14);
 rail({901,190},{1059,190},5,ivory);
 house(a+P{0,11},127,21,7,PALACE,2);
 house(sites[29]+P{0,9},64,15,5,PALACE,2);
 house(sites[17]+P{0,9},64,15,5,PALACE,2);
 house({980,268},90,15,5,PALACE);
 flight({980,269},{980,287},37,10);
 for(int i:{-45,-18,18,45}){
  P q={980.+i,349.};
  seg(q,q-P{0,abs(i)==45?24.:36.},ink,5.8);
  seg(q,q-P{0,abs(i)==45?24.:36.},ivory,4.7);seg(q-P{4,0},q+P{4,0},ivory,3.7);
 }
 for(int k=-1;k<=1;k++){
  P p={980.+k*31.5,abs(k)?329.:316.};
  double d=k?15.:20.;
  for(int j=0;j<3;j++){
   seg(p-P{d,-j*4.},p+P{d,j*4.},0x5b5443,3.82);
   seg(p-P{d,-j*4.},p+P{d,j*4.},ivory,3.15);
  }
  roof(p-P{0,2},d*2+5,6,SLATE);
  seg(p-P{6,-3},p+P{6,3},0x345049,3.5);
 }
}
void qinfang(){
 P p=sites[15];
 for(auto [x,r]:vector<pair<double,double>>{{-39,11},{0,21},{39,11}}){
  P m=p+P{x,24};
  Line arch={m-P{r+3,23},m+P{r+3,-23}};
  for(int j=0;j<=26;j++)arch.push_back(m+P{r*cos(j*pi/26),4-r*.86*sin(j*pi/26)});
  poly(arch,0xe3d7b6,.53);line(Line(arch.begin()+2,arch.end()),0xb4a382,2.31);
 }
 for(int j=-5;j<=4;j++){
  P a=p+P{j*11.,.27*j*j},b=p+P{(j+1)*11.,.27*(j+1)*(j+1)};
  seg(a,b,ivory,6);rail(a,b,5,ivory);
 }
 house(p+P{0,1},34,13,3,JADE,1,true);
 flight({876,833},{866,843},14,7);flight({986,833},{998,843},14,7);
}
void monastery(){
 // The ridge is behind the terrace. The stair rises from the through path
 // to a single gate. No stretch of the path continues through the enclosure.
 P p=sites[6];
 // Ledge, retaining courses and two broad landings. No exposed flat cutouts.
 for(int j=0;j<10;j++){
  P a={1587.+j*2,744.+j*1.77},b={1805.-j*1.84,744.+j*1.77};
  seg(a,b,0x253735,2.15);seg(a,b,mix(0x506256,0x9f9d78,R(.15,.75)),1.42);
  for(int i=0;i<18;i++){P m=a+(b-a)*(i/18.+R(0,.04));seg(m,m+P{1.1,1.6},ink,.56);}
 }
 for(int i=0;i<52;i++){
  double x=R(1541,1838),y=R(754,801);
  if((x<1698&&x>1595)||(x>1655&&x<1715&&y<764))continue;
  if(i%2)stone({x,y},R(5,14),R(6,23));
  else tree({x,y},R(12,31),PINE);
 }
 for(int j=1;j<=5;j++){
  P a=stairs[j-1],b=stairs[j],t=b-a,n=P{t.y,-t.x}*(6./len(t));
  int count=max(8,int(len(t)*.45));
  poly({a-n,a+n,b+n,b-n},0xe5d6aa,.43);
  for(int k=0;k<count;k++){
   P m=a+t*(double(k)/count);
   seg(m-n,m+n,0x594f37,1.04);
   seg(m-n+t*(.48/count),m+n+t*(.48/count),ivory,.55);
  }
  for(int k:{-1,1})rail(a+n*k,b+n*k,3,0xe1c698);
  oval(b,8,4,0xe9dbb0,1,0,.36);
 }
 for(int i=0;i<6;i++)tree(p+P{R(80,126),R(-15,65)},R(23,49),PINE);
 poly({{1569,665},{1773,665},{1800,747},{1593,747}},0xbcb48d);
 wall({{1593,747},{1569,665},{1773,665},{1800,747}},12);
 house({1690,698},82,16,5,SLATE);
 house({1757,719},40,12,3,SLATE);
 house({1599,706},26,10,3,SLATE);
 for(int j=0;j<12;j++)tree({1616+R(-25,48),R(697,730)},R(14,33),PLUM);
 tree({1631,735},54,PLUM);tree({1731,737},32,PLUM);
 line({{1723,729},{1723,707},{1714,697}},0x9a8d75,3);
 wall({{1593,747},{1678,747}},12);
 wall({{1702,747},{1800,747}},12);
 house({1690,750},28,10,1,SLATE,1,true);
 house(sites[33],21,9,1,SLATE,1,true);
}
void village(){
 for(int j=0;j<3;j++)for(int i=0;i<4;i++){
  P p={186.+48*i+7*j,182.+22*j};
  if(i>1&&j>0)continue;
  poly({p,p+P{46,0},p+P{52,20},p+P{6,20}},mix(0x7a842d,0xdfc04f,R()),1.7,0xc4ae72);
  for(int u=1;u<45;u+=3)seg(p+P{double(u),1},p+P{u+5.,19},0x52652d,.76);
 }
 for(int j=0;j<21;j++)tree({R(355,472),R(178,255)},R(18,38),j%3?WHITE:PEACH);
 house({334,234},76,13,3,STRAW);house({392,225},31,10,2,STRAW);
 for(int sign:{-1,1}){
  P a={345.+sign*11,266},b={a.x+sign*67.,262};
  seg(a,b,0xb5884f,7.6);seg(a-P{0,4},b-P{0,4},0x755823,3.31);
  for(int i=0;i<98;i++){
   P p=a+(b-a)*(i/98.)-P{0,5};
   seg(p,p+P{R(-1.3,.2),R(1,4)},0xf1c664,.51);
  }
  rail(b,b-P{11,44},5,0x75813b);
  seg(a,a-P{0,12},0x503719,1.85);
 }
 roof({345,253},26,6,STRAW);
 P a={290,277};
 oval(a,6,3,0x33484a,1,0,2,ivory);seg(a-P{4,0},a-P{4,19},0x764229,1);
 seg(a-P{11,18},a+P{9,-18},0x623f2d,1.5);seg(a,a-P{0,18},0x674423,.49);
 P b={413,281};seg(b,b-P{2,37},ink,1.22);
 poly({b-P{2,37},b+P{17,-36},b+P{13,-29},b-P{2,30}},0xe5ac2e);
}
void pier(P a,P b){
 seg(a,b,ink,13);seg(a,b,0xc59d63,12);
 P t=b-a,n=P{-t.y,t.x}*(6/len(t));
 for(int j=0;j<int(len(t));j++){
  P p=a+t*(j/len(t));
  seg(p-n,p+n,j%5?0x664426:ivory,.25);
  if(j%8==0)for(auto v:{p-n,p+n})seg(v,v-P{0,4},ink,1.24);
 }
}
void barge(P p,int style){
 shadow(p+P{3,5},29,5);
 poly({p+P{-29,-4},p+P{-12,0},p+P{10,0},p+P{29,-4},p+P{21,5},p+P{-20,5}},0x733d24,.85);
 line({p+P{-28,-3},p+P{-12,2},p+P{12,2},p+P{27,-3}},gold,.76);
 house(p,27,7,3,style,1,true);
 seg(p+P{17,-4},p+P{30,7},0xc49b6b,.81);
 for(int j=0;j<21;j++){
  P q=p+P{R(-29,28),R(6,15)};
  seg(q,q+P{R(1,11),0},j%2?ivory:ink,R(.25,.66),.48);
 }
}
void rockery(){
 poly({{1243,235},{1223,149},{1387,149},{1407,235}},0xaca680);
 wall({{1243,235},{1223,149},{1387,149},{1407,235}},9);
 house({1318,189},94,15,5,JADE);
 walk({{1267,183},{1246,191},{1254,225},{1285,232}},true);
 walk({{1365,183},{1382,193},{1392,225},{1350,232}},true);
 for(int j=0;j<12;j++){
  P q={R(1271,1356),R(215,225)};
  double h=(1-abs(q.x-1318)/68)*R(24,58);
  stone(q,R(8,19),h);
  for(int n=0;n<9;n++){
   P t=q+P{R(-6,6),-h*R(.61,.9)};
   Line vine={t};
   for(int i=0;i<16;i++){
    t=t+P{R(-1,1),R(.58,1.34)};
    vine.push_back(t);
    oval(t,1.3,.6,mix(0x1d472b,0xb1b847,R()),.95,R(-1,1),.12);
   }
   line(vine,0x305033,.36);
  }
 }
 wall({{1243,235},{1307,235}},9);
 wall({{1329,235},{1407,235}},9);
 house({1318,238},25,9,1,JADE,1,true);
 flight({1318,242},{1324,266},25,14);
 pier({1324,266},{1324,274});
}
void bambooCourt(){
 poly({{593,792},{569,703},{732,703},{755,792}},0xc2bd8d);
 for(int j=0;j<40;j++)oval({R(615,726),R(754,787)},R(.8,2.4),R(.35,1.03),0x7b795e);

 wall({{593,792},{569,703},{732,703},{755,792}},8);
 house({643,705},15,7,1,SLATE,1,true);
 line(curve({{643,706},{622,726},{634,758},{670,769}}),0xe1d3b5,4);
 tree({701,730},34,WHITE);tree({718,735},26,GREEN);
 walk({{627,747},{611,750},{619,760},{613,774},{661,787}},true);
 house({669,755},68,16,3,SLATE);
 house({725,752},27,11,2,SLATE);
 Line r=curve({{783,753},{753,768},{733,762},{703,770},{661,765},{637,774},{626,791},{605,810},{546,818},{517,856}});
 line(r,0x624b30,5);line(r,0x3a8983,3.8);line(r,0xbfe1c3,.45);
 flight({670,756},{670,774},19,8);
 for(int i=0;i<86;i++){
  P p={R(665,689),R(776,792)};
  oval(p,R(.42,1.19),.5,ivory,1,0,.17);
 }
 for(int j=0;j<9;j++)tree({R(707,733),R(772,786)},R(18,38),BAMBOO);
 wall({{593,792},{668,792}},8);
 wall({{691,792},{755,792}},8);
 house({680,793},23,8,1,SLATE,1,true);
}
void redCourt(){
 poly({{1089,854},{1065,767},{1231,767},{1255,854}},0xc7b697);
 for(int j=0;j<300;j++)oval({R(1101,1222),R(776,848)},R(.6,2.1),R(.32,1.01),0x7c705c,.5);
 line(curve({{1235,784},{1211,782},{1175,795},{1165,837},{1165,854}}),0xf5e2b3,6);
 line(curve({{1095,817},{1101,838},{1165,837}}),0xf0e1b9,5);

 wall({{1089,854},{1065,767},{1231,767},{1255,854}},10);
 house({1235,785},17,8,1,SLATE,1,true);
 walk({{1106,807},{1115,829},{1144,849}},true);
 walk({{1214,806},{1233,826},{1194,849}},true);
 house({1165,810},86,17,5,CINNABAR);
 house({1093,808},25,11,3,SLATE);
 tree({1132,835},43,PEACH);
 flight({1165,812},{1165,837},20,10);
 wall({{1089,854},{1151,854}},10);
 wall({{1179,854},{1255,854}},10);
 house({1165,856},27,9,3,CINNABAR,1,true);
 for(int j=0;j<6;j++)tree({R(1190,1280),R(761,780)},R(28,41),WILLOW);
 P p={1095,816};
 wall({{1068,820},{1112,820}},19);
 oval(p-P{0,5},7.2,7.2,0x344534,1,0,1.35,0x786249);
 seg(p-P{4,-1},p+P{4,1},ivory,1);
 for(int i=0;i<37;i++){
  P m={1020.+i*1.43,822.+1.3*sin(i*.17)};
  seg(m,m+P{1,-R(5,9)},0x735837,.81);
  oval(m-P{0,6},1.35,1.26,i%3?0x6c893d:0xe98c7a);
 }
}
void gatehouse(){
 flight({965,1018},{965,1033},38,8);
 house({965,1019},85,15,5,SLATE);
 for(int k:{-1,1})for(int j=0;j<2;j++){
  P a={965.+k*(25+j*13),1018};
  seg(a,a-P{0,11},0x79513a,10);
  for(int i=-3;i<=3;i++)seg(a+P{i*1.2,0},a+P{i*1.2,-10},0x482e24,.4);
 }
 // Plain ridge and oiled doors.
 seg({932,986},{993,986},0x526061,1.97);
}
void moonTerrace(){
 for(int i=0;i<27;i++){
  P p={R(1671,1870),R(253,285)};
  if(abs(p.x-1788)>24)stone(p,R(5,17),R(8,27));
 }
 for(int j=0;j<=7;j++){
  P a={1702.+2*j,266.+j*1.7},b={1851.-2*j,266.+j*1.7};
  seg(a,b,0x263d39,2.2);seg(a,b,0x8a8a64,1.15);
 }
 for(int j=0;j<7;j++)tree({R(1816,1861),R(272,302)},R(14,27),PINE);

 poly({{1686,217},{1834,217},{1851,267},{1702,267}},0xc4b99b,.9);
 rail({1702,267},{1772,267},5,ivory);rail({1801,267},{1851,267},5,ivory);
 house({1772,238},100,17,5,JADE,1,true);
 oval({1772,247},14,6,0x834522,1,0,.65);
 for(int i=-4;i<5;i++)oval({1772.+i*2.3,246.+sin(i)*2},1.16,.78,ivory);
 flight({1786,262},{1790,279},25,8);
 size_t before=lights.size();
 house({1554,359},47,10,3,SLATE);
 lights.resize(before);
 Line v=curve({{1554,361},{1582,398},{1593,440},{1589,462}},10);
 for(size_t j=1;j<v.size();j++)rail(v[j-1],v[j],4,0xb29253);
}

void garden(){
 house(sites[12]+P{0,11},38,12,3,PALACE,1,true);
 for(auto i:{47,48}){
  house(sites[i],24,10,3,SLATE);
 }
 for(auto i:{18,19}){
  P p=sites[i];
  for(int j=-1;j<=1;j++)seg(p+P{j*16.,9},p+P{j*16.,-9},0xcca871,4);
  roof(p-P{0,8},48,10,SLATE);
 }
 village();palace();
 rockery();moonTerrace();
 pier({582,499},sites[21]);barge({668,501},JADE);barge({639,476},CINNABAR);barge({766,375},SLATE);
 house(sites[4]+P{0,5},92,18,3,JADE);
 house({451,486},30,11,3,SLATE);
 house({568,514},41,10,3,SLATE);
 court(sites[8],165,86,JADE,AMBER);
 walk({{1745,510},{1745,516},{1730,520},{1730,526}},true);
 wall({{1600,526},{1654,526},{1708,526}},7);
 wall({{1752,526},{1850,526}},7);
 wall({{1600,550},{1850,550}},7);
 for(auto i:{40,31,41})house(sites[i],22,8,1,SLATE,1,true);
 banquet();
 court(sites[7],122,67,SLATE,WILLOW,2);
 pier({345,643},{385,637});rail({347,648},{385,642},4);house({377,641},27,9,3,SLATE,1,true);
 for(int i=0;i<240;i++){
  P a={R(369,446),R(596,693)};
  if(wet(a))oval(a,R(1,3),R(.58,1.55),mix(0x337038,0x99b354,R()),1,0,.15);
  else seg(a,a+P{R(-2,3),-R(4,13)},0xc3b975,.58);
 }
 for(int i=0;i<350;i++){
  P a={R(1250,1455),R(548,678)};
  if(wet(a)||abs(a.x-1349)<11)continue;
  for(int j=0;j<5;j++){
   P b=a+P{R(-4,3),R(-14,-4)};
   seg(a,b,0x918348,.54);oval(b,.47,1.87,0xf3e1b8,.94,.23);
  }
 }
 pier({1293,666},{1261,682});
 house(sites[5]+P{0,7},87,12,5,STRAW);
 house({1386,656},26,10,3,STRAW);
 rail({1270,671},{1326,671},4,0xd4a659);
 monastery();
 for(int j=0;j<57;j++)tree({R(551,606),R(714,798)},R(24,56),BAMBOO);
 bambooCourt();
 tree({626,786},27,WHITE);
 for(int j=0;j<9;j++)tree({R(809,892),R(832,879)},R(18,41),WILLOW);
 qinfang();
 redCourt();
 for(int j=0;j<6;j++)tree({R(1021,1052),R(802,834)},R(18,32),PEACH);
 for(int j=0;j<6;j++){
  P p={R(1191,1211),R(816,833)};
  for(int i=0;i<9;i++){
   double a=R(-1,1);
   P q=p+P{sin(a),-cos(a)}*R(15,33);
   oval((p+q)*.5,3.4,len(q-p)*.5,mix(0x40753b,0xb7c656,R()),1,a,.27);
   seg(p,q,0xe8d771,.4);
  }
 }
 for(int j=0;j<23;j++){
  P p={R(914,1051),R(941,980)};
  stone(p,R(8,25),R(15,66));
 }
 gatehouse();
 court(sites[9],142,79,CINNABAR,PEACH);
}
#include "mosaic.h"
bool painting=false;
void finish(){
 vector<unsigned char> day(W*H*3),night(day.size());
 vector<float> glow(W*H);
 if(painting){
  lights.erase(remove_if(lights.begin(),lights.end(),[](const Lamp &p){
   return (p.p.y<130&&p.p.x>874&&p.p.x<1098)||
      (p.p.x>1597&&p.p.x<1613&&p.p.y>487&&p.p.y<526)||
      (p.p.x>1565&&p.p.x<1662&&p.p.y>650&&p.p.y<733)||
      (p.p.x>1285&&p.p.x<1567&&p.p.y>400&&p.p.y<490);
  }),lights.end());
  for(int x=1319;x<1460;x+=8)lamp({double(x),462},11,.47);
  for(int x=924;x<1045;x+=9)lamp({double(x),143},10,.42);
 }
 for(auto [q,r,power]:lights){
  for(int y=max(0,int((q.y-r)*S));y<min(H,int((q.y+r)*S));y++)
  for(int x=max(0,int((q.x-r)*S));x<min(W,int((q.x+r)*S));x++){
   double a=(x/double(S)-q.x)/r,b=(y/double(S)-q.y)/r,t=a*a+b*b;
   glow[y*W+x]+=power*max(0.,1-t)*(.56/(1+14*t)+.98/(1+270*t));
  }
 }
 #pragma omp parallel for
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
  double x=i/double(S),y=j/double(S);
  double grain=grainHash(i,j)*7+noise(x*1.1,y*1.2)*4+noise(x*.48,y*.5)*3;
  double fog=.035+sat(1-min({x/152,(2048-x)/152,y/135,(1152-y)/74}))*sat(.59+.26*wash(x*.009,y*.036));
  double border=min({x,2048-x,y*1.9,(1152-y)*1.85});
  fog+=sat((225-border)/115)*sat(.29*wash(x*.008,y*.047)+.18);
  if(painting)fog*=.19;
  int k=j*W+i;
  int a=add(mix(paper[k],0xf6eccb,fog),grain);
  int r=(a>>16)&255,g=(a>>8)&255,b=a&255;
  double l=glow[k],v=.23*r+.57*g+.20*b;
  if(painting){
   // Gold trapped by wood, warm light through translucent window paper,
   // moonlit roof tiles. Reflections break into horizontal slivers.
   double fire=sat((r-b-16)/66.)*sat((v-30)/125.);
   double pool=sat((g-r-6)/30.)*sat((b-r)/25.);
   double reflection=pool*max(0.,noise(x*.09,y*1.26))*(.32+sat(glow[max(0,j-26*S)*W+i]));
   if(x>1202&&x<1595&&y>469&&y<553){
    double bend=noise(x*.27,y*1.7)*3.3;
    double band=pow(.5+.5*sin(.77*x+bend),3);
    reflection+=pool*band*sat((553-y)/46)*sat((y-469)/13)*(.66+noise(x/27,y*2.2)*.6);
   }
   l=l*.50+(.18+min(1.1,l*1.25))*fire+reflection*.67;
  }
  day[3*k]=r;day[3*k+1]=g;day[3*k+2]=b;
  double shade=.9+.17*noise(x/124,y/88)+.11*noise(x/63,y/65);
  night[3*k]=byteVal((.24*r+.10*v)*shade+246*l+10*l*l);
  night[3*k+1]=byteVal((.4*g+.12*v)*shade+4+146*l+17*l*l);
  night[3*k+2]=byteVal((.44*b+.238*v)*shade+15+32*l+24*l*l);
 }
 ofstream("build/atlas/day.rgb",ios::binary).write((char*)day.data(),day.size());
 ofstream("build/atlas/night.rgb",ios::binary).write((char*)night.data(),night.size());
 vector<unsigned char> normal(2560*1440*3),depth(512*288);
 for(int j=0;j<1440;j++)for(int i=0;i<2560;i++){
  int k=j*2560+i;
  auto val=[&](int x,int y){return day[(clamp(int(y*S*.8),0,H-1)*W+clamp(int(x*S*.8),0,W-1))*3+1];};
  normal[3*k]=byteVal(128+(val(i-1,j)-val(i+1,j))*.51);
  normal[3*k+1]=byteVal(128+(val(i,j-1)-val(i,j+1))*.51);
  bool water=wet({i*.8,j*.8});
  for(int v=-1;water&&v<=1;v++)for(int u=-1;u<=1;u++){
   int x=clamp(i+u,0,2559),y=clamp(j+v,0,1439);
   if(unbuilt[y*2560+x]!=paper[int(y*S*.8)*W+int(x*S*.8)])water=false;
  }
  if(painting){
    int t=(int(j*S*.8)*W+int(i*S*.8))*3;
    water=wet({i*.8,j*.8})&&day[t+1]>day[t]+19&&day[t+2]>day[t]+7;
  }
  normal[3*k+2]=water?255:0;
 }
 for(int j=1;j<287;j++)for(int i=1;i<511;i++)depth[j*512+i]=byteVal(36+.71*j+.22*elevation[j*8*4096+i*8]);
 ofstream("build/atlas/normal.rgb",ios::binary).write((char*)normal.data(),normal.size());
 ofstream("build/atlas/ink.r8",ios::binary).write((char*)depth.data(),depth.size());
}
int main(int argc,char**argv){
 S=argc==2?atoi(argv[1]):1;if(S<1||S>8)return 1;
 W=2048*S;H=1152*S;paper.resize(W*H);
 survey();terrain();openPage(paper,S);landscape();garden();closePage();if(getenv("DGY_PRINT")){painting=true;paintMap();}finish();
}
