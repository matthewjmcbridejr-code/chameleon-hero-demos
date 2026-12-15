// Genuine PDB 1L2Y (Trp-cage 20-residue polypeptide: NLYIQWLKDGGPSSGRPPPS)
// Coordinates derived directly from experimental atomic positions and unfolded
// via rigid-bond Rodrigues dihedral hinges (constant CA-CA peptide bond lengths).

export const PEPTIDE_RESIDUES = [{"r":1,"name":"ASN","cls":1,"ca":[-1.07416,0.40426,-0.19326],"sc1":[-1.24838,0.41848,-0.31904],"sc2":[-1.39966,0.39514,-0.29498],"r1":0.211,"r2":0.195},{"r":2,"name":"LEU","cls":0,"ca":[-0.66471,0.50059,-0.28593],"sc1":[-0.62916,0.71703,-0.24204],"sc2":[-0.61566,0.86431,-0.16254],"r1":0.211,"r2":0.195},{"r":3,"name":"TYR","cls":2,"ca":[-0.52771,0.36014,0.09552],"sc1":[-0.4331,0.42687,0.34935],"sc2":[-0.1896,0.39467,0.5456],"r1":0.227,"r2":0.215},{"r":4,"name":"ILE","cls":0,"ca":[-0.76849,0.00603,0.05463],"sc1":[-0.97021,-0.07463,0.03341],"sc2":[-1.0186,0.10881,0.20385],"r1":0.211,"r2":0.195},{"r":5,"name":"GLN","cls":1,"ca":[-0.57571,-0.07374,-0.31826],"sc1":[-0.59193,-0.02652,-0.53032],"sc2":[-0.77982,-0.16815,-0.64578],"r1":0.211,"r2":0.205},{"r":6,"name":"TRP","cls":2,"ca":[-0.19727,-0.01419,-0.12382],"sc1":[0.00524,0.12497,0.06903],"sc2":[0.19738,0.10837,0.28056],"r1":0.235,"r2":0.225},{"r":7,"name":"LEU","cls":0,"ca":[-0.30004,-0.26986,0.20463],"sc1":[-0.3961,-0.17874,0.38107],"sc2":[-0.37149,-0.12908,0.53829],"r1":0.211,"r2":0.195},{"r":8,"name":"LYS","cls":3,"ca":[-0.45371,-0.58752,-0.04337],"sc1":[-0.57071,-0.53886,-0.22509],"sc2":[-0.55249,-0.56141,-0.56156],"r1":0.211,"r2":0.205},{"r":9,"name":"ASP","cls":3,"ca":[-0.06593,-0.61252,-0.22515],"sc1":[-0.02299,-0.48547,-0.39871],"sc2":[-0.05688,-0.49219,-0.54343],"r1":0.211,"r2":0.195},{"r":10,"name":"GLY","cls":0,"ca":[0.11118,-0.67941,0.16352],"sc1":[0.11118,-0.67941,0.16352],"sc2":[0.11118,-0.67941,0.16352],"r1":0.145,"r2":0.0},{"r":11,"name":"GLY","cls":0,"ca":[0.17407,-0.27374,0.28907],"sc1":[0.17407,-0.27374,0.28907],"sc2":[0.17407,-0.27374,0.28907],"r1":0.145,"r2":0.0},{"r":12,"name":"PRO","cls":0,"ca":[0.58596,-0.22552,0.40941],"sc1":[0.4957,-0.20163,0.59489],"sc2":[0.48896,-0.16097,0.65174],"r1":0.211,"r2":0.135},{"r":13,"name":"SER","cls":1,"ca":[0.66551,-0.63063,0.28696],"sc1":[0.61679,-0.75713,0.44885],"sc2":[0.63373,-0.75119,0.52541],"r1":0.199,"r2":0.135},{"r":14,"name":"SER","cls":1,"ca":[0.59218,-0.53463,-0.12626],"sc1":[0.40146,-0.54052,-0.21476],"sc2":[0.37462,-0.58219,-0.27548],"r1":0.199,"r2":0.135},{"r":15,"name":"GLY","cls":0,"ca":[0.9324,-0.2903,-0.22126],"sc1":[0.9324,-0.2903,-0.22126],"sc2":[0.9324,-0.2903,-0.22126],"r1":0.145,"r2":0.0},{"r":16,"name":"ARG","cls":3,"ca":[0.69218,0.06526,-0.24171],"sc1":[0.44077,-0.05541,-0.33608],"sc2":[0.42212,-0.26863,-0.60015],"r1":0.219,"r2":0.215},{"r":17,"name":"PRO","cls":0,"ca":[0.63584,0.39903,0.02485],"sc1":[0.73603,0.49585,-0.12822],"sc2":[0.73529,0.55303,-0.16915],"r1":0.211,"r2":0.135},{"r":18,"name":"PRO","cls":0,"ca":[0.24751,0.50381,0.17385],"sc1":[0.35684,0.52977,0.34722],"sc2":[0.36951,0.57314,0.40085],"r1":0.211,"r2":0.135},{"r":19,"name":"PRO","cls":0,"ca":[0.01396,0.78292,-0.05271],"sc1":[-0.10864,0.6167,-0.06419],"sc2":[-0.17538,0.59503,-0.05926],"r1":0.211,"r2":0.135},{"r":20,"name":"SER","cls":1,"ca":[-0.02304,1.17003,0.12929],"sc1":[0.16518,1.25659,0.16402],"sc2":[0.22896,1.22714,0.19885],"r1":0.199,"r2":0.135}];

