# ผู้ช่วยแม่เตย (LINE AI Assistant)

บอท LINE OA แยกจากบอทฟิตเนส/SCN: จำอัพเดต เรียนรู้ แนะนำ ค้นหาพร้อม ref 3-5 แหล่ง และเฝ้าเพจ Facebook Oneness 3 รอบ/วัน

## คำสั่งใน LINE
เรียนรู้ · ข้อมูลที่จำไว้ · ช่วย · ตรวจเพจ · เปิดแจ้งเตือน / ปิดแจ้งเตือน · ลืมทั้งหมด
ส่งข้อความหรือรูปประกาศมาได้เลย บอทจะจด สรุป และแนะนำ

## Environment variables (Render)
ดู `.env.example` — ที่จำเป็น: LINE_CHANNEL_SECRET, LINE_CHANNEL_ACCESS_TOKEN, ANTHROPIC_API_KEY, CRON_SECRET
แนะนำ: DATABASE_URL (Postgres) เพื่อให้ความจำไม่หายตอนรีสตาร์ท, ADMIN_USER_ID

## ตั้งเวลาเช็กเพจ
GitHub Actions (`.github/workflows/check-page.yml`) เรียก `/cron/check-page` เวลา 08:00 / 13:00 / 17:00 ไทย
ตั้ง Secrets ใน GitHub repo: `BOT_URL` (เช่น https://xxx.onrender.com) และ `CRON_SECRET`

## LINE Developers
Webhook URL: `<BOT_URL>/webhook` (เปิด Use webhook, ปิด auto-reply / greeting message ใน LINE OA Manager เพื่อไม่ให้ซ้ำกับข้อความต้อนรับของบอท)

## ข้อจำกัดที่ควรรู้
- Facebook อาจบล็อกการอ่านเพจอัตโนมัติ: ระบบจะแจ้งผู้ดูแล (ADMIN_USER_ID) เมื่อพลาดติดกัน 3 ครั้ง ทางสำรองคือให้แม่เตยแคปโพสต์ส่งเข้าแชท
- ข้อความแจ้งเตือนเพจใช้ push message ซึ่งนับโควตาของ LINE OA
- Render ฟรีจะหลับเมื่อไม่มีคนใช้ ข้อความแรกอาจตอบช้า ~30-60 วินาที

## รับโพสต์จากภายนอก (`POST /ingest/posts`)
ใช้เมื่อ Claude อ่านเพจ Facebook / Instagram ของโรงเรียนผ่าน Chrome แล้วส่งเข้ามา
- header `x-ingest-key`: ค่า `INGEST_SECRET` (ถ้าไม่ตั้ง ใช้ `CRON_SECRET`)
- body: `{ "posts": [{ "source": "facebook|instagram", "url": "...", "date": "...", "text": "..." }] }`
- รอบแรกจะจำไว้เป็นจุดเริ่มต้น ไม่แจ้งเตือน (หรือส่ง `"baseline": true` เอง)
- รอบต่อไป: เฉพาะโพสต์ที่ไม่เคยเห็น → AI สรุป → push แจ้งผู้ใช้ที่เปิดแจ้งเตือน และจดลงความจำ
