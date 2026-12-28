# 🏗️ WHALE TASKS / Facility Task Tracker — ต้นแบบระบบบริหารจัดการงานและทีมช่างด้วยภาพถ่าย (v5.2.1)

> **Template Repository สำหรับการเรียนรู้และนำไปพัฒนาต่อยอด**  
> สร้างด้วย **Google Sheets + Google Apps Script + Google Drive + LINE OA + LINE LIFF (GitHub Pages) + Gemini OCR**  
> โค้ดใน Repo นี้ถูกตั้งค่าเป็น **ต้นแบบเปล่า (Sanitized Template)** ไม่มีรหัสผ่าน, Token, ลิงก์หน่วยงาน หรือข้อมูลจริงใดๆ นักศึกษาและองค์กรสามารถ Fork / Use this template ไปติดตั้งบนบัญชี Google และ GitHub ของตนเองได้ทันที 100%

---

## ✨ ฟีเจอร์หลักที่มีในระบบ (v5.2.1)

- **Web App Dashboard (`Index.html` + `ProjectUi.html`):**
  - แยกสิทธิ์ **6 บทบาท**: `ADMIN` (ผู้ดูแลระบบ), `SUPERVISOR` (หัวหน้างาน), `STAFF` (ช่าง/ผู้ปฏิบัติงาน), `DRIVER` (คนขับรถ/ขนส่ง), `EMPLOYEE` (พนักงานประจำ), `HOUSEKEEPER` (แม่บ้าน/งานประจำ)
  - จัดการงานหลัก (MainTasks), งานย่อย (SubTasks รองรับหลายสถานที่และหลายช่างต่อใบงาน), นัดหมายล่วงหน้า, งานประจำวัน (Routine), แผนงานล่วงหน้า (Daily Plans), โครงการหลายขั้นตอน (Multi-Step Projects) และฐานข้อมูลรถยนต์ & ทะเบียน (Fleet)
  - หน้าจัดการทีมงาน & รหัส PIN + กำหนดประเภทการจ้าง/สิทธิ์ OT รายบุคคล + ระบบความปลอดภัย LINE OTP & จำกัดการล็อกอินเว็บเฉพาะ Admin
  - ศูนย์รายงานผู้บริหาร & HR 10 แท็บ (สลับมุมมองเมนูด้านข้าง `Side` / ด้านบน `Top` ได้): สรุปผู้บริหาร, สรุปรายสัปดาห์ Infographic, วิเคราะห์งานหลัก, รายการงาน & ประวัติงานย่อยตั้งแต่วันแรกถึงวันสุดท้าย, งานค้าง/ติดปัญหา, งานประจำ, ชั่วโมงทำงานจริง & ไทม์ชีตรายวัน, ลงเวลา & ตรวจอนุมัติ OT, เบิกเงิน/เติมน้ำมัน (คลิกการ์ดกรองสถานะได้ 6 ช่อง) และรายงานน้ำมัน & เที่ยววิ่งรถ (กม./ลิตร)
- **LINE Official Account Bot (`LineBot.gs`):**
  - Rich Menu แยกตามบทบาทอัตโนมัติ (ช่าง 6 ปุ่ม, คนขับรถ 6 ปุ่ม, แม่บ้าน 6 ปุ่ม, พนักงานประจำ 3 ปุ่ม), ปุ่ม `🔔 รอฉันดำเนินการ`, Mobile Task Viewer, การ์ดอนุมัติขอซื้อ/โอนเงิน/ตรวจรับงาน/อนุมัติ OT และสรุปรายงานอัตโนมัติ
- **Photo Stamp LIFF (`photostamp/index.html` + `PhotoStampApi.gs`):**
  - เว็บแอปกล้องถ่ายภาพประทับตราวัน-เวลา-พิกัด GPS ผ่าน LINE LIFF สำหรับอัปเดตงาน (ส่งหลายภาพแบบขนานได้), ส่งงานประจำ, เปิดงานใหม่/แจ้งซ่อม, ลงเวลาเข้า-ออกงาน (Clock in/out + OT) และส่งคำขอเบิกเงิน/เติมน้ำมันพร้อม AI อ่านตัวเลขตู้หัวจ่ายน้ำมันและหน้าปัดเลขไมล์อัตโนมัติ
