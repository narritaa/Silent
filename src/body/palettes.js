import { Registry } from '../core/registry.js';

export const BGS = {
  lounge: { s: [[0, '#4a2828'], [0.35, '#2f191e'], [0.72, '#1b0f14'], [1, '#10080c']], g: '255,205,142', m: '255,238,200', b: ['255,198,138', '235,132,118', '155,228,185'] },
  moonlight: { s: [[0, '#242c4c'], [0.38, '#181e36'], [0.74, '#101324'], [1, '#090b16']], g: '162,198,255', m: '220,238,255', b: ['160,198,255', '198,162,255', '140,224,235'] },
  sunset: { s: [[0, '#692c28'], [0.36, '#461c22'], [0.74, '#241019'], [1, '#140910']], g: '255,176,118', m: '255,226,182', b: ['255,172,112', '255,128,138', '255,214,152'] },
  dojo: { s: [[0, '#3a2c24'], [0.40, '#261c18'], [0.76, '#171110'], [1, '#0d0909']], g: '255,214,165', m: '255,236,205', b: ['242,194,142', '210,136,108', '186,214,190'] },
  transparent: { s: null, g: '255,225,195', m: '255,245,230', b: [] }
};

export const RIM_COLORS = {
  warm: { col: '255,228,176', alpha: 1.15 },
  moon: { col: '168,214,255', alpha: 1.25 },
  sunset: { col: '255,152,114', alpha: 1.30 },
  soft: { col: '255,240,228', alpha: 0.45 }
};

