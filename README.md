# HoneEngine — 2.5D Anime Character Rig & Anatomy Library

Thư viện JavaScript thuần (Pure ES Modules, 0 thư viện ngoài) dựng và điều khiển nhân vật Anime 2.5D phong cách Live2D trên HTML `<canvas>`:

- **Khởi tạo nhanh (`Character` & `Stage`)**:
  ```js
  import { Character, ReactiveShell } from './src/index.js';

  const aoi = new Character({ name: 'Aoi', gender: 'female', x: -100 });
  const ren = new Character({ name: 'Ren', gender: 'male', x: 100 });

  // Gắn trực tiếp lên thẻ <canvas> (nhiều nhân vật cùng canvas tự chia sẻ Stage)
  const stage = aoi.mount(document.getElementById('my-canvas'));
  ren.mount(document.getElementById('my-canvas'));

  // Tùy chọn gắn lớp vỏ phản ứng bên ngoài
  new ReactiveShell().attach(stage);

  // Thực hiện hành động nhắm đúng bộ phận hoặc nội tạng
  aoi.perform('punch', { target: ren, part: 'internal.liver', power: 0.95 });
  ```
- **Xoay 2.5D liên tục**: `char.setYaw(-180..180)` & `char.setPitch(-30..30)` tự động Z-sort tay/chân/tóc/mặt.
- **Thay đổi & biến hình giới tính**: `char.setGender('female' | 'male' | 'androgynous')` hoặc `char.setFemininity(0..1)`.
- **Hệ giải phẫu & nội tạng đầy đủ (`src/organs/`)**: Xương, não & tủy sống, phổi, tim, gan/dạ dày/ruột, thận/bàng quang, sinh sản theo giới tính.
- **Cấu trúc nguyên tử Plug-and-Play**:
  - `src/gender/` — Preset giới tính
  - `src/expressions/` — Biểu cảm (`smile`, `cry`, `angry`, `pain`, ...)
  - `src/actions/` — Hành động (`smile`, `cry`, `wave`, `pat_head`, `punch`, `kick`, `slap`, `flinch`)
  - `src/marks/` — Dấu vết bám xương (`bruise`, `scratch`, `scar`, `swelling`, `bandaid`, `tears`, `sweat`)
  - `src/clothes/` — Trang phục theo slot (`underwear/`, `tops/`, `bottoms/`, `footwear/`)
  - `src/accessories/` & `src/jewelry/` — Phụ kiện & trang sức
  - `src/shell/` — Lớp vỏ ngoài tách biệt (`ReactiveShell`, `AutonomousShell`, `DIALOGUES`)

## Chạy kiểm thử & Studio
```bash
npm test
npm run serve
```
Mở `http://127.0.0.1:4173/` (Studio) hoặc `http://127.0.0.1:4173/examples/minimal.html`.
