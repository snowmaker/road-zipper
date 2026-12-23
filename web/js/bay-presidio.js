// The view west of the downtown skyline. Preserve the long, open field
// between the strand and the rows of old airfield hangars.
import { palace } from './bay-palace.js';
import { beachEdge } from './bay-terrain.js';
import { Waterfront } from './bay-waterfront.js';
import { seeded } from './road.js';

const plaster=0xe0ccaa, trim=0xf1d6ab;
const tile=0xb96142, brick=0x914031, glass=0x395261, steel=0x68595b;

function hangar(coast,x,z,yaw,w,d,h,roof) {
  const y=coast.terrain.heightAt(x,z);
  const b=coast.main.at(x,y,z,yaw), q=coast.fine.at(x,y,z,yaw);
  b.box(plaster,0,-5.12,0,w,h+5.12,d,steel,.4);
  b.roof(roof,0,h,0,w+1.87,h*.27,d+1.83,.94);
  b.box(0xa78d6c,0,-2.88,d*.73,w+3.8,3.06,d*.61,0xb19b7b);
  b.box(glass,0,h*.59,.5*d,w*.94,h*.24,.53);
  q.box(0x81705d,0,-1,.5*d,w*.94,h*.58+1,.41);
  q.box(0xc6ae8e,0,.21,.5*d+.23,w*.936,h*.53,.25);
  for(let i=-4;i<=4;i++) {
    q.box(trim,w*.105*i,.02,d*.5+.49,.48,h*.91,.49);
  }
  for(const side of [-1,1]) {
    q.box(steel,w*.5*side,h*.48,0,.48,h*.31,d*.81);
    for(let j=-3;j<=3;j++) q.box(trim,w*.5*side,h*.41,j*d*.106,.58,h*.4,.49);
  }
  q.box(shade(roof),0,h-.41,0,w+1.87,.42,d+1.83,false);
  coast.ground(x,y,z,yaw,w,h*1.14,d);
}

function shade(roof) {
  return roof===steel ? 0x453f46 : brick;
}

function crissy(coast) {
  // Torpedo Wharf and the Warming Hut mark the end of Marine Drive.
  coast.pier([562,1314],[633,1214],5.55,3.83);
  coast.pier([623,1208],[684,1246],15.66,3.91);
  coast.cottage(581,1325,-.58,23,11,5.53);
  coast.cottage(519,1301,.98,16,10,4.66);
  const turnout=coast.main.at(566,0,1358,-.31);
  turnout.box(0x99775b,0,.04,0,24,3.92,29,0xb59874,.37);
  coast.path([[568,1359],[593,1397],[612,1445],[656,1505],[693,1551]],4.5);
  coast.path(beachEdge.map(([x,z],i)=>[x-(i<4 ? 37 : 0),z+(i<3 ? 61 : 55)]),4.7);
  coast.path([[709,1542],[768,1786],[842,1887],[1018,1913],[1213,1948],
    [1377,1942],[1510,1911],[1750,1855]],6.3);
  coast.path([[829,1885],[977,1853],[1142,1798]],3.6);
  coast.path([[761,1631],[869,1753],[999,1849],[1063,1916]],3.18);
  coast.path([[1265,1784],[1226,1879],[1323,1921],[1537,1894],[1605,1809],[1571,1731]],4.3);
  coast.path([[345,1672],[471,1812],[714,1936],[1091,2052],[1249,2084],[1391,2014]],8.1);
  coast.path([[1371,2117],[1261,2326],[1312,2364],[1414,2184],[1371,2117]],4.61);
  coast.pier([1404,1734],[1571,1731],5.16,3.63);
  for(const [x,z,yaw] of [[683,1594,1.87],[678,1645,1.84],[692,1694,1.89],[707,1742,1.92]]) {
    hangar(coast,x,z,yaw,41,28,10.51,tile);
  }
  for(const [x,z,yaw,w] of [[775,1848,2.08,45],[851,1910,2.79,45],[1032,1944,2.99,54],
    [1103,1965,2.99,57],[1166,1988,2.91,41],[1282,1988,-3,55],
    [1624,1947,-3,32],[1669,1939,-3,46],[1721,1930,-3,41]]) {
    hangar(coast,x,z,yaw,w,23,9.6,x===1103||x===1282 ? steel : tile);
  }
  // The long lawn behind the airfield has two matching rows of houses.
  for(let i=0;i<7;i++) {
    coast.cottage(1353-18*i,2117+33*i,1.09,28,14,8.6,i%2===0);
    coast.cottage(1449-18*i,2174+33*i,-2.05,28,14,8.6,i%2===1);
  }
  for(const [x,z,w] of [[1514,2088,39],[1564,2125,38],[1617,2163,46],[1652,2213,37]]) {
    coast.cottage(x,z,-.66,w,16,7.6);
  }
  const r=coast.rand;
  for(const [x,z,w,d,n] of [[514,1400,64,95,14],[577,1584,56,78,16],
    [614,1747,60,88,12],[981,1994,108,43,11],[1133,2022,76,41,8],
    [1665,1813,91,36,12],[1402,1754,45,14,6],[1750,1800,41,45,7],
    [681,1816,36,96,11],[823,1949,45,19,8],[977,2023,91,34,8],
    [1418,2030,121,57,18],[1195,2265,74,164,18],[1580,2287,101,84,18],
    [1721,2256,41,21,8],[1833,2242,11,9,6],[1808,1921,23,11,7]]) {
    for(let i=0;i<n;i++) {
      const u=x+(r()+r()-1)*w,v=z+(r()+r()-1)*d;
      coast.land.groves.push([u,v,(u>1620 ? .57 : .86)*(6.8+r()*10)]);
    }
  }
  coast.land.trees.push([541,1366,12.1],[538,1382,10.6],[589,1437,14.2],
    [605,1482,12.6],[632,1555,13.1],[651,1584,11.5],[656,1601,14.7],
    [725,1803,13],[811,1885,15],[909,1902,17],[979,1927,14],[1198,1953,12],
    [1351,1745,11],[1399,1768,8],[1661,1791,11],[1646,1821,14],[1752,1837,13],
    [1830,1882,15],[1846,1927,11],[1624,1907,10],[1562,1987,17],[1512,2065,14],
    [1376,2084,13],[1441,2125,18],[1388,2192,12],[1232,2241,13],[1647,2262,12]);
}