export const PEPTIDE_HBONDS = [[0,4],[1,5],[2,6],[3,7],[5,17],[1,18],[2,18],[9,13]];

const HINGES = [
  [3, [0.5864, -0.5477, 0.5968], -0.1919],
  [6, [0.5182, 0.8021, 0.2968], -0.4570],
  [8, [0.7890, 0.1260, -0.6013], 0.8747],
  [10, [0.7229, 0.6517, 0.2296], -0.4277],
  [12, [-0.7171, -0.6783, -0.1604], 0.5104],
  [14, [0.1232, -0.1415, 0.9822], -1.1942],
  [16, [-0.7386, 0.6414, 0.2076], 0.7219]
];

function rodrigues(v, o, k, ang) {
  const px = v[0] - o[0], py = v[1] - o[1], pz = v[2] - o[2];
  const c = Math.cos(ang), s = Math.sin(ang);
  const kxpX = k[1] * pz - k[2] * py;
  const kxpY = k[2] * px - k[0] * pz;
  const kxpZ = k[0] * py - k[1] * px;
  const kdp = k[0] * px + k[1] * py + k[2] * pz;
  const m = (1 - c) * kdp;
  return [
    o[0] + px * c + kxpX * s + k[0] * m,
    o[1] + py * c + kxpY * s + k[1] * m,
    o[2] + pz * c + kxpZ * s + k[2] * m
  ];
}

function rotXY(v, rx, ry) {
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const x1 = v[0] * cy + v[2] * sy;
  const z1 = -v[0] * sy + v[2] * cy;
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const y2 = v[1] * cx - z1 * sx;
  const z2 = v[1] * sx + z1 * cx;
  return [x1, y2, z2];
}

export function computePeptidePose(t, orbitX = 0, orbitY = 0) {
  const n = PEPTIDE_RESIDUES.length;
  const ca = new Array(n);
  const sc1 = new Array(n);
  const sc2 = new Array(n);

  for (let i = 0; i < n; i++) {
    ca[i] = PEPTIDE_RESIDUES[i].ca.slice();
    sc1[i] = PEPTIDE_RESIDUES[i].sc1.slice();
    sc2[i] = PEPTIDE_RESIDUES[i].sc2.slice();
  }

  for (let h = 0; h < HINGES.length; h++) {
    const [idx, ax, maxAng] = HINGES[h];
    const ang = maxAng * t;
    if (Math.abs(ang) < 1e-5) continue;
    const orig = ca[idx].slice();
    for (let j = idx + 1; j < n; j++) {
      ca[j] = rodrigues(ca[j], orig, ax, ang);
      sc1[j] = rodrigues(sc1[j], orig, ax, ang);
      sc2[j] = rodrigues(sc2[j], orig, ax, ang);
    }
  }

  let mx = 0, my = 0, mz = 0;
  for (let i = 0; i < n; i++) {
    mx += ca[i][0]; my += ca[i][1]; mz += ca[i][2];
  }
  mx /= n; my /= n; mz /= n;

  // Gentle studio orientation plus user orbit offset
  const rx = 0.22 - 0.18 * t + orbitY;
  const ry = -0.35 + 0.65 * t + orbitX;

  for (let i = 0; i < n; i++) {
    ca[i] = rotXY([ca[i][0] - mx, ca[i][1] - my, ca[i][2] - mz], rx, ry);
    sc1[i] = rotXY([sc1[i][0] - mx, sc1[i][1] - my, sc1[i][2] - mz], rx, ry);
    sc2[i] = rotXY([sc2[i][0] - mx, sc2[i][1] - my, sc2[i][2] - mz], rx, ry);
  }

  return { ca, sc1, sc2 };
}
