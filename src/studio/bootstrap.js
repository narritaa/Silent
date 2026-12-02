import { Character, Stage, ReactiveShell, AutonomousShell } from '../index.js';
import { mountStudioUI } from './studio-ui.js';

const canvas = document.getElementById('he-c');
const stage = new Stage(canvas, { bg: 'lounge', rimMode: 'warm' });

const aoi = new Character({
  name: 'Aoi',
  x: -115,
  gender: 'female',
  pal: 'evening_chestnut',
  pose: 'stand',
  hairStyle: 'long_wave',
  outfit: { top: 'evening_slip', bottom: 'pleated_skirt' }
});

const sora = new Character({
  name: 'Sora',
  x: 115,
  gender: 'female',
  pal: 'midnight_sapphire',
  pose: 'hip',
  hairStyle: 'side_ponytail',
  outfit: { top: 'satin_cami', bottom: 'pleated_skirt' }
});

stage.add(aoi, sora);
stage.activeChar = aoi;

const reactiveShell = new ReactiveShell({
  leaveBruises: true,
  leaveScars: true,
  triggerCry: true,
  showXRayFlashOnOrganHit: true
}).attach(stage);

const aiShell = new AutonomousShell({ mode: 'passive' }).attach(stage);

mountStudioUI(stage, reactiveShell, aiShell, {
  parent: document.body,
  topBar: document.getElementById('he-top'),
  tip: document.getElementById('he-p'),
  statTxt: document.getElementById('he-stxt'),
  statBar: document.getElementById('he-sbar')
});

window.HoneStudio = { stage, aoi, sora, reactiveShell, aiShell, Character, Stage };