function heights(coast) {
  const rand=seeded(1948);
  // The old hospital, family residences and woods behind the parade.
  // Preserve the large, open strip of lawn in front of each block.
  for(const [x,z,w,d,h,yaw] of [[1700,2284,32,19,9,-.51],[1674,2326,59,19,10,-.51],
    [1620,2334,29,16,9,-.51],[1551,2227,28,17,9,-.29],[1543,2266,36,16,9,-.24],
    [1529,2304,43,18,9,-.11],[1518,2341,36,15,9,-.08],
    [1472,2263,51,20,9,1.2],[1461,2313,31,17,9,1.1]]) {
    coast.cottage(x,z,yaw,w,d,h);
  }
  for(let i=0;i<5;i++) {
    coast.cottage(1445+i*3,2467+21*i,1.49,15,13,7.6);
    coast.cottage(1619+i*26,2413+i*9,-.31,17,14,7.4);
  }
  coast.path([[1235,2135],[1351,2072],[1412,2033],[1495,2034],[1580,2018],[1606,2047]],6.82);
  coast.path([[1606,2047],[1583,2137],[1635,2204],[1730,2263],[1763,2338],[1766,2536]],6.31);
  coast.path([[1463,2088],[1542,2154],[1586,2210],[1651,2288],[1700,2334]],4.8);
  coast.path([[1511,2190],[1485,2272],[1437,2376],[1345,2433],[1271,2486]],4.8);
  // Break the distant woods into overlapping clusters on the slope.
  // The individual cypress silhouettes continue along the sunlit edges.
  const roofs=coast.land.shadows.slice();
  const clear=(x,z,r)=>!roofs.some(([u,,v,w])=>Math.hypot(u-x,v-z)<w+.79*r);
  coast.land.groves=coast.land.groves.filter(([x,z,r])=>x<1150||z<1870||clear(x,z,r));
  const woods=coast.land.canopies=[];
  const foliage=[0x416951,0x537f56,0x5a825a,0x397061,0x588960,0x64905b];
  for(const [x,z,w,d,n] of [[1735,2339,20,70,11],[1681,2379,57,12,8],
    [1576,2359,23,55,9],[1537,2435,42,69,11],[1517,2128,139,47,14],
    [1385,2450,90,39,13],[1265,2468,88,88,21],[1137,2385,66,89,16],
    [1172,2142,66,76,13],[1033,2097,120,118,10],[717,2381,129,99,12],
    [1340,2577,125,75,14],[1635,2568,121,61,17],[1700,2511,39,72,8],
    [1393,2327,24,96,9],[1515,2108,36,27,6]]) {
    for(let i=0;i<n*.82;i++) {
      const u=x+(2*rand()-1)*w,v=z+(2*rand()-1)*d;
      const r=(u>1450&&v<2380 ? 5 : 13)+8*rand();
      if(!clear(u,v,r*1.31))continue;
      const shade=Math.floor(rand()*foliage.length),yaw=rand()*6.28;
      const count=r>12 ? 3 : 2;
      for(let j=0;j<count;j++) {
        const a=yaw+j*2.32,dx=u+r*.54*Math.cos(a),dz=v+r*.58*Math.sin(a);
        const y=coast.terrain.heightAt(dx,dz);
        const width=r*(.59+.41*rand()),height=r*(.33+.31*rand());
        const tint=foliage[(shade+j)%foliage.length];
        // Keep the taller crown on the uphill side connected to ground.
        woods.push([dx,y+.21*height,dz,width,height,width*.86,a,tint,(rand()-.5)*.39]);
        coast.land.shadows.push([dx,y+.26*height,dz,width*.91,height,width*.76]);
      }
    }
  }
  for(const [x,z] of [[1724,2290],[1744,2271],[1741,2248],[1655,2250],
    [1606,2251],[1583,2314],[1590,2339],[1496,2307],[1500,2263],[1470,2361],
    [1480,2158],[1512,2173],[1566,2157],[1399,2162],[1345,2280],[1196,2250],
    [1126,2159],[1117,2142],[1038,2056],[1069,2016]]) {
    coast.land.trees.push([x,z,12+9*rand()]);
  }
}

