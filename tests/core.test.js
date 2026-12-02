import test from 'node:test';
import assert from 'node:assert/strict';

import {
  Character,
  Stage,
  VFXSystem,
  GenderRegistry,
  HairRegistry,
  ClothesRegistry,
  AccessoryRegistry,
  JewelryRegistry,
  ExpressionRegistry,
  OrganRegistry,
  MarkRegistry,
  ActionRegistry,
  ReactiveShell,
  easeOutBack,
  easeOutExpo,
  easeInOutCubic,
  ik2,
  resolveTargetPoint,
  math
} from '../src/index.js';
import { renderCharacter } from '../src/body/renderer.js';

function createMockCanvas() {
  if (typeof globalThis.Path2D === 'undefined') {
    globalThis.Path2D = class Path2D { constructor() {} };
  }
  const noop = () => {};
  const mockCtx = new Proxy(
    {
      measureText: t => ({ width: t.length * 6 }),
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop })
    },
    { get: (t, k) => (k in t ? t[k] : noop) }
  );
  return {
    width: 800,
    height: 600,
    getContext: () => mockCtx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
    addEventListener: noop
  };
}

test('Registries expose atomic plug-and-play modules and accept custom plugins', () => {
  assert.ok(GenderRegistry.has('female'));
  assert.ok(GenderRegistry.has('male'));
  assert.ok(GenderRegistry.has('androgynous'));
  assert.ok(HairRegistry.list().length >= 6);
  assert.ok(ClothesRegistry.list().length >= 14);
  assert.ok(AccessoryRegistry.list().length >= 5);
  assert.ok(JewelryRegistry.list().length >= 5);
  assert.ok(ExpressionRegistry.has('smile'));
  assert.ok(ExpressionRegistry.has('cry'));
  assert.ok(OrganRegistry.list().length >= 7);
  assert.ok(MarkRegistry.has('scar'));
  assert.ok(ActionRegistry.has('punch'));

  ExpressionRegistry.register('custom_smirk', { id: 'custom_smirk', label: 'Smirk', blush: 0.2, mouthStyle: 'wink' });
  assert.equal(ExpressionRegistry.get('custom_smirk').label, 'Smirk');
});

test('Character gender morphing, grounded feet, male/female anatomy landmarks & 2.5D yaw', () => {
  const c = new Character({ name: 'Test', gender: 'female' });
  c.solve(0.016, false);
  assert.ok(c.anat.lm.clitoris && c.anat.lm['labia.L'] && c.anat.lm['internal.uterus']);
  // Ankle end must align seamlessly with foot start
  assert.ok(Math.hypot(c.bones['ankle.L'].ex - c.bones['foot.L'].wx, c.bones['ankle.L'].ey - c.bones['foot.L'].wy) < 0.01);

  const femaleBody = c.getEffectiveBody();
  c.setGender('male');
  c.solve(0.016, false);
  const maleBody = c.getEffectiveBody();
  assert.ok(maleBody.sh > femaleBody.sh);
  assert.ok(maleBody.bust < femaleBody.bust);
  assert.ok(c.anat.lm.penis && c.anat.lm.glans && c.anat.lm.scrotum && c.anat.lm['internal.prostate'] && c.anat.lm['internal.testes']);

  c.setFemininity(0.5);
  const midBody = c.getEffectiveBody();
  assert.ok(midBody.bust > maleBody.bust && midBody.bust < femaleBody.bust);

  for (const yaw of [-180, -120, -90, -45, 0, 35, 90, 145, 180]) {
    c.setYaw(yaw);
    c.solve(0.016, false);
    assert.ok(Number.isFinite(c.bones.head.wx));
    assert.ok(Number.isFinite(c.bones.pelvis.wy));
    assert.ok(c.anat.lm['internal.heart']);
    assert.ok(c.anat.lm['internal.liver']);
    assert.ok(c.anat.lm['internal.stomach']);
    assert.ok(c.anat.lm['internal.brain']);
  }
});

test('IK solver clamps cleanly near full reach without NaN', () => {
  const up = { wx: 0, wy: 0, pRot: 0, bRot: 0, min: -165, max: 165 };
  const el = { bRot: 0, min: -138, max: 138 };
  const res = ik2(up, el, 50, 45, 500, 500, 1, -138, 138);
  assert.ok(Number.isFinite(res.u));
  assert.ok(Number.isFinite(res.l));
});

