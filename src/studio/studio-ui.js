import {
  PaletteRegistry,
  GenderRegistry,
  PoseRegistry,
  ExpressionRegistry,
  HairRegistry,
  ClothesRegistry,
  getClothesBySlot,
  AccessoryRegistry,
  JewelryRegistry,
  ORGAN_LAYERS,
  TARGETABLE_PARTS,
  IK,
  ik2,
  ZONE_NAMES
} from '../index.js';

/**
 * Mounts the 5-tab Studio control panel alongside the Stage canvas.
 * Completely optional outer layer — core library needs none of this DOM.
 */
export function mountStudioUI(stage, reactiveShell, aiShell, dom = {}) {
  const {
    parent = document.body,
    topBar = document.getElementById('he-top'),
    tip = document.getElementById('he-p'),
    statTxt = document.getElementById('he-stxt'),
    statBar = document.getElementById('he-sbar')
  } = dom;

  const mk = (t, c, x) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (x !== undefined) e.textContent = x;
    return e;
  };

  // Top bar buttons
  const bHud = document.getElementById('btn-hud');
  const bMode = document.getElementById('btn-mode');
  const bIk = document.getElementById('btn-ik');
  const bFlip = document.getElementById('btn-flip');
  const bArmZ = document.getElementById('btn-armz');
  const bPin = document.getElementById('btn-pin');
  const bRcam = document.getElementById('btn-rcam');
  const bTcol = document.getElementById('btn-tcol');

  if (bTcol && topBar) {
    bTcol.onclick = () => {
      topBar.classList.toggle('mini');
      bTcol.textContent = topBar.classList.contains('mini') ? '▾' : '▴';
    };
  }

  const modeOrder = [
    ['pose', '🦴 Pose (IK)'],
    ['interact', '💖 Tương tác'],
    ['orbit', '🔄 Xoay 2.5D']
  ];
  if (bMode) {
    bMode.onclick = () => {
      const idx = (modeOrder.findIndex(x => x[0] === stage.mode) + 1) % modeOrder.length;
      stage.mode = modeOrder[idx][0];
      stage.hoveredJoint = null;
      stage.selectedJoint = null;
      bMode.textContent = modeOrder[idx][1];
      bMode.classList.toggle('on', stage.mode !== 'interact');
      bMode.classList.toggle('alt', stage.mode === 'pose');
      updateStatus();
    };
  }

  if (bIk) {
    bIk.onclick = () => {
      stage.ikEnabled = !stage.ikEnabled;
      bIk.textContent = stage.ikEnabled ? 'IK: Bật' : 'FK: Tự do';
      bIk.classList.toggle('on', stage.ikEnabled);
    };
  }

  if (bFlip) {
    bFlip.onclick = () => {
      const c = stage.activeChar;
      if (!c || !c.bones) return;
      stage.pushUndo();
      const sel = stage.selectedJoint || 'palm.L';
      const isArm = /arm|elbow|wrist|palm/i.test(sel);
      const isR = sel.endsWith('.R');
      const sideTag = isR ? 'R' : 'L';
      if (isArm) {
        if (isR) c.flipIK.armR *= -1;
        else c.flipIK.armL *= -1;
        const up = c.bones[`upperArm.${sideTag}`], el = c.bones[`elbow.${sideTag}`], wr = c.bones[`wrist.${sideTag}`];
        const flip = (isR ? c.flipIK.armR : c.flipIK.armL) * (isR ? 1 : -1);
        const curRot = c.uo[`elbow.${sideTag}`]?.rot ?? 0;
        if (Math.abs(curRot) < 14) {
          c.uo[`elbow.${sideTag}`] = { ...c.uo[`elbow.${sideTag}`], rot: flip * 36 };
          c.uo[`upperArm.${sideTag}`] = { ...c.uo[`upperArm.${sideTag}`], rot: (c.uo[`upperArm.${sideTag}`]?.rot ?? 0) - flip * 18 };
        } else {
          const bd = (c.viewProj?.profileBlend > 0.55 ? -1 : isR ? 1 : -1) * (isR ? c.flipIK.armR : c.flipIK.armL);
          const ik = ik2(up, el, up.len, el.len, wr.ex, wr.ey, bd, -138, 138);
          c.uo[`upperArm.${sideTag}`] = { ...c.uo[`upperArm.${sideTag}`], rot: ik.u };
          c.uo[`elbow.${sideTag}`] = { ...c.uo[`elbow.${sideTag}`], rot: ik.l };
        }
      } else {
        if (isR) c.flipIK.legR *= -1;
        else c.flipIK.legL *= -1;
        const th = c.bones[`thigh.${sideTag}`], kn = c.bones[`knee.${sideTag}`], an = c.bones[`ankle.${sideTag}`];
        const flip = (isR ? c.flipIK.legR : c.flipIK.legL) * (isR ? 1 : -1);
        const curRot = c.uo[`knee.${sideTag}`]?.rot ?? 0;
        if (c.viewProj?.profileBlend > 0.55 && Math.abs(curRot) < 15) {
          c.uo[`knee.${sideTag}`] = { ...c.uo[`knee.${sideTag}`], rot: flip * 42 };
          c.uo[`thigh.${sideTag}`] = { ...c.uo[`thigh.${sideTag}`], rot: (c.uo[`thigh.${sideTag}`]?.rot ?? 0) - flip * 22 };
        } else {
          const bd = (c.viewProj?.profileBlend > 0.55 ? 1 : isR ? 1 : -1) * (isR ? c.flipIK.legR : c.flipIK.legL);
          const ik = ik2(th, kn, th.len, kn.len, an.ex, an.ey, bd, kn.min, kn.max);
          c.uo[`thigh.${sideTag}`] = { ...c.uo[`thigh.${sideTag}`], rot: ik.u };
          c.uo[`knee.${sideTag}`] = { ...c.uo[`knee.${sideTag}`], rot: ik.l };
        }
      }
      updateStatus();
    };
  }

  const armLayers = [['auto', '✋ Lớp tay: Tự động'], ['front', '✋ Lớp tay: Trước'], ['back', '✋ Lớp tay: Sau']];
  if (bArmZ) {
    bArmZ.onclick = () => {
      const c = stage.activeChar;
      if (!c) return;
      const idx = (armLayers.findIndex(x => x[0] === c.armLayer) + 1) % armLayers.length;
      c.armLayer = armLayers[idx][0];
      syncUI();
    };
  }
  if (bPin) {
    bPin.onclick = () => {
      const c = stage.activeChar;
      if (!c) return;
      c.footPin = !c.footPin;
      c.pinnedFeet = { L: null, R: null };
      syncUI();
    };
  }
  if (bRcam) bRcam.onclick = () => stage.resetCamera();

  // Sidebar Studio Panel
  const ui = mk('aside');
  ui.id = 'he-u';
  if (typeof innerWidth !== 'undefined' && innerWidth < 760) ui.classList.add('col');
  if (bHud) {
    bHud.onclick = () => {
      ui.classList.toggle('col');
      setTimeout(() => stage._rsz?.(), 260);
    };
  }

  const tabBar = mk('div', 'htabs');
  const body = mk('div', 'hbody');
  const panes = [];
  ['Nhân vật', 'Trang phục', 'Hành động', 'Giải phẫu', 'Cảnh'].forEach((title, idx) => {
    const t = mk('button', 'htab' + (idx === 0 ? ' on' : ''), title);
    const p = mk('div', 'hpane' + (idx === 0 ? ' on' : ''));
    t.onclick = () => {
      tabBar.querySelectorAll('.htab').forEach(x => x.classList.remove('on'));
      panes.forEach(x => x.classList.remove('on'));
      t.classList.add('on');
      p.classList.add('on');
    };
    tabBar.appendChild(t);
    body.appendChild(p);
    panes.push(p);
  });
  ui.append(tabBar, body);

  const box = (pane, t) => {
    const b = mk('div', 'hb');
    b.appendChild(mk('div', 'ht', t));
    pane.appendChild(b);
    return b;
  };
  const aSel = (p, l, op, fn) => {
    const r = mk('div', 'hr');
    r.appendChild(mk('label', '', l));
    const s = mk('select');
    op.forEach(([v, t]) => {
      const o = mk('option', '', t);
      o.value = v;
      s.appendChild(o);
    });
    s.onchange = () => fn(s.value);
    r.appendChild(s);
    p.appendChild(r);
    return s;
  };
  const aRng = (p, l, mn, mx, st, vl, fn) => {
    const r = mk('div', 'hr');
    r.appendChild(mk('label', '', l));
    const i = mk('input');
    i.type = 'range';
    i.min = mn;
    i.max = mx;
    i.step = st;
    i.value = vl;
    const sp = mk('span', '', Number(vl).toFixed(2));
    i.oninput = () => {
      const v = +i.value;
      sp.textContent = v.toFixed(2);
      fn(v);
    };
    r.append(i, sp);
    p.appendChild(r);
    return { r, i, sp };
  };

  /* --- TAB 1: NHÂN VẬT, GIỚI TÍNH & XOAY 2.5D --- */
  const bE = box(panes[0], 'Quản lý Nhân vật');
  const rS = mk('div', 'hr'), sC = mk('select'), bA = mk('button', '', '+ Thêm'), bD = mk('button', '', 'Xóa');
  bA.style.flex = '0.5';
  bD.style.flex = '0.4';
  rS.append(sC, bA, bD);
  bE.appendChild(rS);
  const spawnPresets = [
    { name: 'Ren', gender: 'male', pal: 'obsidian_crimson', pose: 'guard' },
    { name: 'Hana', gender: 'female', pal: 'silver_crimson', pose: 'arch', hairStyle: 'bun' },
    { name: 'Yuki', gender: 'female', pal: 'sakura_ivory', pose: 'stand', hairStyle: 'long_wave' },
    { name: 'Kaito', gender: 'male', pal: 'midnight_sapphire', pose: 'walkReady' }
  ];
  bA.onclick = () => {
    const n = stage.characters.length;
    stage.spawn(spawnPresets[n % spawnPresets.length]);
    syncUI();
  };
  bD.onclick = () => {
    if (stage.characters.length > 1 && stage.activeChar) {
      stage.remove(stage.activeChar);
      syncUI();
    }
  };
  sC.onchange = () => {
    stage.activeChar = stage.get(sC.value) || stage.activeChar;
    stage.selectedJoint = null;
    stage.hoveredJoint = null;
    syncUI();
  };

  const bGen = box(panes[0], 'Giới tính & Biến hình (Morph)');
  const sGen = aSel(bGen, 'Giới tính', GenderRegistry.values().map(g => [g.id, g.label]), v => {
    stage.activeChar?.setGender(v, true);
    syncUI();
  });
  const rFem = aRng(bGen, 'Nữ tính', 0, 1, 0.02, 1, v => {
    stage.activeChar?.setFemininity(v);
  });

  const bV = box(panes[0], 'Xoay 2.5D & Camera');
  const updateViewButtons = yaw => {
    const ay = Math.abs(yaw);
    const activeV = ay < 16 ? 'front' : ay < 68 ? '3/4' : ay < 118 ? 'side' : 'back';
    rV.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === activeV));
  };
  const rYaw = aRng(bV, 'Xoay Yaw°', -180, 180, 1, 0, v => {
    stage.activeChar?.setYaw(v);
    updateViewButtons(v);
    updateStatus();
  });
  const rPitch = aRng(bV, 'Ngẩng Pitch°', -30, 30, 1, 0, v => {
    stage.activeChar?.setPitch(v);
  });
  const rV = mk('div', 'hr'), rZ = mk('div', 'hr');
  [['front', 'Trước'], ['3/4', '3/4'], ['side', 'Nghiêng'], ['back', 'Sau']].forEach(([v, t]) => {
    const b = mk('button', '', t);
    b.dataset.v = v;
    b.onclick = () => {
      stage.selectedJoint = null;
      stage.hoveredJoint = null;
      stage.activeChar?.setView(v);
      syncUI();
    };
    rV.appendChild(b);
  });
  [['full', 'Toàn thân'], ['upper', 'Ngực/Trên'], ['pelvis', 'Hạ bộ'], ['face', 'Mặt']].forEach(([z, t]) => {
    const b = mk('button', '', t);
    b.dataset.z = z;
    b.onclick = () => {
      stage.zoom = z;
      stage.resetCamera();
      syncUI();
    };
    rZ.appendChild(b);
  });
  bV.append(rV, rZ);

  const bSt = box(panes[0], 'Tư thế · Biểu cảm · Bảng màu');
  const sP = aSel(bSt, 'Tư thế', PoseRegistry.values().map(p => [p.id, p.label]), v => {
    stage.pushUndo();
    stage.selectedJoint = null;
    stage.hoveredJoint = null;
    stage.activeChar?.setPose(v);
  });
  const sE = aSel(bSt, 'Biểu cảm', ExpressionRegistry.values().map(e => [e.id, e.label]), v => stage.activeChar?.setExpression(v));
  const sPl = aSel(bSt, 'Bảng màu', PaletteRegistry.entries().map(([id, p]) => [id, p.label || id]), v => stage.activeChar?.setPalette(v));

  const rAr = mk('div', 'hr');
  rAr.appendChild(mk('label', '', 'Cảm xúc'));
  const mAr = mk('div', 'meter'), mBar = mk('i');
  mAr.appendChild(mBar);
  const sAr = mk('span', '', '0%');
  rAr.append(mAr, sAr);
  bSt.appendChild(rAr);

  /* --- TAB 2: TRANG PHỤC, TÓC, PHỤ KIỆN & TRANG SỨC --- */
  const bO = box(panes[1], 'Đồ mặc nhanh & Kiểu dáng');
  const rPr = mk('div', 'hr');
  [
    ['Đủ đồ', [1, 1, 1, 1, 1, 1, 1]],
    ['Đồ lót', [1, 1, 0, 0, 1, 1, 1]],
    ['Trần (Giải phẫu)', [0, 0, 0, 0, 0, 0, 0]]
  ].forEach(([t, a]) => {
    const b = mk('button', '', t);
    b.onclick = () => {
      if (!stage.activeChar) return;
      const [bra, pan, top, sk, sck, shoe, acc] = a;
      stage.activeChar.setOutfit({ bra, pan, top, sk, sck, shoe, acc });
      syncUI();
    };
    rPr.appendChild(b);
  });
  bO.appendChild(rPr);

  const sHr = aSel(bO, 'Kiểu tóc', HairRegistry.values().map(h => [h.id, h.name]), v => stage.activeChar?.setHair(v));
  const sTp = aSel(bO, 'Áo trên', getClothesBySlot('top').map(c => [c.id, c.name]), v => stage.activeChar?.setOutfit({ top: v }));
  const sBt = aSel(bO, 'Quần/Váy', getClothesBySlot('bottom').map(c => [c.id, c.name]), v => stage.activeChar?.setOutfit({ bottom: v }));
  const sSck = aSel(bO, 'Tất', getClothesBySlot('socks').map(c => [c.id, c.name]), v => stage.activeChar?.setOutfit({ socks: v }));
  const sSh = aSel(bO, 'Giày', getClothesBySlot('shoes').map(c => [c.id, c.name]), v => stage.activeChar?.setOutfit({ shoes: v }));

  const bOp = box(panes[1], 'Độ đục & Bật/Tắt Lớp đồ');
  const rTpO = aRng(bOp, 'Độ đục áo', 0.05, 1, 0.02, 1, v => { if (stage.activeChar) stage.activeChar.topOp = v; });
  const rSkO = aRng(bOp, 'Độ đục váy/quần', 0.05, 1, 0.02, 1, v => { if (stage.activeChar) stage.activeChar.skirtOp = v; });
  const rUo = aRng(bOp, 'Độ đục đồ lót', 0.1, 1, 0.02, 1, v => { if (stage.activeChar) stage.activeChar.underOp = v; });
  const rSo = aRng(bOp, 'Độ đục tất', 0.15, 1, 0.02, 0.94, v => { if (stage.activeChar) stage.activeChar.sockOp = v; });

  const gEq = mk('div', 'hg'), chks = {};
  [['bra', 'Áo lót'], ['pan', 'Quần lót'], ['top', 'Áo trên'], ['sk', 'Váy/Quần'], ['sck', 'Tất'], ['shoe', 'Giày'], ['acc', 'Phụ kiện']].forEach(([k, t]) => {
    const l = mk('label', 'hc'), c = mk('input');
    c.type = 'checkbox';
    c.checked = true;
    c.onchange = () => { if (stage.activeChar) stage.activeChar.eq[k] = c.checked ? 1 : 0; };
    l.append(c, document.createTextNode(' ' + t));
    gEq.appendChild(l);
    chks[k] = c;
  });
  bOp.appendChild(gEq);

  const bAcc = box(panes[1], 'Phụ kiện & Trang sức (Plug-and-Play)');
  const gAcc = mk('div', 'hg'), accChks = {}, jewChks = {};
  AccessoryRegistry.values().forEach(a => {
    const l = mk('label', 'hc'), c = mk('input');
    c.type = 'checkbox';
    c.onchange = () => stage.activeChar?.equipAccessory(a.id, c.checked);
    l.append(c, document.createTextNode(' ' + a.name));
    gAcc.appendChild(l);
    accChks[a.id] = c;
  });
  JewelryRegistry.values().forEach(j => {
    const l = mk('label', 'hc'), c = mk('input');
    c.type = 'checkbox';
    c.onchange = () => stage.activeChar?.equipJewelry(j.id, c.checked);
    l.append(c, document.createTextNode(' ' + j.name));
    gAcc.appendChild(l);
    jewChks[j.id] = c;
  });
  bAcc.appendChild(gAcc);

  /* --- TAB 3: HÀNH ĐỘNG, CHIẾN ĐẤU & LỚP VỎ PHẢN ỨNG --- */
  const bAct = box(panes[2], 'Hành động đơn');
  const rActBtns = mk('div', 'hr');
  [['smile', '😊 Cười'], ['cry', '😢 Khóc'], ['wave', '👋 Vẫy tay']].forEach(([actId, lbl]) => {
    const b = mk('button', '', lbl);
    b.onclick = () => stage.activeChar?.perform(actId);
    rActBtns.appendChild(b);
  });
  bAct.appendChild(rActBtns);

  const bComb = box(panes[2], 'Tương tác giữa nhân vật (Nhắm bộ phận / cơ quan)');
  const sTarget = aSel(bComb, 'Mục tiêu', [], () => {});
  const sPart = aSel(bComb, 'Bộ phận / Cơ quan', TARGETABLE_PARTS.map(p => [p.id, p.label]), () => {});
  const rPow = aRng(bComb, 'Lực đánh', 0.3, 1.3, 0.05, 0.9, () => {});

  const rCmbBtns = mk('div', 'hr');
  [
    ['punch', '👊 Đấm'],
    ['kick', '🦵 Đá'],
    ['slap', '🖐 Tát'],
    ['pat_head', '🫶 Xoa đầu']
  ].forEach(([actId, lbl]) => {
    const b = mk('button', '', lbl);
    b.onclick = () => {
      const actor = stage.activeChar;
      const target = stage.get(sTarget.value) || stage.characters.find(c => c !== actor) || actor;
      if (!actor || !target) return;
      actor.perform(actId, { target, part: sPart.value, power: +rPow.i.value });
    };
    rCmbBtns.appendChild(b);
  });
  bComb.appendChild(rCmbBtns);

  const rCtcRow = mk('div', 'hr');
  const bCtcTest = mk('button', '', '💞 Đứng sát / Chạm nhẹ');
  bCtcTest.onclick = () => {
    const actor = stage.activeChar;
    const target = stage.get(sTarget.value) || stage.characters.find(c => c !== actor);
    if (!actor || !target) return;
    const dir = Math.sign(target.x - actor.x) || 1;
    const gap = 0.80 * actor.getEffectiveBody().H;
    actor.x = target.x - dir * gap;
    actor.setYaw(dir * 26);
    target.setYaw(-dir * 26);
    syncUI();
  };
  rCtcRow.appendChild(bCtcTest);
  bComb.appendChild(rCtcRow);

  const bAff = box(panes[2], '💕 Sự kiện Tình cảm & Cử chỉ');
  const runTargetAction = actId => {
    const actor = stage.activeChar;
    const target = stage.get(sTarget.value) || stage.characters.find(c => c !== actor) || actor;
    if (!actor || !target) return;
    actor.perform(actId, { target });
  };
  const rAff1 = mk('div', 'hr');
  [
    ['hug', '🤗 Ôm nhau'],
    ['hold_hands', '🤝 Nắm tay'],
    ['confess', '🌸 Tỏ tình'],
    ['testtest', 'Testtest']
  ].forEach(([actId, lbl]) => {
    const b = mk('button', '', lbl);
    b.onclick = () => runTargetAction(actId);
    rAff1.appendChild(b);
  });
  const rAff2 = mk('div', 'hr');
  [
    ['comfort', '💛 An ủi'],
    ['lean_shoulder', '😌 Tựa vai'],
    ['dodge', '💨 Né đòn'],
    ['block', '🛡️ Đỡ đòn']
  ].forEach(([actId, lbl]) => {
    const b = mk('button', '', lbl);
    b.onclick = () => runTargetAction(actId);
    rAff2.appendChild(b);
  });
  bAff.append(rAff1, rAff2);

  const bMarks = box(panes[2], 'Dấu vết lên Mục tiêu');
  const rMrk1 = mk('div', 'hr'), rMrk2 = mk('div', 'hr');
  const resolveMarkTarget = () => stage.get(sTarget.value) || stage.activeChar;
  [
    ['bruise', '+ Bầm tím'],
    ['scratch', '+ Trầy xước'],
    ['scar', '+ Sẹo']
  ].forEach(([tp, lbl]) => {
    const b = mk('button', '', lbl);
    b.onclick = () => resolveMarkTarget()?.addMark({ type: tp, partId: sPart.value });
    rMrk1.appendChild(b);
  });
  [
    ['bandaid', '+ Băng cá nhân'],
    ['tears', '+ Nước mắt'],
    ['clear', '✕ Xóa sạch']
  ].forEach(([tp, lbl]) => {
    const b = mk('button', '', lbl);
    b.onclick = () => {
      const tgt = resolveMarkTarget();
      if (!tgt) return;
      if (tp === 'clear') {
        tgt.clearMarks();
        tgt.organDamage = {};
        tgt.organShock = {};
      } else {
        tgt.addMark({ type: tp, partId: tp === 'tears' ? 'face.cheek.R' : sPart.value });
      }
    };
    rMrk2.appendChild(b);
  });
  bMarks.append(rMrk1, rMrk2);

  const bShell = box(panes[2], 'Lớp vỏ ngoài (Chính sách & AI)');
  const gShell = mk('div', 'hg');
  [
    ['Bị đánh → Bầm/Trầy', reactiveShell.config.leaveBruises, v => { reactiveShell.config.leaveBruises = v; }],
    ['Đánh mạnh → Sẹo', reactiveShell.config.leaveScars, v => { reactiveShell.config.leaveScars = v; }],
    ['Đau → Tự khóc', reactiveShell.config.triggerCry, v => { reactiveShell.config.triggerCry = v; }],
    ['Trúng tạng → X-Ray', reactiveShell.config.showXRayFlashOnOrganHit, v => { reactiveShell.config.showXRayFlashOnOrganHit = v; }],
    ['Chạm nhau → Phản ứng', reactiveShell.config.reactToContacts, v => { reactiveShell.config.reactToContacts = v; }],
    ['Thoại phản ứng', reactiveShell.config.speakOnHit, v => { reactiveShell.config.speakOnHit = v; reactiveShell.config.speakOnTouch = v; }],
    ['AI Tự phản công', aiShell.mode === 'counterattack', v => { aiShell.mode = v ? 'counterattack' : 'passive'; }]
  ].forEach(([lbl, def, fn]) => {
    const l = mk('label', 'hc'), c = mk('input');
    c.type = 'checkbox';
    c.checked = !!def;
    c.onchange = () => fn(c.checked);
    l.append(c, document.createTextNode(' ' + lbl));
    gShell.appendChild(l);
  });
  bShell.appendChild(gShell);

  const bKeys = box(panes[2], '⌨️ Phím tắt điều khiển');
  const kHint = mk('div', '', 'WASD / ↑↓←→: Di chuyển, Nhảy, Cúi · Q/E: Xoay 2.5D · J/1: Đấm · K/2: Đá · L/3: Đỡ · Shift: Né · F/4: Vẫy · H/5: Ôm · G/6: An ủi · Tab: Đổi nhân vật');
  kHint.style.cssText = 'font-size:10.5px;line-height:1.45;color:rgba(247,236,228,.78)';
  bKeys.appendChild(kHint);

  /* --- TAB 4: GIẢI PHẪU, RIG & X-RAY NỘI TẠNG --- */
  const bPr = box(panes[3], 'Tỷ lệ Cơ thể');
  const rBs = aRng(bPr, 'Ngực', 0.1, 1.25, 0.02, 0.68, v => { if (stage.activeChar) { stage.activeChar.bodyOverrides.bust = v; stage.activeChar._skelCache = null; } });
  const rWs = aRng(bPr, 'Eo', 0.4, 0.78, 0.02, 0.49, v => { if (stage.activeChar) { stage.activeChar.bodyOverrides.waist = v; stage.activeChar._skelCache = null; } });
  const rHp = aRng(bPr, 'Hông/Mông', 0.80, 1.26, 0.02, 1.02, v => { if (stage.activeChar) { stage.activeChar.bodyOverrides.hip = v; stage.activeChar._skelCache = null; } });
  const rSh = aRng(bPr, 'Độ rộng vai', 0.80, 1.28, 0.02, 0.95, v => { if (stage.activeChar) { stage.activeChar.bodyOverrides.sh = v; stage.activeChar._skelCache = null; } });
  const rHd = aRng(bPr, 'Tỷ lệ cao', 5.8, 7.6, 0.05, 6.6, v => { if (stage.activeChar) { stage.activeChar.bodyOverrides.heads = v; stage.activeChar._skelCache = null; } });

  const bRg = box(panes[3], 'Công cụ Rig');
  const sArmL = aSel(bRg, 'Lớp tay', [['auto', 'Tự động (Theo mặt)'], ['front', 'Luôn trước thân'], ['back', 'Luôn sau lưng']], v => {
    if (stage.activeChar) { stage.activeChar.armLayer = v; syncUI(); }
  });
  const rR1 = mk('div', 'hr'), rR2 = mk('div', 'hr');
  const bMir = mk('button', '', '⇄ Đối xứng L↔R');
  const bRst = mk('button', '', '↺ Reset Pose');
  const bUnd = mk('button', '', '↶ Undo');
  const bRed = mk('button', '', '↷ Redo');
  bMir.onclick = () => { stage.pushUndo(); stage.activeChar?.mirrorPose(); };
  bRst.onclick = () => { stage.pushUndo(); stage.activeChar?.resetPose(); syncUI(); };
  bUnd.onclick = () => stage.undo();
  bRed.onclick = () => stage.redo();
  rR1.append(bMir, bRst);
  rR2.append(bUnd, bRed);
  bRg.append(rR1, rR2);

  const bXr = box(panes[3], 'X-Ray Giải phẫu & Nội tạng');
  const gDb = mk('div', 'hg');
  let cXr = null, rXrO = null, gOrg = null;
  const orgChks = {};
  const syncXrayEnabledUI = enabled => {
    if (rXrO) rXrO.r.classList.toggle('dis', !enabled);
    if (gOrg) gOrg.classList.toggle('dis', !enabled);
    Object.values(orgChks).forEach(chk => { chk.disabled = !enabled; });
  };
  [
    ['bone', 'Khớp xương', v => { stage.dbg.bone = v; }],
    ['lm', 'Landmarks', v => { stage.dbg.lm = v; }],
    ['xr', 'Bật X-Ray', v => { if (stage.activeChar) { stage.activeChar.xr.body = v; stage.activeChar._xrayWasAutoEnabled = false; syncXrayEnabledUI(!!v); } }]
  ].forEach(([k, t, fn]) => {
    const l = mk('label', 'hc'), c = mk('input');
    c.type = 'checkbox';
    c.onchange = () => fn(c.checked ? 1 : 0);
    l.append(c, document.createTextNode(' ' + t));
    gDb.appendChild(l);
    if (k === 'xr') cXr = c;
  });
  bXr.appendChild(gDb);
  rXrO = aRng(bXr, 'Độ mờ X-Ray', 0.2, 1, 0.02, 0.84, v => { if (stage.activeChar) stage.activeChar.xr.op = v; });

  gOrg = mk('div', 'hg');
  ORGAN_LAYERS.forEach(ol => {
    const l = mk('label', 'hc'), c = mk('input');
    c.type = 'checkbox';
    c.checked = true;
    c.onchange = () => stage.activeChar?.toggleXRayLayer(ol.id, c.checked);
    l.append(c, document.createTextNode(' ' + ol.label));
    gOrg.appendChild(l);
    orgChks[ol.id] = c;
  });
  bXr.appendChild(gOrg);
  syncXrayEnabledUI(false);

  /* --- TAB 5: CẢNH & XUẤT FILE --- */
  const bSc = box(panes[4], 'Ánh sáng & Phông nền');
  const sBg = aSel(bSc, 'Phông nền', [['lounge', 'Lounge Ấm áp'], ['moonlight', 'Ánh Trăng Đêm'], ['sunset', 'Hoàng Hôn Đỏ'], ['dojo', 'Võ đường (Dojo)'], ['transparent', 'Studio Trong suốt']], v => { stage.bg = v; });
  const sRm = aSel(bSc, 'Ánh sáng viền', [['warm', 'Vàng ấm (Warm)'], ['moon', 'Ánh trăng lạnh'], ['sunset', 'Hoàng hôn rực'], ['soft', 'Nhẹ (Soft)']], v => { stage.rimMode = v; });
  const gOpt = mk('div', 'hg');
  [
    ['Nhịp thở / Gió', true, v => { if (stage.activeChar) stage.activeChar.mot = v; }],
    ['Nhìn theo chuột', true, v => { stage.tracking = !!v; }],
    ['Bong bóng thoại', true, v => { stage.showSpeech = !!v; }],
    ['Hiệu ứng Hoa đào & Lấp lánh', !!stage.ambientVFX, v => { stage.ambientVFX = !!v; }],
    ['Tạm dừng (Space)', false, v => { stage.paused = !!v; }]
  ].forEach(([t, def, fn]) => {
    const l = mk('label', 'hc'), c = mk('input');
    c.type = 'checkbox';
    c.checked = def;
    c.onchange = () => fn(c.checked ? 1 : 0);
    l.append(c, document.createTextNode(' ' + t));
    gOpt.appendChild(l);
  });
  bSc.appendChild(gOpt);
  const sLng = aSel(bSc, 'Ngôn ngữ thoại', [['vi', 'Tiếng Việt'], ['en', 'English']], v => { stage.lang = v; });
  sLng.value = stage.lang;

  const bEx = box(panes[4], 'Xuất Ảnh & Lưu Preset');
  const rEx1 = mk('div', 'hr'), rEx2 = mk('div', 'hr');
  const bPngBg = mk('button', '', '📷 PNG (Có nền)');
  const bPngTr = mk('button', '', '🖼 PNG (Trong suốt)');
  const bSvJs = mk('button', '', '💾 Lưu JSON');
  const bLdJs = mk('button', '', '📂 Mở JSON');
  const fInp = mk('input');
  fInp.type = 'file';
  fInp.accept = '.json';
  fInp.style.display = 'none';
  fInp.onchange = e => {
    if (e.target.files?.[0]) stage.importJSON(e.target.files[0]);
    fInp.value = '';
  };
  bPngBg.onclick = () => stage.exportPNG(true);
  bPngTr.onclick = () => stage.exportPNG(false);
  bSvJs.onclick = () => stage.exportJSON();
  bLdJs.onclick = () => fInp.click();
  rEx1.append(bPngBg, bPngTr);
  rEx2.append(bSvJs, bLdJs, fInp);
  bEx.append(rEx1, rEx2);

  parent.appendChild(ui);

  function updateStatus() {
    if (!statTxt) return;
    const c = stage.activeChar;
    if (!c) {
      statTxt.textContent = 'Sẵn sàng';
      return;
    }
    if (stage.mode === 'interact') {
      if (statBar) {
        statBar.style.display = 'inline-block';
        statBar.firstElementChild.style.width = Math.round(c.arousal) + '%';
      }
      const zn = c.lastZone ? ((ZONE_NAMES[stage.lang] || ZONE_NAMES.vi)[c.lastZone] || c.lastZone) : 'Chạm vào nhân vật';
      statTxt.textContent = `${c.name} [Tương tác] • ${zn} • Cảm xúc: ${Math.round(c.arousal)}%`;
    } else if (stage.mode === 'orbit') {
      if (statBar) statBar.style.display = 'none';
      statTxt.textContent = `${c.name} [Xoay 2.5D] • Yaw: ${Math.round(c.yaw)}° • Pitch: ${Math.round(c.pitch)}°`;
    } else {
      if (statBar) statBar.style.display = 'none';
      const jId = stage.hoveredJoint || stage.selectedJoint;
      let extra = '';
      if (jId && c.bones?.[jId]) {
        const deg = Math.round((c.uo[jId]?.rot ?? 0) * 10) / 10;
        extra = ` | Khớp: ${jId} (${deg}°)`;
      }
      statTxt.textContent = `${c.name} [Pose/IK] • Yaw ${Math.round(c.yaw)}°${extra}`;
    }
  }

  function syncUI() {
    sC.innerHTML = '';
    sTarget.innerHTML = '';
    stage.characters.forEach((c, i) => {
      const o = mk('option', '', `#${i + 1} ${c.name} (${c.gender === 'male' ? 'Nam' : c.gender === 'female' ? 'Nữ' : 'NB'})`);
      o.value = c.id;
      sC.appendChild(o);
      if (c !== stage.activeChar) {
        const t = mk('option', '', c.name);
        t.value = c.id;
        sTarget.appendChild(t);
      }
    });
    if (!sTarget.options.length && stage.activeChar) {
      const t = mk('option', '', stage.activeChar.name + ' (Tự thân)');
      t.value = stage.activeChar.id;
      sTarget.appendChild(t);
    }

    const c = stage.activeChar;
    if (!c) return;
    sC.value = c.id;
    sGen.value = c.gender;
    const eff = c.getEffectiveBody();
    const femVal = c.femininity !== null ? c.femininity : c.getGenderMorph().femininity;
    rFem.i.value = femVal;
    rFem.sp.textContent = femVal.toFixed(2);
    rYaw.i.value = Math.round(c.yaw);
    rYaw.sp.textContent = Math.round(c.yaw);
    rPitch.i.value = Math.round(c.pitch);
    rPitch.sp.textContent = Math.round(c.pitch);

    rV.querySelectorAll('button').forEach(b => b.classList.remove('on'));
    updateViewButtons(c.yaw);
    rZ.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.z === stage.zoom));
    if (bPin) {
      bPin.textContent = c.footPin ? '⚓ Khóa chân: Bật' : '⚓ Khóa chân: Tắt';
      bPin.classList.toggle('on', c.footPin);
    }
    if (bArmZ) {
      const foundArm = armLayers.find(x => x[0] === c.armLayer) || armLayers[0];
      bArmZ.textContent = foundArm[1];
    }
    sArmL.value = c.armLayer;
    sP.value = c.pose;
    sE.value = c.expr;
    if (PaletteRegistry.has(c.palKey)) sPl.value = c.palKey;

    sHr.value = c.hairStyle;
    sTp.value = c.outfit.top;
    sBt.value = c.outfit.bottom;
    sSck.value = c.outfit.socks;
    sSh.value = c.outfit.shoes;

    rTpO.i.value = c.topOp; rTpO.sp.textContent = c.topOp.toFixed(2);
    rSkO.i.value = c.skirtOp; rSkO.sp.textContent = c.skirtOp.toFixed(2);
    rUo.i.value = c.underOp; rUo.sp.textContent = c.underOp.toFixed(2);
    rSo.i.value = c.sockOp; rSo.sp.textContent = c.sockOp.toFixed(2);

    rBs.i.value = eff.bust; rBs.sp.textContent = eff.bust.toFixed(2);
    rWs.i.value = eff.waist; rWs.sp.textContent = eff.waist.toFixed(2);
    rHp.i.value = eff.hip; rHp.sp.textContent = eff.hip.toFixed(2);
    rSh.i.value = eff.sh; rSh.sp.textContent = eff.sh.toFixed(2);
    rHd.i.value = eff.heads; rHd.sp.textContent = eff.heads.toFixed(2);

    Object.keys(chks).forEach(k => { chks[k].checked = !!c.eq[k]; });
    Object.keys(accChks).forEach(k => { accChks[k].checked = c.accessories.has(k); });
    Object.keys(jewChks).forEach(k => { jewChks[k].checked = c.jewelry.has(k); });

    if (cXr) cXr.checked = !!c.xr.body;
    syncXrayEnabledUI(!!c.xr.body);
    rXrO.i.value = c.xr.op;
    rXrO.sp.textContent = c.xr.op.toFixed(2);
    const hasAll = c.xr.layers.has('all');
    Object.keys(orgChks).forEach(id => { orgChks[id].checked = hasAll || c.xr.layers.has(id); });

    sBg.value = stage.bg;
    sRm.value = stage.rimMode;
    sLng.value = stage.lang;
    updateStatus();
  }

  const bZoomEl = document.getElementById('he-zoom');
  stage.on('stateChange', syncUI);
  stage.on('statusChange', updateStatus);
  stage.on('afterFrame', () => {
    const c = stage.activeChar;
    if (!c) return;
    const ar = Math.round(c.arousal);
    mBar.style.width = ar + '%';
    sAr.textContent = ar + '%';
    if (bZoomEl) bZoomEl.textContent = Math.round(stage.camZ * 100) + '%';
    if (cXr && cXr.checked !== !!c.xr.body) {
      cXr.checked = !!c.xr.body;
      syncXrayEnabledUI(!!c.xr.body);
    }
  });
  stage.on('hoverLandmark', ({ lm, x, y }) => {
    if (!tip) return;
    tip.style.display = lm ? 'block' : 'none';
    if (lm) {
      tip.textContent = lm.n;
      tip.style.left = x + 'px';
      tip.style.top = y + 'px';
    }
  });

  syncUI();
  return { ui, syncUI, updateStatus };
}