- **สถาปัตยกรรมความเร็วสูง (`v5.2.1`):**
  - อัปโหลดภาพลง Google Drive และส่ง LINE นอกช่วงถือ `LockService`, บีบอัดแคช Gzip หลายก้อนอายุ 20 นาทีพร้อม Trigger อุ่นแคชทุก 15 นาที, โหลดรายงานเฉพาะช่วงวันที่ที่เลือก และฝัง Tailwind CSS สำเร็จรูปใน `Index.html`

---

## 📁 โครงสร้างไฟล์ใน Repository

```text
facility-task-tracker-gas/
├── gas_project/                 # นำทั้ง 9 ไฟล์นี้ไปวางใน Google Apps Script
│   ├── Code.gs                  # Backend หลัก, ฐานข้อมูล Sheets, Auth, แคช Gzip, รายงาน
│   ├── LineBot.gs               # Webhook รับข้อความ LINE OA, Rich Menu 4 แบบ, Flex Cards, Cron
│   ├── PhotoStampApi.gs         # REST API (doGet/doPost) สำหรับหน้ากล้อง Photo Stamp LIFF + OCR
│   ├── ProjectService.gs        # โมดูลบริหารโครงการหลายขั้นตอน (Multi-Step Projects)
│   ├── FleetService.gs          # โมดูลจัดการรถยนต์, บันทึกเติมน้ำมัน, อัตราสิ้นเปลือง & เที่ยววิ่ง
│   ├── BridgeService.gs         # โมดูลเชื่อมต่อระบบคลังเครื่องมือ/วัสดุภายนอก (TECH-STOCK Bridge)
│   ├── Index.html               # หน้า Web App Dashboard + ศูนย์รายงาน 10 แท็บ (พร้อม Tailwind CSS ในตัว)
│   ├── ProjectUi.html           # ส่วนหน้าจอจัดการโครงการ (Include เข้า Index.html อัตโนมัติ)
│   └── LiffPicker.html          # หน้าสร้างแผนงานล่วงหน้า (Daily Plan LIFF)
├── photostamp/                  # นำโฟลเดอร์นี้ขึ้น GitHub Pages สำหรับ LINE LIFF
│   ├── index.html               # หน้ากล้อง Photo Stamp + เลือกงาน/ลงเวลา/เบิกเงิน/เติมน้ำมัน
│   └── DEPLOYMENT_GUIDE.md      # คู่มือเจาะลึกการ Deploy Photo Stamp LIFF (รองรับ Multi-Company)
├── tools/                       # เครื่องมือสร้างไฟล์ CSS ใหม่เมื่อมีการแก้คลาส Tailwind ในหน้าเว็บ
│   ├── build_css.mjs            # สคริปต์ Node.js สร้าง Tailwind CSS (รองรับ Windows / macOS / Linux)
│   └── build_css.sh             # สคริปต์ Bash ทางเลือกสำหรับ Linux / macOS
└── README.md                    # คู่มือติดตั้งฉบับนี้
```

---

## 🧰 สิ่งที่นักศึกษาต้องเตรียมก่อนเริ่ม