test('Targeted punch & kick reach target geometry, emit impacts, and ReactiveShell handles wounds/scars', () => {
  const mockCanvas = createMockCanvas();
  const aoi = new Character({ name: 'Aoi', x: -80, gender: 'female' });
  const ren = new Character({ name: 'Ren', x: 80, gender: 'male' });
  const stage = aoi.mount(mockCanvas, { interactive: false, autoStart: false });
  ren.mount(mockCanvas);
  stage.activeChar = aoi;

  const liverPt = resolveTargetPoint(ren, 'internal.liver');
  assert.equal(liverPt.organId, 'internal.liver');

  const shell = new ReactiveShell({ leaveBruises: true, leaveScars: true, scarThreshold: 0.7, triggerCry: false }).attach(stage);
  const impacts = [];
  stage.on('impact', ev => impacts.push(ev));

  // Punch test
  aoi.perform('punch', { target: ren, part: 'internal.liver', power: 0.95 });
  for (let i = 0; i < 40; i++) stage.renderFrame(0.02);

  assert.equal(impacts.length, 1);
  assert.equal(impacts[0].organId, 'internal.liver');
  assert.ok(ren.marks.some(m => m.type === 'scar'));
  assert.ok(ren.getOrganState('internal.liver').damage > 0);

  // Kick test
  ren.perform('kick', { target: aoi, part: 'abdomen', power: 0.95 });
  for (let i = 0; i < 45; i++) stage.renderFrame(0.02);
  assert.equal(impacts.length, 2);
  assert.equal(impacts[1].type, 'kick');
  assert.ok(aoi.marks.some(m => m.type === 'bruise' || m.type === 'scratch' || m.type === 'scar'));

  // Detach outer shell -> core punch emits impact without forcing marks
  ren.clearMarks();
  shell.detach();
  aoi.perform('punch', { target: ren, part: 'face.cheek.L', power: 0.95 });
  for (let i = 0; i < 40; i++) stage.renderFrame(0.02);
  assert.equal(ren.marks.length, 0);

  stage.destroy();
});

test('Real-time pelvis-to-pelvis contact triggers contact event and ReactiveShell emotional response', () => {
  const mockCanvas = createMockCanvas();
  const aoi = new Character({ name: 'Aoi', x: -120, gender: 'female', eq: { bra: 0, pan: 0, top: 0, sk: 0, sck: 0, shoe: 0, acc: 0 } });
  const ren = new Character({ name: 'Ren', x: 120, gender: 'male', eq: { bra: 0, pan: 0, top: 0, sk: 0, sck: 0, shoe: 0, acc: 0 } });
  const stage = aoi.mount(mockCanvas, { interactive: false, autoStart: false });
  ren.mount(mockCanvas);
  stage.activeChar = aoi;

  const shell = new ReactiveShell({ reactToContacts: true, speakOnTouch: true }).attach(stage);
  const contacts = [];
  stage.on('contact', ev => contacts.push(ev));

  // Move characters apart -> zero contacts
  stage.renderFrame(0.016);
  assert.equal(contacts.length, 0);

  // Move characters together so pelvises overlap!
  aoi.x = -8;
  ren.x = 8;
  stage.renderFrame(0.016);

  const pubisTouch = contacts.find(ev => ev.zoneA === 'pubis' && ev.zoneB === 'pubis');
  assert.ok(pubisTouch, 'Expected pubis-to-pubis contact event');
  assert.ok(aoi.arousal > 0 && ren.arousal > 0, 'ReactiveShell should raise arousal on contact');
  assert.ok(aoi.blushB > 0 && ren.blushB > 0, 'ReactiveShell should raise blush on contact');
  assert.equal(aoi.react.expr, 'flustered');
  assert.ok(ren.react.speech?.text, 'ReactiveShell should generate reaction dialogue');

  // Detaching outer shell keeps contact event pure without forced arousal/speech
  const c2 = new Character({ name: 'C1', x: -5, gender: 'female' });
  const c3 = new Character({ name: 'C2', x: 5, gender: 'male' });
  shell.detach();
  stage.remove(aoi).remove(ren).add(c2, c3);
  contacts.length = 0;
  stage.renderFrame(0.016);
  assert.ok(contacts.length > 0, 'Core contact detection still fires');
  assert.equal(c2.arousal, 0, 'Without outer shell, contact does not force arousal');

  stage.destroy();
});

