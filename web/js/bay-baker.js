// Fort Baker lies below the north approach. The field and homes follow
// the real curve of Murray Circle. The wharf comes east a little to fit
// the steeper cut underneath the game's Vista Point overlook.
import { Waterfront } from './bay-waterfront.js';

function pierHead(coast) {
  coast.pier([198,-1347],[261.3,-1300.5],5.93,3.59);
  coast.pier([260.7,-1300.5],[286.3,-1281.7],27.91,3.63,false);
  const b=coast.fine.at(273.5,3.63,-1291.1,-.633);
  for(const side of [-1,1]) {
    for(let i=0;i<6;i++) {
      const u=-15.2+i*6.05;
      b.box(0x706064,u,0,side*13.39,.15,1.07,.17);
      if(i%2===0) {
        const seat=b.at(u+.86,0,side*10.11);
        seat.box(0x997250,0,.42,0,2.13,.14,.55);
        for(const end of [-1,1]) seat.box(0x6b5953,end*.74,-.04,0,.16,.47,.41);
      }
    }
    b.box(0x877272,0,1.03,side*13.39,30.61,.15,.15);
  }
  b.box(0x877272,15.66,1.03,0,.15,.15,27.6);
  for(let i=-2;i<=2;i++) b.box(0x706064,15.66,0,5.39*i,.15,1.09,.16);
  for(const side of [-1,1]) {
    b.box(0x877272,-15.63,1.03,8.03*side,.15,.15,11.63);
    for(const z of [2.29,7.77,13.28]) b.box(0x706064,-15.63,0,z*side,.15,1.08,.17);
  }
  for(const u of [-11,0,11]) {
    b.tube(0x3a4040,u,0,11.96,.118,4.86,.094,5);
    b.tube(0xffe7b1,u,4.83,11.96,.19,.46,.28,6);
    b.tube(0x3e5353,u,5.27,11.96,.344,.226,0,6);
  }
}

function marina(coast) {
  // The two protective arms leave a clear south-facing entrance.
  coast.breakwater([[197,-1406],[221,-1397],[253,-1395],[278,-1404]]);
  coast.breakwater([[546,-1337],[529,-1319],[499,-1310],[374,-1304],[349,-1348]],-1,8.66);
  for(const [x,z,color] of [[278,-1404,0x437f59],[349,-1348,0xd95d38]]) {
    const tower=coast.main.at(x,2.04,z);
    tower.box(0xb4a694,0,-.36,0,3.3,.73,3.3);
    tower.tube(0xe6d8b5,0,.37,0,.83,5.58,.48,6);
    tower.tube(color,0,5.59,0,.63,1.42,.62,6);
    tower.tube(0xffefbc,0,7,0,.39,.63,.38,5);
  }
  // Fishing pier and the shorter service dock on the west side.
  pierHead(coast);
  coast.berths([228,-1399],[228,-1433],4,1,false);
  coast.pier([200,-1402],[229,-1402],2.44,1.11,false);
  // Slips nestle inside the long breakwater. The boats have their covers
  // on and their sails down, unlike the sloops crossing the channel.
  coast.pier([540,-1348],[493,-1348],2.82,1.13,false);
  coast.berths([494,-1340],[489,-1393],7,-1);
  coast.berths([489,-1393],[451,-1441],8,-1);
  coast.berths([388,-1325],[468,-1329],11,-1);
  coast.pier([427,-1327],[427,-1306],2.73,1.05,false);
  coast.pier([482,-1542],[480,-1487],2.41,1.27,false);
  coast.berths([480,-1487],[453,-1487],3,-1,false);
  // Small foreshore connection to the end of the Lime Point causeway.
  coast.main.box(0x897360,194,-2.26,-1516.5,4.1,5.88,31.62,0xb3a083,.34);
  coast.main.box(0x978472,204,-2.36,-1528.5,20.45,5.96,8.46,0xb5a082,.4);
  coast.path([[211,-1528],[236,-1543],[321,-1549],[404,-1549],[474,-1542],[510,-1517]],4.31);
  coast.path([[510,-1517],[515,-1456],[527,-1409],[542,-1368],[548,-1341]],3.3);
  coast.cottage(450,-1559,-.031,39,13,5);
  coast.cottage(203,-1577,.41,24,18,6);
  coast.cottage(186,-1592,1.98,24,13,5);
}