1. **บัญชี GitHub** ของตนเอง (สำหรับเก็บโค้ดและเปิด GitHub Pages ฟรี)
2. **บัญชี Google** ของตนเอง (สำหรับสร้าง Google Sheet, Apps Script และเก็บภาพใน Google Drive)
3. **บัญชี LINE Developers + LINE Official Account** (สร้างฟรีที่ [developers.line.biz](https://developers.line.biz/) และ [manager.line.biz](https://manager.line.biz/))
4. *(เสริม — ไม่บังคับ)* **Gemini API Key** จาก [Google AI Studio](https://aistudio.google.com/apikey) สำหรับทดสอบระบบอ่านภาพ OCR และช่วยสรุปรายงาน

---

## 🚀 ขั้นตอนที่ 1: คัดลอก Repo ไปไว้ใน GitHub ของตัวเอง

1. กดปุ่ม **`Use this template` → `Create a new repository`** (หรือกด **`Fork`**) เพื่อสร้าง Repo บนบัญชี GitHub ของตนเอง (ตั้งชื่อเช่น `my-smart-task`)
2. ตั้งค่า Repo เป็น **Public** *(จำเป็นหากต้องการใช้ GitHub Pages แบบฟรีสำหรับหน้า Photo Stamp LIFF)*

---

## 📄 ขั้นตอนที่ 2: สร้าง Google Sheet และวางโค้ด Apps Script ทั้ง 9 ไฟล์

1. สร้าง **Google Sheet** ใหม่ (ตั้งชื่อเช่น `My Smart Task Database`)
2. ไปที่เมนู **ส่วนขยาย (Extensions) → Apps Script**
3. สร้างและคัดลอกโค้ดจากโฟลเดอร์ `gas_project/` ให้ครบทั้ง **9 ไฟล์** (ตั้งชื่อไฟล์ให้ตรงตัวพิมพ์ใหญ่-เล็ก โดยไม่ต้องใส่นามสกุล `.gs` หรือ `.html`):

| ลำดับ | ไฟล์ต้นฉบับใน Repo | ประเภทไฟล์ใน Apps Script | ชื่อที่ต้องตั้งใน Apps Script |
| :---: | :--- | :--- | :--- |
| 1 | `gas_project/Code.gs` | สคริปต์ (Script) | `Code` *(มีอยู่แล้ว — ลบของเดิมแล้ววางทับ)* |
| 2 | `gas_project/LineBot.gs` | สคริปต์ (Script) | `LineBot` |
| 3 | `gas_project/PhotoStampApi.gs` | สคริปต์ (Script) | `PhotoStampApi` |
| 4 | `gas_project/ProjectService.gs` | สคริปต์ (Script) | `ProjectService` |
| 5 | `gas_project/FleetService.gs` | สคริปต์ (Script) | `FleetService` |
| 6 | `gas_project/BridgeService.gs` | สคริปต์ (Script) | `BridgeService` |
| 7 | `gas_project/Index.html` | HTML | `Index` *(ตัว `I` พิมพ์ใหญ่)* |
| 8 | `gas_project/ProjectUi.html` | HTML | `ProjectUi` |
| 9 | `gas_project/LiffPicker.html` | HTML | `LiffPicker` |

4. *(แนะนำ)* ในไฟล์ `Code.gs` บรรทัดที่ 21 สามารถแก้ค่า `ROOT_FOLDER_NAME` เป็นชื่อโฟลเดอร์เก็บภาพใน Google Drive ของตัวเองได้ (ค่าเริ่มต้นคือ `'FacilityTask_Images'`)
5. กด **บันทึก (Ctrl + S)**

---

## ⚙️ ขั้นตอนที่ 3: สร้างฐานข้อมูลและ Deploy Web App

1. ในแถบเครื่องมือด้านบนของ Apps Script เลือกฟังก์ชัน **`setupDatabase`** แล้วกดปุ่ม **เรียกใช้ (Run)**
2. กดอนุญาตสิทธิ์: **Review permissions → เลือกบัญชี Google → Advanced → Go to ... (unsafe) → Allow**
   - ระบบจะสร้างชีตทั้งหมดที่จำเป็น, โฟลเดอร์ใน Google Drive, ข้อมูลตัวอย่างตั้งต้น และบัญชี **`Admin ระบบ` (รหัส PIN เริ่มต้น: `0000`)** ให้อัตโนมัติ
3. กด **ทำให้ใช้งานได้ (Deploy) → การทำให้ใช้งานได้รายการใหม่ (New deployment)**
   - เลือกประเภท: **เว็บแอป (Web app)**
   - **ดำเนินการในฐานะ (Execute as):** `ฉัน (Me)`
   - **ผู้ที่มีสิทธิ์เข้าถึง (Who has access):** `ทุกคน (Anyone)` *(จำเป็นเพื่อให้ LINE Webhook และหน้ากล้อง LIFF เรียกใช้งานได้)*
4. กด **Deploy** แล้วคัดลอก **Web app URL** (`https://script.google.com/macros/s/.../exec`) เก็บไว้

> ⚠️ **ข้อควรจำสำคัญ:** ครั้งต่อไปหากมีการแก้ไขโค้ดใน Apps Script ห้ามกด New deployment (เพราะจะได้ URL ใหม่) ให้กด **Deploy → Manage deployments → ✏️ (แก้ไข) → เลือก New version → กด Deploy** เพื่อให้ใช้ URL เดิมตลอด

---

## 💬 ขั้นตอนที่ 4: ตั้งค่า LINE OA (Messaging API) และเชื่อมต่อ Web App

1. เข้า [LINE Official Account Manager](https://manager.line.biz/) → สร้างบัญชี LINE OA สำหรับทดสอบ
2. ไปที่ **Settings → Messaging API** → กด **Enable Messaging API** (เชื่อมกับ Provider ใน LINE Developers)
3. ไปที่ **Settings → Response settings**:
   - เปิด **Webhook** ✅
   - ปิด **Auto-response messages** ❌
   - เปิด **Allow account to join group chats** ✅ *(หากต้องการใช้ในกลุ่มด้วย)*
4. เข้า [LINE Developers Console](https://developers.line.biz/) → เลือก **Messaging API Channel** → แท็บ **Messaging API**:
   - เลื่อนลงไปที่ **Channel access token (long-lived)** → กด **Issue** แล้วคัดลอก Token เก็บไว้
   - เปิดสวิตช์ **Use webhook** ✅
5. เปิด **Web app URL** (จากขั้นตอนที่ 3) → ล็อกอินด้วย **`Admin ระบบ`** (PIN: **`0000`** — แนะนำเปลี่ยนรหัส PIN ทันทีหลังเข้าใช้งาน)
6. กดปุ่ม **⚙️ ตั้งค่า & ทีมงาน**:
   - วาง **Web App URL** และ **LINE Channel Access Token**
   - ติ๊ก **เปิดใช้งาน LINE OA** → กด **💾 บันทึกการตั้งค่า**
   - กดปุ่ม **🔗 เชื่อมต่อ LINE Webhook**
   - กดปุ่ม **⏰ เปิดแจ้งเตือนอัตโนมัติ (07:30 & ทุก 15 นาที)**
7. แอดเพื่อนกับ LINE OA ของตัวเองแล้วพิมพ์ **`/myid`** → บอทจะตอบกลับมาเป็น **User ID (`U...`)**
8. นำ `User ID` ไปกรอกในหน้าเว็บแอป แท็บ **👥 จัดการทีมงาน & รหัส PIN** (กด **`✏️ แก้ไข`** หรือ **`➕ เพิ่มพนักงานใหม่`**) เพื่อให้บอทรู้จักตัวตนและส่งงานเข้าแชทส่วนตัวได้

---

## 📸 ขั้นตอนที่ 5: ติดตั้งหน้ากล้อง Photo Stamp LIFF บน GitHub Pages ของตัวเอง

### 5.1 เปิด GitHub Pages
1. ไปที่ Repo บน GitHub ของตนเอง → **Settings → Pages**
2. ตรง **Build and deployment**:
   - Source: `Deploy from a branch`
   - Branch: `main` / `/ (root)` → กด **Save**
3. รอประมาณ 1–2 นาที จะได้ลิงก์หน้ากล้องคือ:
   `https://<ชื่อ-GitHub-ของคุณ>.github.io/<ชื่อ-Repo-ของคุณ>/photostamp/`

### 5.2 สร้าง LINE Login Channel และ LIFF App
1. เข้า [LINE Developers Console](https://developers.line.biz/) → ใน **Provider เดียวกัน** กับ Messaging API ให้กดสร้าง **LINE Login Channel** (ตั้งชื่อเช่น `My Smart Task Login`)
2. เข้าแท็บ **LIFF** → กด **Add**:
   - **LIFF app name:** `Photo Stamp`
   - **Size:** `Full`
   - **Endpoint URL:** `https://<ชื่อ-GitHub-ของคุณ>.github.io/<ชื่อ-Repo-ของคุณ>/photostamp/`
   - **Scopes:** ติ๊ก `profile` และ `openid`
   - **Module mode:** `Off`
3. กด **Add** แล้วคัดลอก **LIFF ID** (รูปแบบ `200xxxxxxx-xxxxxxxx`)
4. **อย่าลืมกด Publish** (เปลี่ยนสถานะ Channel จาก `Developing` เป็น `Published` เพื่อให้คนอื่นเปิดใช้งานได้)

### 5.3 ผูกค่า LIFF ID และ Web App URL
1. แก้ไขไฟล์ **`photostamp/index.html`** ใน Repo บน GitHub ของตัวเอง ค้นหาส่วน `const TENANTS = {` แล้วกรอกข้อมูลใน `default`:
   ```javascript
   default: {
     LIFF_ID: "200xxxxxxx-xxxxxxxx",
     API_URL: "https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec",
     DEFAULT_ORG_NAME: "ชื่อหน่วยงาน / ชื่อโปรเจกต์ของคุณ",
     DEFAULT_CODE_PREFIX: "FT",
     PARALLEL_UPLOADS: 3
   }
   ```
   แล้ว Commit ลง `main` (รอ GitHub Pages อัปเดต ~1 นาที)
2. กลับไปที่หน้า Web App → **⚙️ ตั้งค่า & ทีมงาน**:
   - กรอก **Photo Stamp LIFF ID** = `200xxxxxxx-xxxxxxxx`
   - กรอก **LINE Login Channel ID** = **`200xxxxxxx`** *(⚠️ ต้องตรงกับตัวเลขชุดหน้าขีด `-` ของ LIFF ID เท่านั้น!)*
   - กด **💾 บันทึกการตั้งค่า**

> ดูรายละเอียดเพิ่มเติมเรื่อง Multi-Tenant หรือการตั้งค่ากล้อง LIFF ได้ที่ [photostamp/DEPLOYMENT_GUIDE.md](photostamp/DEPLOYMENT_GUIDE.md)

---

## 🎛️ ขั้นตอนที่ 6: การปรับแต่งเพิ่มเติม (ลองเล่นได้ครบทุกฟีเจอร์)

- **งานหลัก & สถานที่:** ไปที่ `⚙️ ตั้งค่า & ทีมงาน` → แท็บ **`📥 งานหลัก & สถานที่`** เพื่อปรับรายชื่อสถานที่ของหน่วยงาน หรือเพิ่ม/นำเข้ากลุ่มงานหลัก
- **ระบบ OT และประเภทการจ้างงาน (HR):**
  - กำหนดเวลาเข้า-เลิกงาน, เวลาพักเที่ยง และพิกัด GPS สถานที่ทำงาน ในหน้าตั้งค่า
  - กำหนดประเภทจ้างงานรายคน (`ประจำมี OT`, `ประจำไม่มี OT`, `รายวันมี OT`, `รายชั่วโมงไม่มี OT`) ในแท็บจัดการทีมงาน
- **Gemini OCR (เสริม):** ขอ API Key ฟรีจาก [Google AI Studio](https://aistudio.google.com/apikey) แล้วนำมาวางในส่วน **✨ Gemini OCR** ของหน้าตั้งค่า เพื่อลองระบบอ่านภาพ Timestamp Camera และเกลาข้อความสรุปในรายงานประจำสัปดาห์

---

## 🛠️ ปัญหาที่พบบ่อยสำหรับผู้เริ่มต้น (Troubleshooting)

| อาการที่พบ | สาเหตุและวิธีแก้ไข |
| :--- | :--- |
| เปิดหน้ากล้อง Photo Stamp แล้วขึ้น **"ยืนยันตัวตน LINE ไม่สำเร็จ"** | ค่า **LINE Login Channel ID** ในหน้าตั้งค่าไม่ตรงกับ **เลขหน้าขีด `-` ของ LIFF ID** ให้แก้ให้ตรงกันแล้วบันทึกใหม่ |
| ล็อกอิน Admin ด้วย PIN `0000` ไม่ได้ | ยังไม่ได้รันฟังก์ชัน **`setupDatabase`** ใน Apps Script หรือเคยเปลี่ยนรหัส PIN ไปแล้ว (เช็กดูได้ในชีต `Staff`) |
| แก้โค้ดใน Apps Script แล้วหน้าเว็บยังไม่เปลี่ยน | ลืม Deploy เวอร์ชันใหม่ ให้กด **Deploy → Manage deployments → ✏️ → New version → Deploy** แล้วรีเฟรชหน้าเว็บ |
| พิมพ์ `/myid` ใน LINE OA แล้วบอทไม่ตอบ | ตรวจว่าเปิด **Use webhook** ใน LINE Developers แล้ว, ปิด Auto-response แล้ว และกดปุ่ม **🔗 เชื่อมต่อ LINE Webhook** ในหน้าตั้งค่าเว็บแอปแล้ว |
| เปิดลิงก์ Photo Stamp แล้วขึ้น 404 | ตรวจสอบว่าเปิด GitHub Pages แล้ว และท้าย Endpoint URL ใน LINE Developers ลงท้ายด้วย `/photostamp/` ถูกต้อง |