test('VFXSystem supports all combat & romantic anime particle kinds, ambient emitter & camera shake', () => {
  const vfx = new VFXSystem();
  const kinds = ['arc', 'starburst', 'ring', 'spark', 'shield', 'anger', 'petal', 'sparkle', 'heart', 'aura'];
  for (const kind of kinds) {
    const p = vfx.spawn({ kind, x: 10, y: 20, vx: 60, vy: -30 });
    assert.ok(p && p.kind === kind);
  }
  assert.equal(vfx.particles.length, kinds.length);

  const mockCanvas = createMockCanvas();
  const ctx = mockCanvas.getContext('2d');
  vfx.step(0.05, false);
  vfx.render(ctx, 1, 'back');
  vfx.render(ctx, 1, 'front');
  vfx.render(ctx, 1, 'all');

  const stage = new Stage(mockCanvas, { interactive: false, autoStart: false, ambientVFX: true });
  stage.shakeCamera(8, 0.25);
  assert.ok(stage.shakeTimer > 0 && stage.shakeIntensity >= 8);
  for (let i = 0; i < 20; i++) stage.renderFrame(0.05);
  assert.ok(stage.vfx.some(p => p.kind === 'petal' || p.kind === 'sparkle'), 'Ambient VFX should emit sakura petals or sparkles');
  assert.equal(stage.shakeTimer, 0, 'Camera shake should decay cleanly to 0');

  stage.destroy();
});

test('Eased combat actions (punch, kick, dodge, block) spawn smear/shield VFX, camera shake & events', () => {
  assert.equal(easeOutExpo(0), 0);
  assert.equal(easeOutExpo(1), 1);
  assert.ok(easeOutBack(0.75) > 1);
  assert.equal(easeInOutCubic(0.5), 0.5);

  for (const id of ['dodge', 'block', 'hug', 'hold_hands', 'confess', 'comfort', 'lean_shoulder']) {
    assert.ok(ActionRegistry.has(id), `Expected ActionRegistry to contain ${id}`);
  }

  const mockCanvas = createMockCanvas();
  const aoi = new Character({ name: 'Aoi', x: -75, gender: 'female' });
  const ren = new Character({ name: 'Ren', x: 75, gender: 'male' });
  const stage = aoi.mount(mockCanvas, { interactive: false, autoStart: false });
  ren.mount(mockCanvas);
  stage.activeChar = aoi;

  const seenKinds = new Set();
  const origSpawn = stage.vfxSystem.spawn.bind(stage.vfxSystem);
  stage.vfxSystem.spawn = obj => {
    if (obj?.kind) seenKinds.add(obj.kind);
    return origSpawn(obj);
  };

  const dodges = [];
  const blocks = [];
  stage.on('dodge', ev => dodges.push(ev));
  stage.on('block', ev => blocks.push(ev));

  let maxShakeSeen = 0;
  aoi.perform('punch', { target: ren, part: 'face.cheek.L', power: 0.9 });
  for (let i = 0; i < 24; i++) {
    stage.renderFrame(0.02);
    maxShakeSeen = Math.max(maxShakeSeen, stage.shakeTimer);
  }
  assert.ok(seenKinds.has('arc'), 'Punch should spawn smear arc VFX');
  assert.ok(seenKinds.has('starburst'), 'Punch impact should spawn starburst VFX');
  assert.ok(maxShakeSeen > 0, 'Punch impact should trigger camera shake');

  // Finish punch then test kick, dodge & block
  for (let i = 0; i < 25; i++) stage.renderFrame(0.02);
  seenKinds.clear();
  maxShakeSeen = 0;
  ren.perform('kick', { target: aoi, part: 'abdomen', power: 0.95 });
  for (let i = 0; i < 45; i++) {
    stage.renderFrame(0.02);
    maxShakeSeen = Math.max(maxShakeSeen, stage.shakeTimer);
  }
  assert.ok(seenKinds.has('arc'), 'Kick should spawn smear arc VFX');
  assert.ok(seenKinds.has('starburst'), 'Kick impact should spawn starburst VFX');
  assert.ok(maxShakeSeen > 0, 'Kick impact should trigger camera shake');

  ren.perform('dodge', { target: aoi });
  for (let i = 0; i < 30; i++) stage.renderFrame(0.02);
  assert.equal(dodges.length, 1);
  assert.ok(seenKinds.has('spark'), 'Dodge should spawn speed-line sparks');

  ren.perform('block', { target: aoi });
  for (let i = 0; i < 40; i++) stage.renderFrame(0.02);
  assert.equal(blocks.length, 1);
  assert.ok(seenKinds.has('shield'), 'Block should spawn blue parry shield burst');

  stage.destroy();
});