function garrison(coast) {
  // Parade ground. Keep a broad open space between the two rows.
  coast.path([[118,-1619],[86,-1637],[67,-1695],[47,-1817],[8,-1921],
    [31,-1956],[119,-1934],[182,-1894],[210,-1838],[126,-1618],[87,-1624]]);
  coast.path([[195,-1591],[128,-1626],[91,-1644],[57,-1645]]);
  coast.path([[211,-1838],[248,-1803],[260,-1761],[234,-1680],[197,-1592]],3.63);
  for(const [x,z,turn,width] of [[23,-1763,1.74,23],[19,-1804,1.74,24],
    [8,-1844,1.81,24],[-4,-1884,1.92,22],[-18,-1920,1.76,21],
    [4,-1975,.47,29],[47,-1988,.01,31],[87,-1980,-.27,31],
    [131,-1966,-.44,30],[172,-1944,-.69,33],[209,-1908,-.84,32],[238,-1864,-1.07,33]]) {
    coast.cottage(x,z,turn,width,16,width>25 ? 8.92 : 8.04,true);
  }
  // Low workshops and the central museum buildings.
  coast.path([[235,-1677],[278,-1666],[374,-1639],[414,-1632],[430,-1551]],3.9);
  coast.path([[277,-1667],[302,-1772],[332,-1791],[398,-1790]],3.1);
  coast.cottage(346,-1797,.085,42,18,7.13);
  for(const [x,z,w] of [[293,-1743,33],[340,-1730,39],[391,-1716,34],
    [284,-1715,37],[329,-1702,35],[375,-1689,39],[306,-1681,46],[369,-1661,50]]) {
    coast.cottage(x,z,-.26,w,12.1,5.38);
  }
  // Eucalyptus windbreak along the ridge and a few pockets of trees
  // where the much lower parade ground meets the water.
  const r=coast.rand;
  for(const [x,z,w,d,n] of [[52,-2026,96,37,14],[36,-1667,15,56,12],
    [202,-1811,21,32,7],[88,-1588,44,26,9],[162,-1545,32,21,8],
    [413,-1775,38,53,11],[459,-1645,23,59,14],[549,-1511,22,92,11],
    [580,-1453,32,45,10],[335,-1828,57,16,12],[212,-1647,14,37,9],
    [277,-1576,17,16,6],[332,-1611,26,10,5],[390,-1577,22,14,5]]) {
    for(let i=0;i<n;i++) {
      const xx=x+(r()+r()-1)*w,zz=z+(r()+r()-1)*d;
      coast.land.groves.push([xx,zz,6+r()*8]);
    }
  }
  coast.land.trees.push([249,-1573,11],[264,-1570,13],[271,-1573,10],
    [320,-1605,11],[333,-1602,14],[375,-1578,11],[388,-1573,12],
    [177,-1610,14],[95,-1568,12],[155,-1530,12],[510,-1496,11],[544,-1404,9]);
  for(const [x,z] of [[179,-1323],[172,-1355],[184,-1378],[172,-1410],[180,-1468],[145,-1496]]) {
    for(let i=0;i<8;i++) {
      const u=x+(r()-.5)*9.1, v=z+(i-4)*3.21+(r()-.5)*5.2;
      coast.land.groves.push([u,v,1.81+r()*2.06]);
    }
  }
}

export function fortBaker(group,terrain,culling) {
  const coast=new Waterfront(terrain,1902);
  marina(coast);
  garrison(coast);
  return coast.finish(group,culling,'Fort Baker · Horseshoe Cove',817);
}