export const PAL = {
  evening_chestnut: {
    label: 'Chestnut / Lục',
    skin: '#fdebe1', skinL: '#fff5ee', sh: '#efc3b2', sh2: '#dda290', sss: 'rgba(232,118,108,0.34)',
    line: '#61332e', lineSoft: '#945a50', areola: '#e48b94', nip: '#c05868', intm: '#e696a2', intLine: '#9e505e',
    hair: '#6e3a28', hairM: '#884c36', hairD: '#462016', hairB: '#29120f', hairL: '#3a2420', hairLSoft: '#633d35',
    irisT: '#0c3026', irisM: '#196f50', irisB: '#38ae75', irisGlow: '#c4fca8', eyeL: '#2a1614', lip: '#924648',
    bra: '#e87a98', pan: '#fff5f8', top: '#6e192d', topL: '#8c243b', topD: '#480f1f',
    sk: '#231b29', skD: '#150f1a', sck: '#1e1924', sckH: '#362d40', shoe: '#451624', gold: '#f2c879', gem: '#28b478'
  },
  midnight_sapphire: {
    label: 'Sapphire / Lam',
    skin: '#fcece6', skinL: '#fff7f3', sh: '#eac3ba', sh2: '#d6a29a', sss: 'rgba(228,116,122,0.34)',
    line: '#523a48', lineSoft: '#866878', areola: '#e28c98', nip: '#c05a6c', intm: '#e698a6', intLine: '#9e5264',
    hair: '#252a48', hairM: '#3a4370', hairD: '#16192e', hairB: '#0d0f1f', hairL: '#181a2c', hairLSoft: '#3d4264',
    irisT: '#0c1d42', irisM: '#1d4ea3', irisB: '#4d94f0', irisGlow: '#bfe4ff', eyeL: '#121324', lip: '#964858',
    bra: '#f4f6fc', pan: '#f4f6fc', top: '#1b2848', topL: '#2b4070', topD: '#10182e',
    sk: '#283252', skD: '#171d33', sck: '#1a1e2e', sckH: '#303852', shoe: '#22283d', gold: '#e5ecf6', gem: '#4d94f0'
  },
  silver_crimson: {
    label: 'Silver / Đỏ',
    skin: '#fdf0ec', skinL: '#fff9f6', sh: '#ecc8c2', sh2: '#d8a69f', sss: 'rgba(232,120,128,0.34)',
    line: '#563a42', lineSoft: '#886872', areola: '#e4909e', nip: '#c26076', intm: '#ea9baa', intLine: '#a05668',
    hair: '#b8b2be', hairM: '#d8d2de', hairD: '#857e90', hairB: '#5c5666', hairL: '#342630', hairLSoft: '#5c4756',
    irisT: '#420d1a', irisM: '#a81e3d', irisB: '#e84d6f', irisGlow: '#ffc2d1', eyeL: '#20161e', lip: '#9a3e50',
    bra: '#f7d5e4', pan: '#f7d5e4', top: '#3d1522', topL: '#5c2033', topD: '#240b14',
    sk: '#2a1622', skD: '#180b13', sck: '#221822', sckH: '#3b2b3b', shoe: '#3d1522', gold: '#f5c2c7', gem: '#e84d6f'
  },
  honey_amber: {
    label: 'Honey / Hổ phách',
    skin: '#fdebe0', skinL: '#fff6ee', sh: '#efc3b0', sh2: '#dca28e', sss: 'rgba(230,118,104,0.34)',
    line: '#643a2e', lineSoft: '#966252', areola: '#e28892', nip: '#be5866', intm: '#e696a0', intLine: '#9e5260',
    hair: '#c48b48', hairM: '#e2a860', hairD: '#905e2a', hairB: '#613c18', hairL: '#3e291e', hairLSoft: '#694836',
    irisT: '#3e2208', irisM: '#b06a14', irisB: '#eba934', irisGlow: '#fff1a8', eyeL: '#291912', lip: '#944844',
    bra: '#fff6e8', pan: '#fff6e8', top: '#154c46', topL: '#216e66', topD: '#0d322e',
    sk: '#193b38', skD: '#0f2624', sck: '#1c2424', sckH: '#324040', shoe: '#2b241d', gold: '#f6d38b', gem: '#eba934'
  },
  obsidian_crimson: {
    label: 'Obsidian / Đen Đỏ',
    skin: '#fae8de', skinL: '#fff3ec', sh: '#e6beae', sh2: '#cf9b8a', sss: 'rgba(220,110,104,0.30)',
    line: '#452b29', lineSoft: '#7b5450', areola: '#dc858f', nip: '#b55666', intm: '#df8c98', intLine: '#954b58',
    hair: '#1a1c26', hairM: '#2d3142', hairD: '#10121a', hairB: '#090a10', hairL: '#0e1018', hairLSoft: '#353a4d',
    irisT: '#350a14', irisM: '#8f1b32', irisB: '#db3753', irisGlow: '#ffb4c2', eyeL: '#151218', lip: '#8a4649',
    bra: '#242733', pan: '#242733', top: '#2b2f3d', topL: '#3d4357', topD: '#181b24',
    sk: '#1f232e', skD: '#12151d', sck: '#1b1d24', sckH: '#303442', shoe: '#181920', gold: '#d6dce6', gem: '#db3753'
  },
  sakura_ivory: {
    label: 'Sakura / Ngà',
    skin: '#fef1ec', skinL: '#fffaf8', sh: '#efc9c4', sh2: '#dca7a2', sss: 'rgba(240,128,142,0.34)',
    line: '#5c3c44', lineSoft: '#916c76', areola: '#ea94a4', nip: '#c96278', intm: '#ef9fb0', intLine: '#a85a6c',
    hair: '#f2b8c6', hairM: '#ffd3de', hairD: '#c98296', hairB: '#9e5c70', hairL: '#5a3240', hairLSoft: '#885668',
    irisT: '#2a1648', irisM: '#6838a8', irisB: '#b478f0', irisGlow: '#f2d9ff', eyeL: '#241826', lip: '#a64d64',
    bra: '#fff2f6', pan: '#fff2f6', top: '#d65d7a', topL: '#ee7c98', topD: '#a63f58',
    sk: '#362638', skD: '#221624', sck: '#fff6f9', sckH: '#eed8e0', shoe: '#522236', gold: '#f5d292', gem: '#b478f0'
  }
};

export const PaletteRegistry = new Registry('PaletteRegistry').registerMany(PAL);