test('Affectionate actions (hug, hold_hands, confess, comfort, lean_shoulder) emit affection events and ReactiveShell responds', () => {
  const mockCanvas = createMockCanvas();
  const aoi = new Character({ name: 'Aoi', x: -70, gender: 'female' });
  const ren = new Character({ name: 'Ren', x: 70, gender: 'male' });
  const stage = aoi.mount(mockCanvas, { interactive: false, autoStart: false, lang: 'en' });
  ren.mount(mockCanvas);

  const shell = new ReactiveShell({ speakOnTouch: true }).attach(stage);
  const affections = [];
  const seenKinds = new Set();
  const origSpawn = stage.vfxSystem.spawn.bind(stage.vfxSystem);
  stage.vfxSystem.spawn = obj => {
    if (obj?.kind) seenKinds.add(obj.kind);
    return origSpawn(obj);
  };
  stage.on('affection', ev => affections.push(ev));

  // Pre-add tears to target to verify comfort clears crying state
  ren.addMark({ type: 'tears', boneId: 'head' });
  ren.react.expr = 'cry';

  for (const actId of ['hug', 'hold_hands', 'confess', 'comfort', 'lean_shoulder']) {
    aoi.perform(actId, { target: ren });
    for (let i = 0; i < 65; i++) stage.renderFrame(0.05);
    assert.ok(Number.isFinite(aoi.bones.head.wx) && Number.isFinite(ren.bones.head.wx), `${actId} produced valid transforms`);
  }

  assert.deepEqual(
    affections.map(a => a.type),
    ['hug', 'hold_hands', 'confess', 'comfort', 'lean_shoulder']
  );
  assert.ok(affections.every(a => a.actor === aoi && a.target === ren && Array.isArray(a.worldPos)));
  assert.equal(ren.marks.some(m => m.type === 'tears'), false, 'Comfort should clear tears marks');
  assert.ok(seenKinds.has('petal') && seenKinds.has('sparkle') && seenKinds.has('heart') && seenKinds.has('aura'));
  assert.ok(ren.react.speech?.text, 'ReactiveShell should generate affectionate bilingual speech');
  assert.ok(ren.blushB > 0);

  // Detach outer shell -> core affection event still fires without forced speech
  shell.detach();
  ren.react.speech = null;
  aoi.perform('hug', { target: ren });
  for (let i = 0; i < 60; i++) stage.renderFrame(0.05);
  assert.equal(affections.length, 6);
  assert.equal(ren.react.speech, null, 'Without outer shell, affection does not force dialogue');

  stage.destroy();
});

test('Anatomical joint limits, 2.5D pitch foreshortening, and hair cranium anchor across yaw & thorax tilt', () => {
  const c = new Character({ name: 'TestHair', gender: 'female' });
  c.solve(0.016, false);

  assert.equal(c.bones.head.min, -28);
  assert.equal(c.bones.head.max, 28);
  assert.equal(c.bones['clavicle.L'].min, -10);
  assert.equal(c.bones['clavicle.L'].max, 10);

  c.setPitch(-25);
  c.solve(0.016, false);
  const headYUp = c.bones.head.wy;
  const footYUp = c.bones['foot.L'].ey;

  c.setPitch(25);
  c.solve(0.016, false);
  const headYDown = c.bones.head.wy;
  const footYDown = c.bones['foot.L'].ey;

  assert.notEqual(Math.round(headYUp * 10), Math.round(headYDown * 10), 'Pitch should visibly shift head vertical projection');
  assert.notEqual(Math.round(footYUp * 10), Math.round(footYDown * 10), 'Pitch should visibly foreshorten lower limbs');

  c.setPitch(0);
  for (const yaw of [0, 90, -180]) {
    c.setYaw(yaw);
    c.uo.thorax = { rot: yaw === -180 ? 20 : 0 };
    c.solve(0.016, false);
    const hb = c.bones.hairBack0;
    const hd = c.bones.head;
    const dist = Math.hypot(hb.wx - hd.wx, hb.wy - hd.wy);
    assert.ok(dist < 65, `hairBack0 origin must stay anchored to head at yaw=${yaw} (got dist=${dist.toFixed(2)})`);
  }
});