function marina(coast) {
  coast.breakwater([[1799,1651],[1865,1622],[1950,1582],[2047,1564],[2072,1559],[2093,1499]],-1,9.3);
  coast.cottage(1779,1636,.13,34,17,7.2);
  coast.cottage(1788,1661,.13,26,14,6.3);
  coast.berths([1846,1759],[1940,1747],12,-1);
  coast.berths([1846,1719],[1940,1707],12,1);
  coast.pier([1940,1708],[1947,1814],2.84,1.23,false);
  coast.pier([1850,1759],[1856,1829],2.97,1.09,false);
  coast.berths([2273,1724],[2345,1716],10,-1);
  coast.pier([2273,1724],[2269,1773],2.51,1.18,false);
  coast.pier([2376,1866],[2364,1651],4.1,1.42,false);
  coast.pier([2365,1653],[2291,1661],3.61,1.42,false);
  // Three parallel red-roofed sheds at the water's edge at Fort Mason.
  for(const [x,z] of [[2400,1582],[2440,1531],[2482,1526]]) {
    const wharf=coast.main.at(x,0,z,.051);
    const length=1779-z;
    wharf.box(0x72615a,0,-3,length/2,34,6.21,length,0xb2916d,.36);
    wharf.box(plaster,0,3.12,length/2,27,12.53,length-14,steel,.51);
    wharf.at(0,0,length/2,Math.PI/2).roof(tile,0,15.62,0,length-12,4.13,28,.94);
    wharf.box(glass,0,4.33,6.83,17,7.48,.26);
    for(const side of [-1,1]) {
      wharf.box(0x69615f,13.55*side,10.46,length/2,.53,3.36,length-24);
      wharf.box(trim,13.55*side,14.64,length/2,.75,.92,length-13);
    }
  }
  // The arc of the municipal pier reaches out from Aquatic Park.
  const arc=[[2620,1655],[2618,1554],[2630,1494],[2652,1445],[2679,1419],[2704,1404],[2730,1407]];
  for(let i=1;i<arc.length;i++) coast.pier(arc[i-1],arc[i],9.5,3.74);
  coast.main.tube(0x817570,2731,-1.62,1407,12.74,5.43,12.77,12,.61,0xd1bb96);
}

export function presidio(group,terrain,culling,sun) {
  const coast=new Waterfront(terrain,1921);
  crissy(coast);
  palace(coast,group,culling,sun);
  marina(coast);
  heights(coast);
  return coast.finish(group,culling,'Crissy Field · Palace of Fine Arts · Fort Mason',711);
}
