// Render overlapping painted sheets in world space. Ownership changes in
// short, irregular strokes in the woodland, never through a focal building.
struct Plate {
 double x,y,w,h;
 int width,height,id;
 string name;
 vector<unsigned char> data;
 bool detail;
 double priority(double u,double v)const{
   double mx=min(x>0?u-x:160,x+w<2048?x+w-u:160);
   double my=min(y>0?v-y:160,y+h<1152?y+h-v:160);
   if(mx<0||my<0)return -1;
   double margin=min(mx,my);
   if(detail)return 1000+margin;
   auto region=[&](double left,double top,double right,double bottom,double gap=22.){
    return sat(.5+min({u-left,v-top,right-u,bottom-v})/gap);
   };
   if(name=="lake")return margin*(1-.969*region(1518,250,1680,395,46))*(1-.91*region(1594,390,1780,710));
   if(name=="palace")return margin*(1+.88*region(784,200,1186,288));
   if(name=="abbey")return margin*(1+.65*region(1545,620,1815,824));
   if(name=="qinfang")return margin*(1+.64*region(859,760,998,869));
   if(name=="yi")return margin*(1+.73*region(1055,760,1275,864));
   if(name=="warm")return margin*(1+.85*region(1601,514,1933,556));
   if(name=="moon")return margin*(1+.85*region(1520,200,1850,383));
   return margin;
 }
 int sample(int i,int j)const{
  int k=3*(clamp(j-int(y*S),0,height-1)*width+clamp(i-int(x*S),0,width-1));
  int r=data[k],g=data[k+1],b=data[k+2];
  double u=i/double(S),v=j/double(S);
  if(name=="lake"){
   double t=sat((442-v)/81)*sat((g-r)/27.)*sat((b-r)/17.);
   r-=int(t*30);g+=int(5*t);b+=int(6*t);
  }
  if(name=="abbey"||name=="southeast"){
   double t=sat((u-1854)/180.)*sat((660-v)/70.);
   return mix(rgb(r,g,b),0xefe6cf,t*.7);
  }
  return rgb(r,g,b);
 }
};
vector<Plate> paints;
void loadPaint(){
 ifstream input("build/atlas/plates.txt");
 Plate p;
 while(input>>p.name>>p.x>>p.y>>p.w>>p.h>>p.width>>p.height>>p.detail){
  p.id=paints.size();
  p.data.resize(3*p.width*p.height);
  if(!ifstream("build/atlas/"+p.name+".raw",ios::binary).read((char*)p.data.data(),p.data.size()))throw runtime_error(p.name);
  paints.push_back(move(p));
 }
}
// The base plate defines the survey. Match each detail to that plate with a
// grid of normalized cross-correlations. Reject weak matches (water, mist).
// Smooth the displacement field so a window cannot kink a neighbouring eave.
const int stride=56;
struct Flow{P d;double confidence;};
struct Grid{
 int nx,ny;
 vector<P> v;
 P at(double x,double y)const{
  x=clamp(x/stride,0.,nx-1.001);y=clamp(y/stride,0.,ny-1.001);
  int i=int(x),j=int(y),k=j*nx+i;
  x-=i;y-=j;
  return (v[k]*(1-x)+v[k+1]*x)*(1-y)+(v[k+nx]*(1-x)+v[k+nx+1]*x)*y;
 }
};
vector<Grid> fields;
void alignDetails(){
 fields.resize(paints.size());
 if(S<4)return;
 for(auto &p:paints)if(p.detail){
  const int x0=p.x*S,y0=p.y*S;
  auto &grid=fields[p.id];
  int nx=p.width/stride+2,ny=p.height/stride+2;
  grid.nx=nx;grid.ny=ny;grid.v.resize(nx*ny);
  vector<Flow> shifts(nx*ny);
  auto gray=[](int col){return ((col>>16)&255)+2*((col>>8)&255)+(col&255);};
  #pragma omp parallel for
  for(int k=0;k<nx*ny;k++){
   int cx=clamp(k%nx*stride,66,p.width-67),cy=clamp(k/nx*stride,66,p.height-67);
   int left=cx+x0,top=cy+y0,id=-1;double best=-1;
   for(auto &base:paints)if(!base.detail){
    double merit=base.priority(left/double(S),top/double(S));
    if(merit>best){best=merit;id=base.id;}
   }
   if(id<0)continue;
   int ref[169],n=0;
   double sum=0,ss=0;
   for(int j=-48;j<=48;j+=8)for(int i=-48;i<=48;i+=8){
    int a=gray(paints[id].sample(left+i,top+j));ref[n++]=a;sum+=a;ss+=a*a;
   }
   double coeff=max(1.,ss-sum*sum/n);
   double score=-2;
   int dx=0,dy=0;
   auto scan=[&](int radius,int step){
    const int bx=dx,by=dy;
    for(int y=by-radius;y<=by+radius;y+=step)for(int x=bx-radius;x<=bx+radius;x+=step){
     double bsum=0,bss=0,ab=0;
     int t=0;
     for(int j=-48;j<=48;j+=8)for(int i=-48;i<=48;i+=8){
      double b=gray(p.sample(left+i+x,top+j+y));
      ab+=b*ref[t++];bsum+=b;bss+=b*b;
     }
     double corr=(ab-sum*bsum/n)/sqrt(coeff*max(1.,bss-bsum*bsum/n));
     corr-=.000041*(x*x+y*y);
     if(corr>score){score=corr;dx=x;dy=y;}
    }
   };
   scan(40,5);scan(4,1);
   shifts[k]={{double(dx),double(dy)},sat((score-.30)*2.6)};
  }
  for(int k=0;k<nx*ny;k++){
   P d={0,0};double w=.1;
   for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
    int col=k%nx+i,row=k/nx+j;
    if(col<0||col>=nx||row<0||row>=ny)continue;
    auto f=shifts[row*nx+col];double q=f.confidence*exp(-.68*(j*j+i*i));
    w+=q;d=d+f.d*q;
   }
   grid.v[k]=d*(1/w);
  }
 }
}
int refined(const Plate &p,int i,int j,int base,double margin){
 double u=i-double(int(p.x*S)),v=j-double(int(p.y*S));
 P d=S<4?P{0,0}:fields[p.id].at(u,v);
 double x=i+d.x,y=j+d.y;
 int a=floor(x),b=floor(y);
 int col=mix(mix(p.sample(a,b),p.sample(a+1,b),x-a),mix(p.sample(a,b+1),p.sample(a+1,b+1),x-a),y-b);
 double edge=min({margin,(u+d.x)/S,(v+d.y)/S,(p.width-u-d.x)/S,(p.height-v-d.y)/S});
 double n=wash(i/(22.*S),j/(14.*S));
 double s=sat((edge-1)/max(11.,18.+7*n));
 // Blend gently on water. Keep fine linework and firm geometry inside.
 if(p.name=="hall"&&j/double(S)<429)s*=sat((j/double(S)-415)/13);
 if(p.name=="bridge")s*=sat((j/double(S)-483)/15);
 if(p.name=="eastwalk"){
  // Keep the posts through the threshold. Feather into the path below it.
  double gate=sat((j/double(S)-524)/9)*sat((i/double(S)-1584)/10);
  s=lerp(s,sat((edge-.4)/6.3),gate);
 }
 return mix(base,col,s*s*(3-2*s));
}
int printPixel(int i,int j,const vector<int>&active,int backup){
 const double x=i/double(S),y=j/double(S);
 int a=-1,b=-1;double va=-1,vb=-1;
 for(int id:active){
  auto &p=paints[id];
  const double t=p.priority(x,y);
  if(t<0||p.detail)continue;
  if(t>va){b=a;vb=va;a=id;va=t;}
  else if(t>vb){b=id;vb=t;}
 }
 if(a<0)return backup;
 auto &p=paints[a];
 int pigment=p.sample(i,j);
 if(b>=0&&va-vb<44){
  // Feather only the colour wash. Keep a narrow dry edge on the brushwork.
  double n=wash(x/21+49,y/21)*.44+noise(x/3,y/3)*.22;
  double d=(va-vb)/max(3.,min(33.,(va+vb)*.58));
  double w=clamp(.5+.51*d+(a>b?n:-n)*sat(vb/14.),0.,1.);
  if(x>1220&&x<1515&&y>335&&y<362)w=va/(va+vb+.0001);
  w=lerp(w,sat(6*(w-.5)+.5),.77);
  pigment=mix(paints[b].sample(i,j),pigment,max({w,sat((va-vb)/39.),sat(1-vb/4.)}));
 }
 // The two galleries and bamboo bridge extend the central detail. Always
 // composite over the registered lower layer, including in triple overlaps.
 for(int id:active){
  auto &q=paints[id];
  if(!q.detail)continue;
  double margin=q.priority(x,y)-1000;
  if(margin>0) pigment=refined(q,i,j,pigment,margin);
 }
 return pigment;
}
void paintMap(){
 loadPaint();
 if(paints.empty())return;
 alignDetails();
 vector<vector<int>> active(((W+63)/64)*((H+63)/64));
 int cols=(W+63)/64;
 for(auto &p:paints){
  for(int j=int(p.y*S)/64;j*64<(p.y+p.h)*S&&j*64<H;j++)
  for(int i=int(p.x*S)/64;i*64<(p.x+p.w)*S&&i*64<W;i++)active[j*cols+i].push_back(p.id);
 }
 #pragma omp parallel for
 for(int j=0;j<H;j++)for(int i=0;i<W;i++)
  paper[j*W+i]=printPixel(i,j,active[(j/64)*cols+i/64],paper[j*W+i]);
 paints.clear();
}