test('Head punch isolates head X-Ray layer on target, puts marks on target, and suppresses passive contact', () => {
  const mockCanvas = createMockCanvas();
  const aoi = new Character({ name: 'Aoi', x: -55, gender: 'female' });
  const ren = new Character({ name: 'Ren', x: 55, gender: 'male' });
  const stage = aoi.mount(mockCanvas, { interactive: false, autoStart: false });
  ren.mount(mockCanvas);
  stage.activeChar = aoi;

  const shell = new ReactiveShell({ reactToContacts: true, leaveBruises: true, leaveScars: true, triggerCry: false }).attach(stage);
  const contactsDuringAction = [];
  stage.on('contact', ev => {
    if (aoi.actionState || ren.actionState) contactsDuringAction.push(ev);
  });

  aoi.perform('punch', { target: ren, part: 'head.crown', power: 0.95 });
  for (let i = 0; i < 16; i++) stage.renderFrame(0.02);

  assert.equal(ren.xr.body, 1, 'Head punch impact should flash X-Ray on target');
  assert.ok(ren.xr.layers.has('nervous') || ren.xr.layers.has('skeleton'), 'Head X-Ray should enable nervous or skeleton layer');
  assert.equal(ren.xr.layers.has('digestive'), false, 'Head punch must not turn on digestive X-Ray');
  assert.equal(ren.xr.layers.has('reproductive'), false, 'Head punch must not turn on reproductive X-Ray');
  assert.ok(ren.marks.length > 0, 'Target should receive impact mark');
  assert.equal(aoi.marks.length, 0, 'Actor must not receive impact mark');
  assert.ok(contactsDuringAction.length > 0, 'Core contact events still emit when combatants close distance');
  assert.equal(aoi.arousal, 0, 'ReactiveShell must suppress passive contact arousal during active combat actions');
  assert.equal(ren.arousal, 0, 'ReactiveShell must suppress passive contact arousal on target during combat');
  assert.notEqual(ren.react.expr, 'flustered', 'Combat target must not switch to flustered contact expression');

  stage.destroy();
});

test('High-kick hip continuity avoids dangling pelvic flap and renders cleanly across 2.5D yaw angles', () => {
  const mockCanvas = createMockCanvas();
  const ctx = mockCanvas.getContext('2d');
  const c = new Character({ name: 'HighKick', gender: 'female' });
  c.uo['thigh.L'] = { rot: 95 };
  for (let i = 0; i < 6; i++) c.solve(0.05, false);

  const b = c.getEffectiveBody();
  const H = b.H;
  const rHipOut = 0.242 * H * b.hip * (b.limbThickness || 1);
  const expectedThighRoot = math.toW(c.bones['thigh.L'], -rHipOut, 0);
  const rootErr = Math.hypot(c.contour.torsoL[6][0] - expectedThighRoot[0], c.contour.torsoL[6][1] - expectedThighRoot[1]);
  assert.ok(rootErr < 1.0, `Expected torsoL[6] to match thigh.L outer root within 1px (got ${rootErr.toFixed(2)})`);

  // Verify monotonic waist -> hip -> thighOutRoot progression (no hairpin spike)
  const [p4, p5, p6] = [c.contour.torsoL[4], c.contour.torsoL[5], c.contour.torsoL[6]];
  const dot = (p5[0] - p4[0]) * (p6[0] - p5[0]) + (p5[1] - p4[1]) * (p6[1] - p5[1]);
  assert.ok(dot > 0, `Expected monotonic hip-to-thigh curve without hairpin reversal (dot=${dot.toFixed(2)})`);

  for (const yaw of [0, 45, 90, -180]) {
    c.setYaw(yaw);
    const dyn = c.solve(0.05, false);
    renderCharacter(ctx, c, dyn, { col: '255,220,190', alpha: 0.7 }, 1);
    assert.ok(Number.isFinite(c.bones.head.wx));
    assert.ok(Number.isFinite(c.contour.torsoL[5][0]));
  }

  // 3/4 view (Yaw 32°) standing check: shoulders & hip-thigh roots stay flush with torso
  c.uo = {};
  c.setYaw(32);
  for (let i = 0; i < 8; i++) c.solve(0.05, false);
  const shErrL = Math.hypot(c.contour.torsoL[2][0] - c.bones['shoulder.L'].wx, c.contour.torsoL[2][1] - c.bones['shoulder.L'].wy);
  const shErrR = Math.hypot(c.contour.torsoR[2][0] - c.bones['shoulder.R'].wx, c.contour.torsoR[2][1] - c.bones['shoulder.R'].wy);
  assert.ok(shErrL < 8 && shErrR < 8, `Expected 3/4 shoulders flush with torso (got L=${shErrL.toFixed(2)}, R=${shErrR.toFixed(2)})`);
  const thRootL = math.toW(c.bones['thigh.L'], -rHipOut, 0);
  const thRootR = math.toW(c.bones['thigh.R'], rHipOut, 0);
  const hipErrL = Math.hypot(c.contour.torsoL[6][0] - thRootL[0], c.contour.torsoL[6][1] - thRootL[1]);
  const hipErrR = Math.hypot(c.contour.torsoR[6][0] - thRootR[0], c.contour.torsoR[6][1] - thRootR[1]);
  assert.ok(hipErrL < 1.5 && hipErrR < 1.5, `Expected 3/4 hip-to-thigh roots flush (got L=${hipErrL.toFixed(2)}, R=${hipErrR.toFixed(2)})`);
});

test('Keyboard locomotion controls move X, jump/land, crouch, rotate yaw, and resolve nearest target', () => {
  const mockCanvas = createMockCanvas();
  const aoi = new Character({ name: 'Aoi', x: -80, gender: 'female' });
  const ren = new Character({ name: 'Ren', x: 90, gender: 'male' });
  const stage = aoi.mount(mockCanvas, { interactive: false, autoStart: false });
  ren.mount(mockCanvas);
  stage.activeChar = aoi;

  const x0 = aoi.x;
  stage.keys.add('KeyD');
  for (let i = 0; i < 10; i++) stage.renderFrame(0.03);
  assert.ok(aoi.x > x0 + 25, `Expected KeyD to walk right (x0=${x0}, x=${aoi.x})`);
  assert.ok(aoi.loco.walkWeight > 0.2, 'Walking should raise loco.walkWeight');
  stage.keys.delete('KeyD');

  // Jump
  stage.keys.add('KeyW');
  stage.renderFrame(0.03);
  stage.keys.delete('KeyW');
  assert.ok(aoi.loco.jumpY > 0, 'KeyW should launch jumpY upward');
  const peakJump = aoi.loco.jumpY;
  for (let i = 0; i < 35; i++) stage.renderFrame(0.03);
  assert.ok(peakJump > 5, 'Jump peak should lift character off ground');
  assert.equal(aoi.loco.jumpY, 0, 'Character should land cleanly back at jumpY=0');

  // Crouch
  stage.keys.add('KeyS');
  for (let i = 0; i < 12; i++) stage.renderFrame(0.03);
  assert.ok(aoi.loco.crouch > 0.3, 'KeyS should blend crouch stance');
  stage.keys.delete('KeyS');

  // Rotate yaw with KeyQ
  const yaw0 = aoi.yaw;
  stage.keys.add('KeyQ');
  for (let i = 0; i < 6; i++) stage.renderFrame(0.03);
  assert.notEqual(Math.round(aoi.yaw), Math.round(yaw0), 'KeyQ should smoothly rotate yaw');
  stage.keys.delete('KeyQ');

  // Nearest target check & action
  assert.equal(stage._nearestTarget(aoi), ren);
  aoi.perform('kick', { target: stage._nearestTarget(aoi), part: 'abdomen', power: 0.9 });
  for (let i = 0; i < 20; i++) stage.renderFrame(0.02);
  assert.ok(stage.actions.active.size >= 0);

  stage.destroy();
});
